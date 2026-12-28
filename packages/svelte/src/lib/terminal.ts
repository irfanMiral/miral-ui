// `@miral-ui/svelte/terminal`: the command line. Its own entry, so an app that has no terminal, or
// opens it later, does not load it with the shell.
export { default as TerminalView } from './shell/TerminalView.svelte';
export {
	execute as runTerminalLine,
	type TerminalContext,
	type TerminalResult
} from './kernel/terminal';
export {
	suggest as suggestTerminal,
	type Suggestion,
	type SuggestContext,
	type SuggestKind
} from './kernel/terminal-suggest';
