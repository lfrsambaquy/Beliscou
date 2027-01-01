---
title: "Beliscou: architecture"
aliases: [Beliscou architecture]
tags: [project/beliscou, type/reference]
created: 2026-12-30
updated: 2026-12-30
---

# Architecture

Up: [Beliscou](beliscou.md)

A static page. `build.py` copies `app/` to `site/`, adds the weather, and `site/` is what gets published. There is no server and no bundler: the browser loads the modules as they are.

```mermaid
flowchart LR
  index[index.html] --> app[app.js]
  app --> lib[lib.js]
  app --> log[log.js]
  app --> map[map.js]
  app --> fish3d[fish3d.js]
  app --> bait3d[bait3d.js]
  app --> work3d[work3d.js]
  app --> work
  work3d --> work[work.js]
  app --> hourcard[hourcard.js]
  app --> rate[rate.js]
  log --> rate
  hourcard --> hours[hours.js]
  hours --> lib
  work3d --> bait3d
  work3d --> stage3d
  app --> guide[guide.js]
  guide --> care[care.js]
  app --> care
  log --> care
  log --> photos[photos.js]
  log --> measure[measure.js]
  measure --> photos
  learn --> photos
  guide --> knots[knots.js]
  guide --> knot3d[knot3d.js]
  app --> knot3d
  knot3d --> knots
  knot3d --> stage3d
  app --> identify[identify.js]
  bait3d --> fish3d
  fish3d --> stage3d[stage3d.js]
  bait3d --> stage3d
  app -. "claude.ai only" .-> cloud[cloud.js]
  log --> learn[learn.js]
  log --> lib
  data[(ponds, waters, dams, species, baits, spots, rules)] --> app
  build[build.py] --> weather[(weather.json)] --> app
```

## Modules

| File | Does |
|---|---|
| `app/app.js` | The page: position, tabs, filters, place and fish cards, weather, water, rules |
| `app/log.js` | The trip log: trips, the three-tap catch, backup, weather of a trip |
| `app/learn.js` | What trips can and cannot say; also cleans, merges and syncs trips. Pure functions |
| `app/rate.js` | The stars of a place: the ones to tap, the average and what you wrote |
| `app/lib.js` | Distances, seasons, active rules, moon, tides, point in polygon. Pure functions |
| `app/cloud.js` | Sends and receives trips through the viewer's Claude account |
| `app/map.js` | Leaflet map: OpenStreetMap tiles, or the built-in map when `geo` is given |
| `app/stage3d.js` | The one WebGL canvas every 3D card shares: camera, touch, loop |
| `app/fish3d.js` | The swimming toy fish: shapes, colours and shaders |
| `app/guide.js` | Pages over the app: the first fishing trip and the ruler. Its `sheet()` opens every other page |
| `app/care.js` | How to hold each fish, and the first aid page |
| `app/photos.js` | The photos of catches: makes them small, keeps, packs and restores them |
| `app/measure.js` | The size of a fish from a photo: `fishSize()`, and the page to mark the points |
| `app/knots.js` | Nine knots as curves in space: `strands(knot, t)` gives the lines at any moment, `draw()` an SVG of a step |
| `app/knot3d.js` | A knot tying itself in 3D, with its step buttons, and the "Nós" page |
| `app/identify.js` | "Que peixe é?": the questions, `rank()` and its page |
| `app/work.js` | How each artificial bait is worked: moves, texts, and `film()`, which gives its place at any second. No drawing |
| `app/work3d.js` | The water from the side: bait, rod, line, path and fish, with the step buttons |
| `app/hours.js` | The best hours: when a fish is active, how the river and tide move, which stretch wins. Pure functions |
| `app/hourcard.js` | The "Melhores horas" card: three days as bars, with the reasons |
| `app/bait3d.js` | The 24 bait models; the live fish borrows the lambari of `fish3d.js` |
| `app/sw.js` | Offline copy, GitHub Pages only |
| `build.py` | Builds `site/` |
| `artifact/snapshot.py` | Forecasts, water and fish records for the artifact build |
| `artifact/geo.py` | Draws `artifact/geo.json`, the built-in map |
| `tools/bait-pictures.mjs` | Draws the still pictures in `app/bait/` from the models |
| `brand/render.mjs` | Draws the icons from the SVG files |

`lib.js` and `learn.js` never touch the page or the network, so `test.mjs` can test them in Node. Keep it that way.

## Two builds, one code base

`python3 build.py --artifact` adds `<meta name="hosted">`, and `HOSTED` in `app.js` follows it.

| | GitHub Pages | claude.ai artifact |
|---|---|---|
| Position | From the phone | Pick a town or tap the map |
| Map | OpenStreetMap | `artifact/geo.json` |
| Weather | Live, or `weather.json` with a WeatherAPI key | `weather.json`, saved in the build |
| Sea, rivers, fish records | Live | `snapshot.json`, saved in the build |
| "Procurar mais lugares" | OpenStreetMap | Hidden |
| Trip log | On the phone | On the phone and in the Claude account |
| Offline | Yes, `sw.js` | No |

The two logs are separate. A backup saved in one can be restored in the other.

## Outside services

Only the GitHub build calls these from the phone. All positions but the map tiles are rounded.

| Service | For | Kept on the phone |
|---|---|---|
| Open-Meteo forecast | Weather here, and the weather of a trip | 1 hour; for good inside a trip |
| Open-Meteo archive | Weather of a trip older than 85 days | For good inside the trip |
| Open-Meteo marine, flood | Sea within 15 km of the beach, else the largest river in the model cells around, some 8 km | No |
| GBIF | Is this point in the state? | 365 days |
| GBIF | Fish records around the point | 30 days |
| Overpass (OpenStreetMap) | More places, only when asked | 30 days |
| OpenStreetMap tiles | The map | By the browser |

When a service fails, its section says so and the rest of the page works.

## Saved on the phone

`localStorage`, every key starting with `pesca:`. Each value is `{at, v}`: when it was saved, and the value.

| Key | Holds |
|---|---|
| `pos`, `radius`, `release` | Last position, search radius, release filter |
| `trips` | Every trip |
| `gone` | `{id: rev}` of deleted trips, so another device does not bring them back |
| `copied` | How many trips the last backup had |
| `nota:<place>` | Your note about a pond |
| `tempo:`, `uf:`, `osm:`, `peixes:` | Saved answers from the services above |

Photos are too big for `localStorage`. They are in IndexedDB, database `beliscou`, store `photos`: the id is the time in base 36 plus six random characters, the value the bytes of a JPEG of at most 1,600 px. The canvas that shrinks them also drops the camera's data, position included. A photo that no catch uses is removed the next time the app opens, after one day. The key `half` keeps the catch being written, because a phone may close the page while the camera is open.

## A trip

```js
{
  id, rev,                      // rev grows with every change; the higher one wins when two devices disagree
  start, end,                   // milliseconds; end is null while fishing
  draft,                        // true while a past trip is being written
  place: {name, key, lat, lng}, // or null; a typed place may have no position
  natural, artificial,          // baits tried, also when nothing was caught
  catches: [{fish, n, bait, kind, kept, cm, est, pics, at}],   // kind: "natural" or "artificial"; est: cm came from a photo; pics: ids of up to 4 photos; the last four are optional
  notes,                        // what you saw; shown with the stars on the card of the place
  stars,                        // 1 to 5 for the place on that day, or absent
  wx: {temp, wind, hpa, change, rain}               // or null; change is the pressure against a day before
}
```

> [!WARNING]
> `clean()` in `learn.js` drops every field it does not know, both from backups and from the account. A new field must be added there too, or it disappears on the next sync.

## How it learns

`patterns()` in `learn.js` compares trips by place, time of day, bait, pressure, wind and moon.

1. It waits for 6 trips, with at least 3 in the group and 3 outside it.
2. It compares fish caught with fish expected from the hours fished. Everything but the place is compared inside the same place, so a good pond does not make its usual bait look good.
3. It pulls small groups towards "no difference", and ignores differences under 25%.
4. It shuffles the same trips 400 times. If chance does as well 2% of the time or less, the app says *padrão que se repete*; up to 15%, *só uma pista, pode ser acaso*; above that, nothing.

## Sync on claude.ai

Each trip is one document in `data/users/<viewer id>/`, private to the viewer. Pond notes share the document `notas`. The phone's copy is the working one: it saves there first and sends after 0.8 seconds.
Photos are not sent: the other device shows *Foto em outro aparelho*. A backup carries them.
A deleted trip leaves `{gone: true, rev}`. A trip missing on the server is sent again, never deleted here.
