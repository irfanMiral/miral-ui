import type { CommandRegistry } from './commands';
import type { ContextKeys } from './context';

export interface MenuDefinition {
	id: string;
	/** Already translated, like "View". */
	label: string;
	/** Lower comes first in the bar. */
	order?: number;
}

export interface MenuEntry {
	command: string;
	title: string;
	/** True when the command applies now; the bar greys it out otherwise. */
	enabled: boolean;
	/** A divider goes above the first entry of every new group. */
	group: string;
	/** Entries with the same name sit in one submenu. */
	submenu?: string;
	/** Whether the entry is ticked; left out for an entry that is not a choice. */
	checked?: boolean;
}

interface Placed {
	command: string;
	group: string;
}

/**
 * The menu bar's content. Menus are declared once by the app; commands put themselves into a menu
 * with `menu` and `group`, so a menu never lists something that is not a command.
 */
export class MenuRegistry {
	readonly #menus: MenuDefinition[] = [];
	readonly #placed = new Map<string, Placed[]>();
	readonly #commands: CommandRegistry;
	readonly #context: ContextKeys;

	constructor(commands: CommandRegistry, context: ContextKeys) {
		this.#commands = commands;
		this.#context = context;
	}

	define(menu: MenuDefinition): () => void {
		if (this.#menus.some((m) => m.id === menu.id))
			throw new Error(`menu already defined: ${menu.id}`);
		this.#menus.push(menu);
		return () => {
			this.#menus.splice(this.#menus.indexOf(menu), 1);
		};
	}

	place(menu: string, command: string, group = ''): () => void {
		const entry = { command, group };
		const list = this.#placed.get(menu) ?? [];
		list.push(entry);
		this.#placed.set(menu, list);
		return () => {
			list.splice(list.indexOf(entry), 1);
		};
	}

	/** Menus that have something in them, in bar order. */
	menus(): MenuDefinition[] {
		return this.#menus
			.filter((menu) => (this.#placed.get(menu.id)?.length ?? 0) > 0)
			.toSorted((a, b) => (a.order ?? 100) - (b.order ?? 100));
	}

	/** The entries of one menu, in the order commands were placed, grouped by `group`. */
	entries(menu: string): MenuEntry[] {
		const placed = this.#placed.get(menu) ?? [];
		const groups = [...new Set(placed.map((p) => p.group))];
		return groups.flatMap((group) =>
			placed
				.filter((p) => p.group === group)
				.flatMap((p) => {
					const command = this.#commands.get(p.command);
					if (!command) return [];
					return [
						{
							command: command.id,
							title: command.title,
							enabled: this.#context.matches(command.when),
							group,
							submenu: command.submenu,
							checked: command.checked ? this.#context.matches(command.checked) : undefined
						}
					];
				})
		);
	}
}
