---
title: "Beliscou: decisions"
aliases: [Beliscou decisions]
tags: [project/beliscou, type/decision]
created: 2026-12-30
updated: 2026-12-30
---

# Decisions

Up: [Beliscou](beliscou.md)

Newest at the bottom of each group. To reverse one, add a line saying what changed and when; do not delete it.

## Product

**Ponds and open water count the same.** Asked for at the start. No tab or filter puts one first. *Tudo* shows the five nearest waters and a button for the rest, because around some towns there are thirty and they buried the ponds.

**A river is a line, not a pin.** It is as far as its nearest stretch. One pin per river would put the Uruguai 300 km away from people who live beside it.

**The card says how each fish is known.** A record there, a guide, or only the basin: three headings, never one list.

**Releasing fish matters.** Fish are not taken home, so there is a filter for ponds that allow release. It needs a source: many ponds charge for every fish caught.

**Best hours, but no fishing score.** Rivals give a score from 0 to 100 made from the moon, the tide and a method they do not explain. "Melhores horas" names hours and says why, in this order: when that fish is active, then low light, little wind and rain, and a moving tide at sea. Heavy rain, gusts from 50 km/h and thunder are marked to avoid. Low wind and rain are for the angler, not the fish: wind made no difference in the trout study below. A river is steady within 15% in three days, as in a [Wisconsin study](https://dnr.wisconsin.gov/sites/default/files/topic/Fishing/Pubs_2014GuidetotheFuture.pdf) of guided trips. There, high flow meant fewer smallmouth bass in two of three rivers, rising water was worse than steady water in one, and muskellunge showed no clear difference. So a river up 30% in three days has no best hour, mostly because the bank is dangerous. Jundiá is the exception, because anglers fish it in muddy water: that is custom, not a study. The 30%, wind and rain limits are our choice.

**The moon table is shown, not used.** A [2023 study](https://link.springer.com/article/10.1007/s42452-023-05379-8) compared seven solunar tables with 361 trout trips and found no link with the catch, for the day ratings or for the peak hours. It is one angler in Utah, and Fishing Points was not among the seven. [Another](https://pmc.ncbi.nlm.nih.gov/articles/PMC4037224/), of 341,959 muskellunge, found about 5% more on the peak days near the full and new moon. Anglers know the table from other apps, so it is there to compare, closed and with that warning. Your own trips decide what works.

**The log must admit it does not know.** With few trips, luck looks like a pattern. The log compares with shuffled trips and says when something may be chance. See [How it learns](beliscou-architecture.md#how-it-learns).

**Stars belong to the trip, not to the place.** The log asks for them when a trip ends, and the place shows the average, as `ratings()` in `learn.js` works it out. So a place can get better or worse over the years, and the backup and the account sync carry the stars with the trip. They are yours only: public ratings need accounts, a server and someone to remove abuse, and they give away places. A point that is not on the list joins it once it has stars.

**No social feed.** It is for one person, and shared catches give away places.

**The 3D fish is a toy.** It says so on screen. The photo is what helps to tell a fish.

**Baits in 3D are illustrations.** Real ones vary in colour and size, and the card says so. They are there so a beginner can recognise a lure in a shop, and see how it moves in the water.

**Minimum sizes only with a source, and the larger one when two disagree.** The sea sizes are from the text of IN MMA 53/2005. The river sizes are second-hand, and each card says so. A larger limit can only make someone release a fish that could be kept.

**"Que peixe é?" suggests, it does not decide.** It shows photos and the near misses too, and never hides a protected fish. A photo recogniser would need a paid service and a signal, and a wrong answer on a protected fish is a crime for the angler.

**Knots are our own 3D, not copied videos.** The videos on Instagram belong to who made them, need a login and a signal, and disappear. Each knot has a button that opens a search there and on YouTube. A single video can be linked once somebody has watched it and it is right.

**Say what hurts before the fish is held.** Each fish says it in one line, on its card and in the log when it is picked. Stings, teeth and the first aid follow the Ministry of Health's guide and the handbook of the Ministry of Fisheries; what has no source says it is general guidance. The app never says a bagre is harmless: the guide says most have toxin, and which ones do not was not found.

**Photos stay on the phone.** They are heavy, private and show places. The backup carries them.

**The size from a photo is a range.** It needs a card beside the fish: a small fish near the lens looks like a big one. Two marks on one long side of the card, two on the fish. Correcting the perspective from the four corners of the card was tried in a simulation and refused: on a fish of 80 cm it could miss by 80%. With the phone tilted up to 20 degrees, the chosen way stayed within about 10%. The result is taken down by 4%, because the fish is higher than a card on the ground. No real fish was measured yet. Near a legal minimum the app asks for a tape.

**No recognition of the fish in the photo.** Finding the fish or its species by itself would need a paid service or a heavy model.

**The ruler is set with a bank card.** A browser does not know the real size of its screen. The short side is used because the long one does not fit across a phone.

## Technical

**No Google Maps key.** Google asks for billing details. OpenStreetMap draws the map, and buttons open Google Maps for reviews and directions, which needs no key.

**Separate from the Kindle dashboard.** Its own repository, with nothing shared.

**No framework.** One person, a few screens. There is nothing to update to keep it working.

**The WeatherAPI key is optional and never in the page.** Anything in a page can be read. The build uses the key and publishes only forecasts; without it the phone asks Open-Meteo, which needs none.

**A second build for claude.ai.** Artifacts may not call other sites, so that build carries its data with it. The cost: forecasts run out after about a week.

## Names

**Beliscou.** It is what is said when the float moves. *Hookin'* was refused: slang for prostitution, English on a Portuguese app, and close to Hooking, Hooksy and HookUp Fishing. *Fisgou* was taken. A search found no app called Beliscou, only a tackle shop in Mato Grosso and a video channel with a similar name. The trademark was not checked: do that before any public launch.

**`pesca-rs` stays inside.** The repository was renamed to Beliscou on 30 December 2026. The first name remains in the prefix of saved data and in the id of backup files, because changing those would lose trips.
