# Changelog

Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Versions: [Semantic Versioning](https://semver.org/). Below 1.0 a minor version can break the API.

## [Unreleased]

## [0.3.8] - 2027-01-02

- `TabHeader`'s two wide-screen conditions (`{#if bar.alternative …}` and `{#if bar.applyLabel …}`) now actually carry the optional-chaining guard described in 0.3.7, which shipped without the source change: the crash when switching between a form tab and a list tab is fixed here for real.

## [0.3.7] - 2027-01-02

- `TabHeader` reads the form bar optionally in its two wide-screen conditions (`alternative` and `apply`) like it already does everywhere else, fixing a page crash when switching repeatedly between a record tab that edits and a tab that lists rows.

## [0.3.6] - 2027-01-01

- `PictureGrid` adds opt-in drag-to-reorder (`onreorder`, pointer drag and `Alt` + arrow/`Home`/`End` keys) and an optional larger first tile (`lead`) that adapts cleanly across wide and narrow containers.

## [0.3.5] - 2026-12-31

- `TabHeader` guards form bar reads during tab teardown, and `FormView` / `useTabForm` stop reading derived form state once unmounted, fixing a crash when switching between record tabs with different forms.

## [0.3.4] - 2026-12-31

- Below 64rem of room, the stacked cards of a tabbed form stay above the side card instead of spilling over it, even in a wide window.

## [0.3.3] - 2026-12-31

- A tabbed form pane that holds only a rich text editor runs edge to edge inside its card without outer padding or a second border.

## [0.3.2] - 2026-12-31

- From 64rem the cards of a tabbed form fill the height of the window, and a long text fills its card.

## [0.3.1] - 2026-12-31

- `FormView` shows its narrow column as tabs (`side` with two or more groups, or `tabbed`); the columns of such a form scroll by themselves.
- `Panes` and `HeadTools`.
- A record page in a window tab has its parts in the head row; the window tab names the record and shows its badge.

## [0.3.0] - 2026-12-30

- **Breaking:** Moved `RichText` to `@miral-ui/svelte/editor` with optional `markdown-it` and `prosemirror-*` peer dependencies. Pass `editor={RichText}` to `FormView` for `richtext` fields; without it, `richtext` fields fall back to `Textarea`.
- **Breaking:** Raised `svelte` peer dependency to `^5.56.0` and migrated all `{@const}` tags to Svelte 5 `$derived` declaration tags.
- Replaced `@tailwindcss/forms` with native form-control reset CSS in `styles.css`.
- Updated `@ui-sdk/core` and `@ui-sdk/svelte` to `0.1.0-beta.26`, `@fontsource-variable/inter` to `^6.0.1`, `@lucide/svelte` to `^1.96.0`, and dev dependencies.
- Enforced `--fail-on-warnings` in `svelte-check`, grouped `@ui-sdk/*` in Dependabot, and added auto-merge for patch and minor Dependabot updates.

## [0.2.4] - 2026-12-30

- Publishes the 0.2.2 changes to npm after fixing Node setup order in the release workflow.

## [0.2.3] - 2026-12-30

- Publishes the 0.2.2 changes to npm using the updated release workflow.

## [0.2.2] - 2026-12-30

- Mobile: the phone layout shows touch density while the saved density stays as it is; tapping a page closes the sidebar drawer; the top bar shows the app's logo and the right panel's switch.
- Touch density gives controls, icon buttons, menu entries, tree rows and rail entries a full 44px target with larger icons and text.
- Save and Cancel in the tab header close the tab; a new Apply button saves and keeps it open.
- `logo` snippet on `WorkbenchApp` (shown in the title bar and phone top bar).
- Font family and text size preferences: `FONT`, `TEXT_SIZE`, `asFont`, `asTextSize`, `fontAction`, `textSizeAction`, `data-font` and `data-text-size` on `<html>`.
- `densityFor(saved, phone)` gives a phone touch density on the server's first paint.
- Typography: weights follow one rule (400 everywhere, 600 only for page, panel and section titles).
- `RecordView` puts its aside in a 2:1 column from 64rem of room.

## [0.2.1] - 2026-12-28

- `Menu` takes an `icon`: the button then looks like the icon buttons beside it.
- `PanelTree`, `DateInput` and `Textarea` have their types in the package again.

## [0.2.0] - 2026-12-28

- `TreePane`: a search field over a tree that scrolls by itself, with its scroll position kept outside; `Menu` has `pressed` for a filter that is switched on.

## [0.1.0] - 2026-12-28

First version: controls, whole pages (list, form, record), the workbench shell, themes, English and Turkish words.

- Lists as working tables: cells for numbers, choices, dates, ticks and server lookups, fields that are always open, a state per row, groups of the app, sorting by the server, cards on a phone.
- `PageView` has a bar of `tools`, and a form field can be a `switch`.
- `Lookup` and a `LineGrid` column can take free text (`free`), a `Tree` row can say more on hover (`title`) and stand out (`strong`), a field's check can answer in a `plain` tone.
- `Lookup` has an end text and an extra entry, `LineGrid` has day and time cells, `Dialog` has a wide size.
