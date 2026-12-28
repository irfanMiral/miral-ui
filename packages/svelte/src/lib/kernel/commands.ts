import type { ContextKeys } from './context';

export interface Command {
	/** Stable id, like `sales.customer.new`. Keybindings and menus refer to it. */
	id: string;
	/** What people read in the palette and menus, already translated. */
	title: string;
	/** Groups commands in the palette, like "Tabs". */
	category?: string;
	/** Context condition; the command is hidden and inert while it is false. */
	when?: string;
	/** Default shortcut, e.g. `alt+t`. Users can rebind it. */
	keybinding?: string;
	/** Menu of the menu bar this command appears in, like `view`. The command's group orders it. */
	menu?: string;
	/** Items of one group sit together, groups are divided by a line. */
	group?: string;
	/** Puts the command into a submenu of that name inside its menu (already translated). */
	submenu?: string;
	/** Context condition that draws a tick in the menu while it holds, for a choice among several. */
	checked?: string;
	run: (...args: unknown[]) => unknown;
}

/** One place for everything a person can do. Buttons, menus, the palette and keys all call it. */
export class CommandRegistry {
	readonly #commands = new Map<string, Command>();
	readonly #context: ContextKeys;

	constructor(context: ContextKeys) {
		this.#context = context;
	}

	/** Adds a command; returns the function that removes it again (a module being unloaded). */
	register(command: Command): () => void {
		if (this.#commands.has(command.id))
			throw new Error(`command already registered: ${command.id}`);
		this.#commands.set(command.id, command);
		return () => {
			if (this.#commands.get(command.id) === command) this.#commands.delete(command.id);
		};
	}

	get(id: string): Command | undefined {
		return this.#commands.get(id);
	}

	/** Whether the command exists and its condition holds right now. */
	enabled(id: string): boolean {
		const command = this.#commands.get(id);
		return !!command && this.#context.matches(command.when);
	}

	/** Runs a command. Resolves to false when it is unknown or disabled, without throwing. */
	async execute(id: string, ...args: unknown[]): Promise<boolean> {
		const command = this.#commands.get(id);
		if (!command || !this.#context.matches(command.when)) return false;
		await command.run(...args);
		return true;
	}

	/** Commands that apply now, for the palette: by category, then title. */
	available(): Command[] {
		return [...this.#commands.values()]
			.filter((command) => this.#context.matches(command.when))
			.sort(
				(a, b) =>
					(a.category ?? '').localeCompare(b.category ?? '') || a.title.localeCompare(b.title)
			);
	}
}
