# Contributing

Thanks for helping. For anything larger than a fix, open an issue first so we agree on the shape before you write it.

```sh
corepack enable
pnpm install
pnpm --filter @miral-ui/svelte exec playwright install chromium
pnpm dev
```

1. Branch from `main`.
2. Make the change, with a test. New parts also go in the showcase and in `packages/svelte/llms.txt`.
3. Run `pnpm lint && pnpm check && pnpm test && pnpm build`.
4. Add a line under "Unreleased" in `CHANGELOG.md` if a user of the package would notice.
5. Open a pull request. Add a picture, light and dark, if it changes how something looks.

`AGENTS.md` lists the layers and rules of the code. They apply to people too.

By contributing you agree that your work is licensed under the [Apache License 2.0](LICENSE).
