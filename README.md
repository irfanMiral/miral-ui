<div align="center">

<img src="packages/svelte/static/favicon.svg" width="72" alt="">

# Miral UI

**Svelte 5 components for apps people work in all day.**

Controls, whole pages and a VS Code style workbench: tabs, split view, command palette, keyboard everywhere.

[![npm](https://img.shields.io/npm/v/@miral-ui/svelte)](https://www.npmjs.com/package/@miral-ui/svelte)
[![CI](https://github.com/irfanMiral/miral-ui/actions/workflows/ci.yml/badge.svg)](https://github.com/irfanMiral/miral-ui/actions/workflows/ci.yml)
[![License](https://img.shields.io/badge/license-Apache--2.0-blue)](LICENSE)

</div>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/workbench-dark.png">
  <img src="docs/workbench-light.png" alt="A list page in the workbench: module rail, sidebar, tabs, filters and a table">
</picture>

> [!NOTE]
> Version 0.x. It runs real apps, but a minor version can still change the API.

## Why

Most component libraries stop at the button. An admin panel, a CRM or a back office also needs lists with saved views, forms that keep unsaved work, records with tabs, and a frame around them. Miral UI has those, so a new page is mostly data.

- **Whole pages.** `ListView`, `FormView` and `RecordView` handle search, filters, sorting, bulk actions with undo, drafts and side panes.
- **A workbench.** Tabs that keep their state, split editors, command palette, menu bar, context menus and shortcuts.
- **Keyboard and screen readers.** Focus, selection and ARIA come from [ui-sdk](https://github.com/vercel-labs/ui).
- **Themes.** Light and dark, and your own colour with readable text on it.
- **Quick to use.** No blur effects behind the interface. Large parts load only when they are needed.
- **Cheap for coding agents.** One [`llms.txt`](packages/svelte/llms.txt) of a few KB describes the whole API.

## Install

Needs Svelte 5 and Tailwind CSS 4.

```sh
npm install @miral-ui/svelte @lucide/svelte tailwindcss @tailwindcss/vite
```

Add `tailwindcss()` from `@tailwindcss/vite` to the plugins in your Vite config, then import one stylesheet:

```css
/* src/app.css */
@import '@miral-ui/svelte/styles.css';
```

## Use a component

```svelte
<script lang="ts">
  import { Button, Field, Input, Toaster, toast } from '@miral-ui/svelte';

  let name = $state('');
</script>

<Field label="Name">
  <Input bind:value={name} />
</Field>
<Button variant="primary" onclick={() => toast(`Saved ${name}`)}>Save</Button>
<Toaster />
```

## Build an app on the workbench

A module is a set of pages. The workbench opens them as tabs.

```ts
// src/lib/customers.ts
import { defineModule, type ShellModule } from '@miral-ui/svelte';
import UsersIcon from '@lucide/svelte/icons/users';

export const customers = defineModule({
  id: 'customers',
  views: [
    {
      type: 'customers',
      pattern: '/customers',
      title: () => 'Customers',
      component: () => import('./Customers.svelte')
    }
  ]
});

export const menu: ShellModule[] = [
  {
    id: 'customers',
    label: 'Customers',
    icon: UsersIcon,
    items: [{ id: 'customers', href: '/customers', label: 'Customers', icon: UsersIcon }]
  }
];
```

```svelte
<!-- src/routes/+layout.svelte -->
<script lang="ts">
  import { afterNavigate, goto } from '$app/navigation';
  import { page } from '$app/state';
  import {
    Workbench,
    WorkbenchApp,
    coreLabels,
    messagesFrom,
    registerCoreCommands
  } from '@miral-ui/svelte';
  import words from '@miral-ui/svelte/messages/en.json';
  import { customers, menu } from '../lib/customers';
  import '../app.css';

  const { children } = $props();
  const messages = messagesFrom({ ...words, app_name: 'My app' });

  const workbench = new Workbench('my-app', (url) => void goto(url));
  workbench.use(customers);
  registerCoreCommands(workbench, coreLabels(messages));
</script>

<WorkbenchApp
  id="my-app"
  {workbench}
  session={{ user: { email: 'you@example.com' } }}
  router={{
    url: page.url.pathname + page.url.search,
    goto: (url) => void goto(url),
    afterNavigate
  }}
  modules={menu}
  {messages}
>
  {@render children()}
</WorkbenchApp>
```

Add an empty `src/routes/[...rest]/+page.svelte`, so SvelteKit accepts every address, and open `/customers`. The [showcase](packages/svelte/src/showcase) is a complete app built this way.

## Theme

Your colour on buttons, focus and selection, with a readable text colour picked for it:

```svelte
<script lang="ts">
  import { brandStyle } from '@miral-ui/svelte';
</script>

<div style={brandStyle({ primary: '#0f766e' })}>...</div>
```

Or override the tokens in CSS: `--miral-accent-hue`, `--miral-accent-chroma`, `--miral-hue`. The interface is dark at first; `data-theme="light"` on `<html>` makes it light, `"auto"` follows the system. `data-density` is `compact`, `comfortable` or `touch`.

## Packages

| Import | What |
| --- | --- |
| `@miral-ui/svelte` | Components, pages, workbench |
| `@miral-ui/svelte/terminal` | A command line over your records |
| `@miral-ui/svelte/editor` | Rich text Markdown editor (`RichText`, optional ProseMirror / markdown-it peers) |
| `@miral-ui/svelte/agent` | Lets an AI agent operate the page through the controls |
| `@miral-ui/svelte/styles.css` | Tailwind, tokens and all styles |
| `@miral-ui/svelte/messages/en.json`, `tr.json` | The words of the shell |

## Contributing

```sh
corepack enable && pnpm install && pnpm dev
```

See [CONTRIBUTING.md](CONTRIBUTING.md). Security problems: [SECURITY.md](SECURITY.md).

## License

[Apache-2.0](LICENSE) © [Irfan Miral](https://irfanmiral.com). Built on [ui-sdk](https://github.com/vercel-labs/ui), [Lucide](https://lucide.dev) and [Inter](https://rsms.me/inter/); see [NOTICE](NOTICE).
