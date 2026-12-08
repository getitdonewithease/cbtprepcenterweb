# Fasiti logo guidelines

Approved direction: **Threshold** (chosen 2026-11-25). Master files: [final/](final/).

## 1. The logo

**Idea:** you, at the doorway to varsity. An arch for the way in, and a dot for the candidate stepping through.
The dot echoes the dots of the i's in "Fasiti".

| Version | Light file | Dark file | Use it for |
|---|---|---|---|
| Horizontal (primary) | `fasiti-horizontal.svg` | `fasiti-horizontal-dark.svg` | Site header, documents, most places |
| Stacked | `fasiti-stacked.svg` | `fasiti-stacked-dark.svg` | Square or narrow spaces, posters, splash screens |
| Symbol | `fasiti-symbol.svg` | `fasiti-symbol-dark.svg` | Avatars, app icon, favicon, loading states |
| Symbol, small cut | `fasiti-symbol-small.svg` | `fasiti-symbol-small-dark.svg` | Anything 32 px or smaller (bolder strokes, bigger dot) |
| Wordmark | `fasiti-wordmark.svg` | `fasiti-wordmark-dark.svg` | Only where the symbol already appears nearby |
| One colour | Export from a master, in black, white or navy `#0F1729` | | Single-colour print, stamps, photocopies |
| Reversed symbol | `fasiti-symbol-reversed-white.svg` | | White on dark or orange: slightly thinner so it doesn't look heavier |

**The logo stands free.** Place it straight on the page, transparent, never inside a tile, badge or circle. The
only exception is where a platform forces a shape: the iOS and Android launcher icons and the PWA maskable icon.
Those use the orange symbol on a navy tile (`public/apple-touch-icon.png`, `icon-192.png`, `icon-512.png`, `maskable-512.png`).
Social media profile pictures are the same case (every platform needs a filled square and crops it to a circle):
`final/fasiti-avatar-1080.png` (source `final/fasiti-avatar.svg`), Fasiti orange `#E9590C` on white, with the symbol
at 58% of the width and centred so a circle crop leaves even space around it. White was chosen over navy (2026-12-08)
because it stands out most in dark feeds; in white feeds the circle's edge disappears and only the mark shows.

## 2. Clear space

Keep a clear zone the size of **one dot** (the dot's diameter) on every side. The zone scales with the logo.

## 3. Minimum size

| Version | Screen | Print |
|---|---|---|
| Horizontal | 100 px wide | 25 mm wide |
| Stacked | 64 px wide | 16 mm wide |
| Symbol | 16 px (use the small cut below 32 px) | 6 mm |

## 4. Colour

| Name | Theme | HEX | RGB | CMYK (approx.) | Token |
|---|---|---|---|---|---|
| Fasiti orange | light | #E9590C | 233 89 12 | 0 62 95 9 | `--brand-orange` light |
| Fasiti orange | dark | #F97415 | 249 116 21 | 0 53 92 2 | `--brand-orange` dark |
| Navy (name) | light | #0F1729 | 15 23 41 | 63 44 0 84 | `--foreground` light |
| Ink (name) | dark | #F1F5F9 | 241 245 249 | 3 2 0 2 | `--foreground` dark |

CMYK is a straight conversion. Ask the printer to match a Pantone to #E9590C before the first print run.

**Approved pairs** (contrast, WCAG non-text needs 3:1):
- Full colour on the light page (#F5F6FA) or white: orange 3.3–3.6:1, navy 16.6:1.
- Dark-theme colours on the dark page (#090E1A): orange 6.9:1, ink 17.6:1.
- Orange symbol on navy: 6.4:1 (app icon).
- Navy one-colour on light, white one-colour on navy or on photos with a calm, dark area.
- Never orange on orange, never the full-colour logo on a busy photo.

## 5. Typography

- Wordmark: Plus Jakarta Sans Bold (700), converted to outlines, with tightened spacing (F–a pulled in). Never retype it.
- The site and app use Plus Jakarta Sans for text. Licence: SIL Open Font License (free for logos and commercial use).

## 6. Don'ts

Don't stretch, squash or rotate it. Don't recolour it outside the table above. Don't add shadows, outlines,
gradients or glows. Don't move the dot or resize the parts of a lockup. Don't put the logo inside a box or tile
(except the platform icons above). Don't type "Fasiti" in a font to stand in for the wordmark.

## 7. Notes and open items

- **Trademark:** not cleared. Run a search (Nigerian Trademarks Registry, WIPO Global Brand Database) and a reverse
  image search before launch.
- **Upside down** the symbol reads as a smiley face. That's harmless, but never show it rotated.
- **Similar marks** checked in the skill's library: Amplication, Arch Linux and Rome use arches; Threshold differs
  (a monoline arch with a free dot, no split, no peak, no columns).
- **Not yet done:** the app still uses the old stand-in mark (`BrandMark.tsx`) and the old favicon.
