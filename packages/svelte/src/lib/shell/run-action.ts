import type { MenuSpec } from '../controls/menu-entries';
import type { MenuAction } from './types';

const CHOICE = '\u0000';

/** The entries of an account or manage menu as the one menu part draws them; a choice of values is a
 *  submenu with the current one ticked. */
export function specsOf(actions: MenuAction[]): MenuSpec[] {
	return actions.flatMap((action, i): MenuSpec[] => {
		const group =
			actions.slice(0, i + 1).filter((one, at) => at === 0 || one.separated).length + '';
		if ('choices' in action)
			return action.choices.map((choice) => ({
				id: `${action.id}${CHOICE}${choice.value}`,
				label: choice.label,
				submenu: action.label,
				icon: action.icon,
				checked: choice.value === action.value,
				group
			}));
		return [
			{ id: action.id, label: action.label, icon: action.icon, shortcut: action.shortcut, group }
		];
	});
}

/** For a menu's `onAction`: runs the entry that was picked. */
export const runAction = (actions: MenuAction[]) => (id: unknown) => {
	const [name, value] = String(id).split(CHOICE);
	const action = actions.find((one) => one.id === name);
	if (!action) return;
	if ('run' in action) action.run();
	else if (value !== undefined) action.choose(value);
};
