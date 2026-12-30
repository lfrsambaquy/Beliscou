# Pesca RS

A phone web app in Portuguese for fishing in Rio Grande do Sul: pesque e pague ponds, open water, fish and baits, weather, moon and rules.
Personal use. No paid service and no Google key: the map is OpenStreetMap, and buttons open Google Maps.

`.github/workflows/publish.yml` publishes it with GitHub Pages once that is on (Settings > Pages > Source: GitHub Actions).

- `app/ponds.json`: the ponds. `phone`, `open`, `price`, `rules` and `fish` are left out when no source had them. `closed`: weekdays it closes (0 is Sunday);
  leave it out when unknown. `sport`: fish that must go back to the water. `release`: `sim` or `talvez` plus the reason, only when a source says so. Coordinates are the town or district, so distances are approximate.
- `app/species.json`: the fish. `where`: `pp` (pesque e pague), `rio`, `mar`. Fish that are not native show only for ponds that stock them.
  `src` is the source of the bait advice; without it the app says it is general guidance.
- `app/fish/`: photos from iNaturalist, recompressed. `photo` in `species.json` is the author, licence and photo number. Most licences forbid commercial use.
- `app/fish3d.js`: the swimming fish, a toy built from a few numbers per species.
- `app/log.js`, `app/learn.js`: the trip log and what it learns. Trips stay on the phone (`localStorage`); only the backup file leaves it.
  A pattern needs 6 trips, 3 in the group and 3 outside, and must beat shuffled copies of the same trips. Everything but the place is compared inside the same place.
- `app/rules.json`: rules with sources. Change `checked` only after checking them again; after 120 days the app says they are too old.
- `app/spots.json`: open-water reference points. `rules` is the rule area; the three nearest points decide which rules show.
- Weather: with the optional secret `WEATHERAPI_KEY`, `build.py` publishes hourly forecasts for the towns in `spots.json`, never the key.
  Without it the phone asks Open-Meteo.
- The phone also calls GBIF (fish records), Open-Meteo (sea and rivers) and OpenStreetMap (more places), with a rounded position. Open-Meteo also gets the dates of a logged trip.

## On claude.ai

`python3 build.py --artifact` builds `site/` for a claude.ai artifact, where a page may not call other sites or ask for the position. It ships with a week of forecasts,
river and sea data, fish records and `artifact/geo.json`, a map of the state from IBGE (geodata-br) and Natural Earth. The log is kept in the viewer's own account (`app/cloud.js`).
Build and publish again for a newer forecast. The page needs the `db`, `user`, `downloads` and `ui` capabilities.

Test: `node test.mjs`. Preview: `python3 build.py --sample`, then `python3 -m http.server -d site`.
