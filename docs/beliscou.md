---
title: Beliscou
aliases: [Beliscou, Pesca RS]
tags: [project/beliscou, type/index]
status: active
created: 2026-12-30
updated: 2026-12-30
---

# Beliscou

Fishing app for Rio Grande do Sul, in Portuguese, for personal use on a phone. *Beliscou* means "it nibbled".

> [!NOTE]
> The app is at <https://lfrsambaquy.github.io/Beliscou/>, with a capital B. The id inside backup files is still `pesca-rs`, the app's first name, and saved data starts with `pesca:`. See [Decisions](beliscou-decisions.md#names).

## Notes

| Note | Read it to |
|---|---|
| [Architecture](beliscou-architecture.md) | Find where something happens in the code |
| [Data files](beliscou-data.md) | Add or correct a pond, fish, place or rule |
| [How to](beliscou-how-to.md) | Test, publish, refresh the forecast, change the logo or colours |
| [Design](beliscou-design.md) | Keep new screens looking and sounding the same |
| [Decisions](beliscou-decisions.md) | Learn why it is this way before changing it |
| [Backlog](beliscou-backlog.md) | Pick the next thing to do |

## Before any change

1. Read the matching part of [Decisions](beliscou-decisions.md).
2. Make the change. If a field, module, saved key or outside service changed, update its note.
3. Run `node test.mjs` and, for anything on screen, `node tests/phone.mjs`.
4. Add a line under the day's date in the [changelog](../CHANGELOG.md), and set `updated` in the notes you edited.

## Rules that must not break

> [!IMPORTANT]
> - **Never make up data.** A pond without a known price has no `price`; the app then says it was not found.
> - **Never show an old rule as current.** `checked` in `rules.json` changes only after the rules were checked again.
> - **Never send the exact position** to a service that does not draw the map. It goes out rounded to about 1 km.
> - **Never lose a trip.** Old backups and saved trips must keep opening after any change to the log.
> - **Never put a key in the page.** `WEATHERAPI_KEY` stays in GitHub's secrets, and only forecasts are published.
