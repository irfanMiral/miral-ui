import type { ActionRunner } from './actions';
import type { EntityRegistry } from './entities';
import { UsqlError, parse, plan, run, type Cond } from './usql';

type Row = Record<string, unknown>;

export type TerminalResult =
	| { kind: 'table'; columns: string[]; rows: Row[]; total: number; truncated: boolean }
	| { kind: 'text'; tone: 'info' | 'success' | 'error'; lines: string[] };

export interface TerminalContext {
	registry: EntityRegistry;
	actions: ActionRunner;
	/** Rows of an entity as the person may see them; the terminal never reads more than the UI. */
	load: (entity: string) => Promise<Row[]>;
	/** Words for the fixed messages, so the terminal follows the language. */
	t: {
		plan: (what: string, count: number) => string;
		needApply: string;
		nothing: string;
		unknownCommand: string;
		refused: string;
		done: (count: number) => string;
		failed: string;
		cancelled: string;
		queued: string;
	};
}

const info = (...lines: string[]): TerminalResult => ({ kind: 'text', tone: 'info', lines });
const error = (...lines: string[]): TerminalResult => ({ kind: 'text', tone: 'error', lines });

/** `select` over the registry, or `do` on commands. One line in, one result out. */
export async function execute(line: string, ctx: TerminalContext): Promise<TerminalResult> {
	let stmt;
	try {
		stmt = parse(line.trim());
	} catch (e) {
		return failure(e, line);
	}
	try {
		if (stmt.kind === 'select') {
			const p = plan(ctx.registry, stmt);
			const all = await ctx.load(p.entity);
			// The limit applies after the count, so "50 of 212" is honest.
			const total = run({ ...p, limit: Number.MAX_SAFE_INTEGER }, all).length;
			const rows = run(p, all);
			return { kind: 'table', columns: p.columns, rows, total, truncated: total > rows.length };
		}
		const action = ctx.actions.get(stmt.command);
		if (!action) return error(`${ctx.t.unknownCommand}: ${stmt.command}`);
		if (!action.entity) return error(`${ctx.t.unknownCommand}: ${stmt.command}`);
		const entity = action.entity;
		const where: Cond | undefined = stmt.where;
		const matched = run(
			plan(ctx.registry, {
				kind: 'select',
				columns: ['id'],
				entity,
				order: [],
				limit: 500,
				...(where ? { where } : {})
			}),
			await ctx.load(entity)
		);
		const ids = matched.map((r) => String(r.id));
		if (ids.length === 0) return info(ctx.t.nothing);
		const what = ctx.actions.plan(stmt.command, ids as never);
		// A write shows its plan first and runs only with --apply, wherever it was typed.
		if (!stmt.apply) return info(ctx.t.plan(what, ids.length), ctx.t.needApply);
		const outcome = await ctx.actions.run(stmt.command, ids as never, 'terminal');
		if (outcome === 'done')
			return { kind: 'text', tone: 'success', lines: [ctx.t.done(ids.length)] };
		const words = {
			refused: ctx.t.refused,
			failed: ctx.t.failed,
			cancelled: ctx.t.cancelled,
			queued: ctx.t.queued
		};
		return error(words[outcome]);
	} catch (e) {
		return failure(e, line);
	}
}

function failure(e: unknown, line: string): TerminalResult {
	if (e instanceof UsqlError) {
		// A caret under the spot, when the parser knows it.
		const marker = e.at > 0 ? [line, `${' '.repeat(e.at)}^`] : [];
		return error(e.message, ...marker);
	}
	return error(e instanceof Error ? e.message : String(e));
}
