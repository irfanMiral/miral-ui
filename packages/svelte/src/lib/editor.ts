// `@miral-ui/svelte/editor`: the rich text editor. Its own entry, so an app that has no rich text
// does not install or bundle ProseMirror and markdown-it.
export { default as RichText } from './controls/RichText.svelte';
export type { RichTextEditor, RichTextLabels } from './controls/rich-text-types';
