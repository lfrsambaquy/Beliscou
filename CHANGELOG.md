# Changelog

Newest first, in the style of [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). There are no version numbers: `main` is what is published.

## 2027-01-01

### Added
- Stars and an observation for the place, asked when a trip ends. Every place card shows your average and what you wrote, "Seus lugares" in the log lists them from the best, and a point of your own joins the list and the map.

### Fixed
- Without signal, the card of a place did not change when a trip began or ended.

## 2026-12-31

### Added
- "Melhores horas" at the top of the Tempo tab: the best hours of three days for a place, a kind of water and a fish, with the reasons, the hours to avoid, the river trend or the tide, and what your log says. Every fish card opens it. Checked against the studies: jundiá, catfish and corvina were corrected, and the river is now compared with three days before.

### Fixed
- River flow beside large rivers. At Uruguaiana the app read a stream of 9 m³/s instead of the Rio Uruguai, because the model gives one river to each 5 km cell and only one cell was asked for.

## 2026-12-30

### Added
- "Como trabalhar" on every artificial bait: four steps in the water in 3D, with the rod, the line, the path of the bait and what the hands do.
- How to hold each fish, with a warning for stings, teeth, sharp gill covers and spines, on its card and in the log. "Me machuquei" has first aid and the phone numbers, without signal.
- Your own photos in the log, up to 4 per catch, kept on the phone without their position. The backup carries them.
- The size of a fish from a photo, against a card beside it, as a range.
- "Nós" in the Peixes tab: nine knots that tie themselves in 3D, one step at a time, for hooks, loops, joining lines and the reel. Each opens a video search on Instagram or YouTube.
- "Que peixe é?" in the Peixes tab: three questions on body, tail and marks, without signal.
- Minimum sizes for 15 fish, each with its source, and a ruler on the screen, set once with a bank card. The log warns about a kept fish that is too small.
- "Primeira pescaria": licence, tackle, rig, three knots, landing, releasing, keeping and safety. Opens before a place is chosen.
- 25 baits in 3D, 13 natural and 12 artificial, with how to hook or work each one. Tap a bait on a fish card, or open "Iscas" in the Peixes tab.
- Documentation in `docs/`, this file, and a check that its links work.
- `tests/phone.mjs`, a trip on three phone sizes; `artifact/geo.py`, which draws the built-in map; `brand/`, the logo and icon sources.
- Places, fish, weather, sea and rivers, moon, rules, photos, the 3D toy and the trip log.
- A build for claude.ai artifacts, with the log kept in the viewer's account.
- A catch in three taps: photo, bait, save. The bait is remembered during the trip, and a catch can be corrected.
- The Beliscou logo and icons.
- 25 more ponds, 63 in all, starting with Pesque e Solte do Augusto. Phones for 48 and hours for 43.
- Every river that drains more than 250 km² and the named lagoons and dams: 374 waters, each with its fish, limits, dams and towns. The distance is to the nearest stretch.
- The 1,500 m closed around 143 hydro dams, on the map during the closed season.
- Tap a fish on a water's card to open its baits.
- Pond buttons open the exact Google Maps listing, and the card shows when the phone and hours were last seen.

### Changed
- Published on GitHub Pages, at <https://lfrsambaquy.github.io/Beliscou/>.
- Renamed from Pesca RS to Beliscou, repository included. Saved trips and old backup files still work.
- On a phone the map is small until enlarged, so the nearest places show first.
- All colours come from the logo.
- The closed season rules now follow IBAMA's own texts: reels are allowed outside the Uruguai basin and forbidden inside it.

### Fixed
- "Primeira vez? Comece aqui" did nothing until the data had loaded.
- Miraguaia is on the 2026 national list of threatened species: it may not be caught. Bagre-branco and surubim now cite that list too.
- The limit in estuaries is 10 kg plus one fish, not 15 kg.
- Ponds were placed at their town, up to 15 km from where they are.
- Old facts: Gabardo's phone, new hours in Passo Fundo, Recanto Tamandaré is in Garibaldi, and prices or fish that their source has since removed.
- The Tramandaí basin has its own rule area. Osório and Capão da Canoa did not show its limits.
- Date fields wider than the phone, and river data missing late in the evening.
- "Ver detalhes" on a map pin did nothing before a town was chosen.
- The logo showed only on the opening screen.
