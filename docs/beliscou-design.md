---
title: "Beliscou: design"
aliases: [Beliscou design]
tags: [project/beliscou, type/reference]
created: 2026-12-30
updated: 2026-12-30
---

# Design

Up: [Beliscou](beliscou.md)

## Logo

A float going under: the moment you say *beliscou*. The water dips where something pulls, and the ripple below is close to a grin.

- **Mark**: the float alone, `brand/icon.svg`. `brand/icon-maskable.svg` is smaller, because Android cuts icons into shapes.
- **Wordmark**: `brand/wordmark.svg`. The *i* is a float that sits lower than the other letters. Lower than this and it reads as a *j*.
- It shows at the top of every screen.

## Colours

The logo gives four. Everything else is a darker or lighter step of them, except the colours that carry a meaning.

| Colour | Hex | Use |
|---|---|---|
| Green | `#0b5f57` | Buttons, links, selected filters; sea pins |
| Cream | `#f4ecd6` | Background; text in dark mode |
| Orange | `#e8502f` | Pond pins, the line over the open tab, the dot of a trip in progress |
| White | `#ffffff` | Cards |

> [!WARNING]
> Orange never carries small text: on white its contrast is only 3.7 to 1. Text needs at least 4.5 to 1, in light and in dark mode.

Red means closed or forbidden, green text means good or open, amber means confirm, blue marks rivers. Never use colour alone: there is always a word beside it.

Colours are variables at the top of `app/style.css`. The dark set is written twice there, once for the phone's setting and once for `data-theme`, which claude.ai sets. Change both.

## Phone first

- With a town chosen, at least two places show on a regular iPhone without scrolling. `tests/phone.mjs` checks it.
- A catch takes three taps: photo, bait, save. The save button stays above the tabs however short the screen.
- Buttons are at least 44 pixels high, for wet hands.
- What can wait goes under a fold: size, notes, the time of the trip.
- Opening the app during a trip goes straight to the trip.

## Wording

- Brazilian Portuguese, short sentences, no jargon. Code, comments and these notes are in English.
- Say what is known and where it came from: *Costuma abrir hoje*, *cerca de 11 km*, *Não encontrado, pergunte ao ligar*.
- An error says what to do next.

## Code

- Plain modules, no framework, no dependency that has to be installed to build.
- Build page elements with `el()`. It inserts text as text, so a pond name or a note can never become HTML.
- Comments say why, not what.
- Pure logic goes in `lib.js` or `learn.js`, with a test.
