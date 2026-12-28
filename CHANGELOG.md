# Changelog

Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Versions: [Semantic Versioning](https://semver.org/). Below 1.0 a minor version can break the API.

## [Unreleased]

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
