# Changelog

Newest first, in the style of [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). There are no version numbers: `main` is what is published.

## 2026-12-30

### Added
- Documentation in `docs/`, this file, and a check that its links work.
- `tests/phone.mjs`, a trip on three phone sizes; `artifact/geo.py`, which draws the built-in map; `brand/`, the logo and icon sources.
- Places, fish, weather, sea and rivers, moon, rules, photos, the 3D toy and the trip log.
- A build for claude.ai artifacts, with the log kept in the viewer's account.
- A catch in three taps: photo, bait, save. The bait is remembered during the trip, and a catch can be corrected.
- The Beliscou logo and icons.
- 25 more ponds, 63 in all, starting with Pesque e Solte do Augusto. Phones for 48 and hours for 43.
- Pond buttons open the exact Google Maps listing, and the card shows when the phone and hours were last seen.

### Changed
- Renamed from Pesca RS to Beliscou. Saved trips and old backup files still work.
- On a phone the map is small until enlarged, so the nearest places show first.
- All colours come from the logo.

### Fixed
- Ponds were placed at their town, up to 15 km from where they are.
- Old facts: Gabardo's phone, new hours in Passo Fundo, Recanto Tamandaré is in Garibaldi, and prices or fish that their source has since removed.
- Date fields wider than the phone, and river data missing late in the evening.
- "Ver detalhes" on a map pin did nothing before a town was chosen.
- The logo showed only on the opening screen.
