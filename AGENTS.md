# Working on Miral UI

pnpm workspace. The library is `packages/svelte` (`@miral-ui/svelte`); `src/showcase` is an app built with it.
To build an app **with** the library, read `packages/svelte/llms.txt` instead of this file.

## Commands (repository root)

| Command | Does |
|---|---|
| `pnpm dev` | showcase on http://localhost:5173 |
| `pnpm lint` | format, eslint, unused styles, ground rules |
| `pnpm check` | types |
| `pnpm test` | unit and browser tests (`CHROMIUM_PATH=` for a system browser) |
| `pnpm build` | `dist/`, checked by publint |

Run lint, check, test and build before you say a change is done.

## Layers in `src/lib`

`utils < theme < storage < components < controls < kernel < views < shell`. Import only from your own layer and the ones before it. `scripts/check-rules.mjs` enforces it.

- `components`: only show something. `controls`: wrap a ui-sdk part.
- `kernel`: tabs, views, commands, menus, entities. No markup.
- `views`: whole pages (list, form, record). `shell`: the workbench around them.

## Rules

- `src/lib/index.ts` is the public API. Adding a name is a feature, removing or changing one is breaking.
- Behaviour (keyboard, focus, ARIA) comes from ui-sdk. Never write a `role=` for something it ships.
- No text in components: words come in as props or from `messages/*.json`, in every language there.
- Colours, sizes, shadows and focus come from `--miral-*` tokens. No accent stripes, no pure black or white.
- No `backdrop-filter`. Update DOM, do not rebuild it. Load what is large and rare with `import()`.
- An app's pages hold content, never looks: no `class` or `style`. What they lack becomes a part or an option here.
- A caller's `class` is added, not merged: do not write two utilities for one property.
- Comments say why, never what. Keep files small, one responsibility each.
- A new part needs a test, a place in the showcase and a line in `llms.txt`.
