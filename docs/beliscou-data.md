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
| `looks` | `body`, `tail` and `marks` for "Que peixe é?", the most typical value first. The values are those of `QUESTIONS` in `identify.js` |
| `hour` | When it is active. `best`: `noite`, `dia`, `manha`, `lusco` (dawn and dusk) or `calor`; `say`, one sentence; `src`, `[[label, url], ...]`; `muddy`: fished in a rising, muddy river. Only from a source. Without it `habit()` in `hours.js` reads `when` and the app says it is general guidance. Read: FishBase, the North Carolina page on catfish and the abstract on jundiá. Known from search summaries only, because the sites refuse automated reading or did not answer: tilapia, corvina, dourado and bass |
| `tell` | One sentence with the sign that sets it apart |
| `care` | How to hold it. `kind`: `ferrao`, `dentes`, `corte`, `espinhos` or `calmo` (nothing to fear), which sets the word and colour; `say`, one line; `hold`, what to do; `src`: a key of `SOURCES` in `care.js`. `fb` (FishBase) backs only the number of spines. Without it the app shows no source |
| `min` | Smallest legal size: `cm`, total length; `src`, `[label, url]`; `note`. Only from a source. Without it the card says none was found |
| `nomin` | Why the size found in the law does not fit this fish |

A fish named in the `fish` field of a rule is protected: it needs no bait advice, and a pond that stocks it must list it in `sport`.

## baits.json

| Field | Meaning |
|---|---|
| `id` | Also the name of the model in `bait3d.js` and of the picture, `bait/<id>.webp` |
| `name`, `kind` | `kind` is `natural` or `artificial` |
| `match` | A regular expression, tried against the `natural` or `artificial` text of each fish. It decides which fish the bait is for, so nothing is listed twice |
| `what`, `use` | What it is; how to put it on the hook or work it |
| `src` | Source of `use`. Without it the app says it is general guidance |

The sources are pages of Take Me Fishing, known from search summaries only: the site could not be opened from where this was written. How each artificial bait is worked is not here but in `app/work.js`, because it goes with the film. Its sources were read, except the two marked `unread`.

Some baits named in `species.json` have no model yet: fruit, algae, squid, clam, fish eggs, pasta and the beach worm.

## waters.json

Every open water the app lists: 266 rivers and streams, 66 lagoons, 31 dams and 11 stretches of beach.

| Field | Required | Meaning |
|---|---|---|
| `name`, `town` | yes | Together they must be unique, and they are the key of saved trips: do not rename. Repeated names, such as Rio Turvo, are different rivers |
| `kind` | yes | `rio`, `lagoa`, `represa` or `mar` |
| `lat`, `lng` | yes | A point on the water, used when there is no `line` |
| `line` | no | Simplified course or shore, a list of `[[lat, lng], ...]`. Distance, pin and Google buttons use its nearest point. About 1 km of error |
| `rules` | yes | Rule area of the water itself, a key of `areas` in `rules.json` |
| `fish`, `also` | no | Found there according to GBIF records; ids from `species.json`, and names of fish that have no card |
| `cited`, `alsoCited` | no | Named by the fishing guide, with no record there |
| `basin` | no | Only when there is neither of those: fish found in at least 40% of the waters of the same basin that have a list |
| `closed` | no | Why nobody may fish there. Removes *Pescar aqui* |
| `limits` | no | Limits of this water, from the official texts, park and Indigenous land borders |
| `dams` | no | Hydro dams on the river |
| `points` | no | Spots named by the guide that can be recognised on a map |
| `km`, `ha`, `towns`, `more` | no | Length in the state, area, towns it passes and how many more |
| `src` | no | The guide's page |

> [!NOTE] Where it comes from
> IBAMA publishes when and where fishing is forbidden, not a list of fishing spots. The waters come from the registers of ANA, the national water agency: rivers that drain more than 250 km², smaller ones that the guide covers, natural lagoons with a name, and reservoirs over 100 ha.
>
> The fish come from GBIF records within about 3 km of each water, asked for on 30 December 2026. Any that the inventory of Bertaco and others (2016) does not know in that basin were removed, except the palometa, which has spread since.
>
> Left out: about 860 irrigation and cattle dams on private land, reservoirs of drinking water, and streams below 250 km² with no guide page.

## dams.json

Hydro dams, `name`, `lat` and `lng`, from ANA's dam register. In the closed season the map draws the 1,500 m around each where nobody may fish. Waterfalls and rapids have the same limit, but no register lists them.

## spots.json

One reference point per town, for the forecast, the river and sea data, and the rule areas. Trips logged before `waters.json` existed point to them, so keep their names.

| Field | Meaning |
|---|---|
| `town`, `water` | Town, and the river, lagoon or beach there |
| `lat`, `lng` | Of the town |
| `kinds` | `rio`, `mar` or both |
| `rules` | Rule area, a key of `areas` in `rules.json` |

The three nearest points decide which rule areas apply. Near a divide the app shows more than one.

## rules.json

`checked` is the day the rules were last checked. After 120 days the app says they are too old to trust. `areas` names the six rule areas.

| Field of a rule | Meaning |
|---|---|
| `title`, `text`, `sources` | Shown on the Regras tab |
| `level` | `stop`, `check` or `tip` |
| `areas` | Where it applies; left out for the whole state |
| `from`, `to` | `MM-DD`, both days included; left out for all year. Only closed seasons have them: they turn the banner red |
| `fish` | The protected fish |
| `disputed` | `true` when sources disagree; shows *Confirme* |

> [!CAUTION]
> The closed seasons and the Tramandaí limits were read in the official texts. The others come mostly from news and guides, and 5 of the 16 are marked `disputed`. The app tells people to confirm with the Patram; keep that sentence.

## Made by the build

| File | Holds |
|---|---|
| `weather.json` | `built`, and hourly forecasts by town. Empty when there is no WeatherAPI key |
| `snapshot.json` | Artifact only: sea or river, and fish records, by town |
| `geo.json` | Artifact only: `near` (land outside the state), `state`, `lake`, `borders` |
