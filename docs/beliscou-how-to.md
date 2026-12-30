---
title: "Beliscou: how to"
aliases: [Beliscou how-to]
tags: [project/beliscou, type/how-to]
created: 2026-12-30
updated: 2026-12-30
---

# How to

Up: [Beliscou](beliscou.md)

Commands run from the root of the repository.

## Test

```sh
node test.mjs                     # seconds; GitHub runs it on every push

npm install --no-save playwright  # once
npx playwright install chromium   # once
python3 build.py --sample
node tests/phone.mjs shots        # three phone sizes; saves pictures in shots/
```

`tests/phone.mjs` blocks every outside service, so it also shows that the app works without them. It works on an `--artifact` build too.

## Publish on GitHub Pages

Once, in the repository settings:

- [x] Make the repository public. Pages on a private one needs a paid plan.
- [x] Settings > Pages > Source: **GitHub Actions**.
- [ ] Optional: Settings > Secrets and variables > Actions, add `WEATHERAPI_KEY`.

After that, every push to `main` and the hourly run publish it at `https://lfrsambaquy.github.io/Beliscou/`. The capital B matters. Renaming the repository changes the address, and an app already on a home screen stops opening.

> [!NOTE]
> GitHub turns off scheduled runs in a public repository after 60 days without activity. The app keeps working, because phones then ask Open-Meteo. Turn the workflow on again in the Actions tab.

## Publish on claude.ai

Ask Claude Code, in a session with this repository: *"Refresh the Beliscou artifact."* The steps are:

1. `python3 build.py --artifact`. It must print 46 forecasts, 46 waters and 46 fish lists; fewer means a service failed.
2. Find the artifact by its title, Beliscou, and read its current version.
3. Publish the files of `site/` over that version. Files that did not change can be left out.
4. Check that it still has the capabilities `db`, `user`, `downloads` and `ui`. Without them there is no log in the account and no backup file.

The forecast covers the build day and the seven after it.

## Add or correct a pond

1. Edit `app/ponds.json`, or `app/waters.json` for a river, lagoon or dam. Fields: [Data files](beliscou-data.md#pondsjson).
2. Add the source to `src`. For what you learned by phone or on a visit, name it so: `["Ligação em 05/01/2027", "<address of the pond's page>"]`.
3. For `gid`, search the pond in Google's [Place ID Finder](https://developers.google.com/maps/documentation/places/web-service/place-id). Take `lat` and `lng` from the same listing, and leave `approx` out.
4. If you checked the phone and hours, set `seen` to that day.
5. `node test.mjs`

When sources disagree, use the pond's own page, then the newest, and say so in `rules`.

## Add a fish

1. Add it to `app/species.json`, with its GBIF key from `https://api.gbif.org/v1/species/match?name=<scientific name>`.
2. Put a photo in `app/fish/<id>.jpg`, about 500 pixels wide, under a CC0, CC BY or CC BY-NC licence (the SA forms too). Record the author, licence and photo id.
3. Add its shape and colours to `LOOK` in `app/fish3d.js`.
4. `node test.mjs` fails until all three are there.

Every fish needs `looks` and `tell` for "Que peixe é?", and a `min` if the law has one: [species.json](beliscou-data.md#speciesjson).

## Add a bait

1. Add it to `app/baits.json`. `match` must find the fish it is for: [baits.json](beliscou-data.md#baitsjson).
2. Add its model to `MODEL` in `app/bait3d.js`: tubes, blobs and sheets, nose to the right, about 1.6 wide.
3. Run `node tools/bait-pictures.mjs`, which draws every still picture again, and look at the new one.
4. `node test.mjs` fails until all three are there.

## Change how a bait is worked

Every artificial bait needs an entry in `WORK`, in `app/work.js`; `node test.mjs` says if one is missing. `moves` has a list for each text in `say`. A move is made with `reel`, `flick`, `lift`, `sink` or `rest`: seconds, distance, and the depth it ends at, from 0 (surface) to -1 (bottom). `nose` is where the line is tied on the model.

## Add a knot

1. Add it to `KNOTS` in `app/knots.js`. Give the line's loose path as `loose`, in parts; `grow` says how many parts show after each step, and `poses` holds the same parts once tight.
2. Keep `z` honest: it decides which line passes over which. Two lines closer than 0.2 run into each other.
3. `say` has one sentence per step. Check the steps with a source and name it in `src`.
4. Tie it yourself with a string while the app plays it.

## Check the rules again

Do this at least every 120 days, and before 1 October and 1 November, when closed seasons start.

1. Go through each rule and its sources, and look for new ones from IBAMA, SEMA and the Patram.
2. Correct `app/rules.json`. Remove `disputed` only when the text of the law settles it.
3. Only then change `checked`.

## Add a module or another file

Add it to `FILES` in `app/sw.js`, or it is missing offline, and to the table in [Architecture](beliscou-architecture.md#modules). If the artifact does not need it, remove it in `hosted()` in `build.py`.

## Add something to a trip

1. Save it in `app/log.js`.
2. Let it through `clean()` in `app/learn.js`, with a value for old trips that lack it.
3. Test an old backup in `test.mjs`.

## Change the logo, icon or colours

- Icon: edit the files in `brand/`, then `node brand/render.mjs`. Phones keep the old icon until the app is removed and added again.
- Wordmark: `brand/wordmark.svg` is the source. Copy it into `#brand` in `app/index.html` with `class="logo"` and without `color`.
- Colours: the top of `app/style.css`, plus `app/map.js`, `app/manifest.json` and the `theme-color` lines of `app/index.html`. See [Design](beliscou-design.md#colours).

## Change the built-in map

`pip install shapely`, edit `artifact/geo.py`, then `python3 artifact/geo.py`. It downloads the borders again.
