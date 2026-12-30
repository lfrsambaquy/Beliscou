---
title: "Beliscou: data files"
aliases: [Beliscou data]
tags: [project/beliscou, type/reference]
created: 2026-12-30
updated: 2026-12-30
---

# Data files

Up: [Beliscou](beliscou.md)

All in `app/`, edited by hand. Names are in English and values shown to the reader are in Portuguese. `node test.mjs` checks them.

> [!IMPORTANT]
> Leave out what no source says. The app has a sentence for every missing field, and a guess would look like a fact.

## ponds.json

Pesque e pague ponds.

| Field | Required | Meaning |
|---|---|---|
| `name`, `town` | yes | Together they must be unique |
| `lat`, `lng` | yes | The pond's point on Google Maps |
| `approx` | no | `true` when the point is only the town or district; the card says so |
| `gid` | no | Google's id of the place, starting with `ChIJ`. The buttons then open the exact listing, with today's hours |
| `src` | yes | `[[name, address], ...]`: where the facts came from |
| `addr`, `open`, `price`, `rules` | no | Text shown as it is |
| `phone` | no | `(51) 99999-9999` or `(51) 3333-3333` |
| `wa` | no | `true` when a source gives a WhatsApp link for the phone |
| `closed` | no | Weekdays it closes, 0 is Sunday; `[]` when it opens every day. Needs `open` |
| `seen` | no | `YYYY-MM-DD`, the day the phone and hours were last seen on Google or on the pond's own page. Shown on the card |
| `fish` | no | Fish ids from `species.json`, each with `pp` in `where` |
| `sport` | no | The fish in `fish` that must go back to the water |
| `release` | no | `["sim" or "talvez", reason]`, only when a source says so |
| `official` | no | `true` when a source is the pond itself |

```json
{"name": "Pesque Pague Exemplo", "town": "Estrela", "lat": -29.50, "lng": -51.96, "approx": true, "phone": "(51) 99999-9999",
 "open": "Terça a domingo, das 8h às 18h", "closed": [1], "seen": "2026-12-19", "fish": ["tilapia", "traira"], "release": ["sim", "Lago só de pesque e solte."],
 "src": [["Site do pesqueiro", "https://example.com/"]]}
```

## species.json

| Field | Meaning |
|---|---|
| `id` | Also the name of the photo, `fish/<id>.jpg`, and of the model in `fish3d.js` |
| `name`, `sci` | Common and scientific names |
| `key` | GBIF species key, for the records |
| `where` | `pp` (pesque e pague), `rio`, `mar` |
| `native` | `false` shows it only for ponds that stock it |
| `months` | `[first, last]` good months; may cross New Year, as in `[10, 4]` |
| `when`, `eats`, `how` | Best conditions, diet, how to fish for it |
| `prefer` | `natural`, `artificial` or `ambas` |
| `natural`, `artificial` | Baits of each kind |
| `src` | Source of the bait advice. Without it the app says it is general guidance |
| `photo` | `[author, licence, iNaturalist photo id]` |

A fish named in the `fish` field of a rule is protected: it needs no bait advice, and a pond that stocks it must list it in `sport`.

## spots.json

Reference points for open water, one per town. They are not checked access points.

| Field | Meaning |
|---|---|
| `town`, `water` | Town, and the river, lagoon or beach there |
| `lat`, `lng` | Of the town |
| `kinds` | `rio`, `mar` or both |
| `rules` | Rule area, a key of `areas` in `rules.json` |

The three nearest points decide which rule areas apply. Near a divide the app shows more than one.

## rules.json

`checked` is the day the rules were last checked. After 120 days the app says they are too old to trust. `areas` names the four rule areas.

| Field of a rule | Meaning |
|---|---|
| `title`, `text`, `sources` | Shown on the Regras tab |
| `level` | `stop`, `check` or `tip` |
| `areas` | Where it applies; left out for the whole state |
| `from`, `to` | `MM-DD`, both days included; left out for all year. Only closed seasons have them: they turn the banner red |
| `fish` | The protected fish |
| `disputed` | `true` when sources disagree; shows *Confirme* |

> [!CAUTION]
> The rules come mostly from news and guides, not from the text of the law. Seven of the fourteen are marked `disputed`. The app tells people to confirm with the Patram; keep that sentence.

## Made by the build

| File | Holds |
|---|---|
| `weather.json` | `built`, and hourly forecasts by town. Empty when there is no WeatherAPI key |
| `snapshot.json` | Artifact only: sea or river, and fish records, by town |
| `geo.json` | Artifact only: `near` (land outside the state), `state`, `lake`, `borders` |
