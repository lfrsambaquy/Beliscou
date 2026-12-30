# Beliscou

A phone web app, in Portuguese, for fishing in Rio Grande do Sul, Brazil: pesque e pague ponds, rivers, lagoons and sea, the fish and their baits,
weather and moon, closed seasons, and a private trip log that looks for what works. For personal use.

Plain JavaScript modules, no framework and no build dependencies. No Google key and no paid service.

## Run

Needs Python 3 and Node 22 or newer.

```sh
python3 build.py --sample            # made-up weather, no network
python3 -m http.server -d site       # http://localhost:8000
node test.mjs                        # data, rules, dates and learning
```

`node tests/phone.mjs` goes through a whole trip on three phone sizes. It needs Playwright: see [How to](docs/beliscou-how-to.md#test).

## Publish

| Where | How | Weather |
|---|---|---|
| GitHub Pages | A push to `main` and an hourly run of [`publish.yml`](.github/workflows/publish.yml), once Pages is on | Live |
| claude.ai artifact | `python3 build.py --artifact`, then publish `site/` | Saved in the build, good for about a week |

## Documentation

The notes in `docs/` are an Obsidian-friendly set. Start at [Beliscou](docs/beliscou.md).

- [Architecture](docs/beliscou-architecture.md): modules, the two builds, storage, outside services
- [Data files](docs/beliscou-data.md): every field of the ponds, fish, places and rules
- [How to](docs/beliscou-how-to.md): test, publish, and make the usual changes
- [Design](docs/beliscou-design.md): logo, colours, phone layout, wording
- [Decisions](docs/beliscou-decisions.md): what was chosen or refused, and why
- [Backlog](docs/beliscou-backlog.md): known limits and next steps
- [Changelog](CHANGELOG.md)

## Credits

Leaflet and SunCalc are in `app/vendor/` with their licences. Photos come from iNaturalist, and most of their licences forbid commercial use.
Map data: OpenStreetMap, IBGE (geodata-br) and Natural Earth. Weather, sea and rivers: Open-Meteo. Fish records: GBIF. The wordmark is drawn from the Fredoka typeface.
