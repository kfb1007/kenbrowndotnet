---
name: kenbrown.net
description: A one-page identity sheet drawn as a topographic survey quadrangle.
colors:
  sheet: "#dfead3"
  sheet-deep: "#cfe0c0"
  paper: "#f4f7f1"
  ink: "#161a15"
  ink-soft: "#33402f"
  contour: "#9a6b3f"
  route: "#b3261e"
  route-deep: "#8c1b15"
  water: "#1f5f94"
typography:
  display:
    fontFamily: "Archivo, Helvetica Neue, Arial, sans-serif"
    fontSize: "clamp(2.5rem, 7vw, 5.75rem)"
    fontWeight: 850
    lineHeight: 0.92
    letterSpacing: "0.04em"
  headline:
    fontFamily: "Archivo, Helvetica Neue, Arial, sans-serif"
    fontSize: "clamp(1.5rem, 3vw, 2.375rem)"
    fontWeight: 500
    lineHeight: 1.1
    letterSpacing: "-0.015em"
  title:
    fontFamily: "Archivo, Helvetica Neue, Arial, sans-serif"
    fontSize: "clamp(1.0625rem, 1.6vw, 1.3125rem)"
    fontWeight: 600
    letterSpacing: "0.04em"
  body:
    fontFamily: "Archivo, Helvetica Neue, Arial, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: "Archivo, Helvetica Neue, Arial, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 700
    letterSpacing: "0.1em"
  caption:
    fontFamily: "Archivo, Helvetica Neue, Arial, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 600
rounded:
  none: "0px"
  focus: "2px"
spacing:
  gutter: "clamp(0.75rem, 2.5vw, 2rem)"
  tick: "48px"
  grid: "240px"
  neatline-offset: "5px"
  inset-mat: "6px"
components:
  neatline:
    backgroundColor: "{colors.sheet}"
    rounded: "{rounded.none}"
  title-block-name:
    textColor: "{colors.ink}"
    typography: "{typography.display}"
  title-block-role:
    textColor: "{colors.ink}"
    typography: "{typography.title}"
  title-block-tagline:
    textColor: "{colors.ink}"
    typography: "{typography.headline}"
  photo-inset:
    backgroundColor: "{colors.paper}"
    rounded: "{rounded.none}"
    padding: "6px"
  route:
    textColor: "{colors.ink}"
    padding: "0.35rem 0.5rem 0.35rem 0"
    height: "3rem"
  route-primary:
    textColor: "{colors.ink}"
    height: "3rem"
  legend:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "1.75rem 2rem 1.5rem"
  legend-label:
    textColor: "{colors.ink-soft}"
    typography: "{typography.label}"
  credential-chip:
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "0.15rem 0.6rem"
  collar:
    textColor: "{colors.ink-soft}"
    padding: "1rem 2rem 0.9rem"
---

# Design System: kenbrown.net

## Overview

**Creative North Star: "The Survey Sheet"**

The page is one printed quadrangle. Everything on it is read the way a map is read: a title block names the subject, a framed inset shows the summit, a legend decodes the facts, and dashed red routes lead off the sheet. The sheet is a woodland-green tint field held inside a double neatline, with brown contour relief rising toward the photo and a faint red survey grid underneath. Type is black ink set in one family, Archivo, used the way cartographers use a titling face: heavy wide caps for names, plain sentence case for prose.

The system is flat print, not screen chrome. Depth comes from overprinting (grid, then relief, then labels with halos), not from cards or panels floating over a background. Color is functional the way map color is functional: green is ground, brown is elevation, red is survey and routes, blue is water, black is lettering. Nothing is decorative unless it is also legible as map symbology.

It rejects the dark-navy security-consultant page and the centered link-in-bio stack. It is a single sheet, and stays one.

**Key Characteristics:**
- One sheet inside a 1.5px ink neatline with a second 1px rule offset 5px outside it, red edge ticks every 48px.
- Contour relief centred on the photo inset at every width; the summit is Ken.
- Archivo only, from 400 to 850, uppercase with positive tracking for map lettering.
- Square corners everywhere; the only radius is the 2px on the focus outline.
- Survey red carries every route, tick, focus ring and selection.

## Colors

A USGS quadrangle palette: tinted ground, brown relief, red survey marks, black lettering, cool white paper for the collar-style panels.

### Primary
- **Survey Red** (#b3261e): routes (dashed 2px strokes, solid 3.5px for the primary route), edge ticks, the 16%-opacity section grid, the summit triangle, the role-line diamond separator, `:focus-visible` outline and `::selection` background.
- **Deep Survey Red** (#8c1b15): reserved darker red in the token set; not yet applied on the page.

### Secondary
- **Contour Brown** (#9a6b3f): contour linework (1px index lines at 42% opacity, 1.8px index contours at 70%), the "Before" legend symbol, and the scrollbar thumb. Elevation labels inside the relief art use a darker brown (#8a5d35) for legibility.

### Tertiary
- **Water Blue** (#1f5f94): hydrography only. Tokenised for water features; currently unused on the page, the photo's lake carries the blue.

### Neutral
- **Woodland Tint** (#dfead3): the sheet itself, the page background, the text halo colour, and the browser `theme-color`.
- **Deep Woodland** (#cfe0c0): the radial wash under the relief and the image placeholder behind the inset photo.
- **Survey Paper** (#f4f7f1): legend panel, inset mat, route-end circles. Cool white, never cream.
- **Ink** (#161a15): all primary lettering, neatline, inset and legend frames, credential chip borders. Legend row dividers use it at 18% opacity.
- **Soft Ink** (#33402f): collar text, legend labels, route notes, the "Routes from here" label, the elevation figure in the caption.

### Named Rules
**The Map Colour Rule.** Each hue keeps its cartographic meaning: red is survey and routes, brown is elevation, blue is water, green is ground. A red element that is not a route, tick, mark or focus state is wrong.

**The No Cream Rule.** Paper is cool survey white (#f4f7f1). Warm cream or beige panels break the quadrangle.

## Typography

**Display, Body and Label Font:** Archivo (variable 100 to 900, self-hosted woff2, latin and latin-ext subsets), falling back to Helvetica Neue and Arial. One grotesque family, set like map titling at the top of the scale and like map labels at the bottom.

### Hierarchy
- **Display** (850, clamp(2.5rem, 7vw, 5.75rem), line-height 0.92, +0.04em, uppercase): the name in the title block. One per page.
- **Headline** (500, clamp(1.5rem, 3vw, 2.375rem), line-height 1.1, -0.015em, balanced wrap): the tagline, sentence case.
- **Title** (600, clamp(1.0625rem, 1.6vw, 1.3125rem), +0.04em, uppercase): the role line, with a rotated red square as separator.
- **Body** (400, 1.0625rem, line-height 1.55, max 68ch): legend descriptions; `strong` at 700.
- **Route name** (700 at 1.125rem; primary route 800 at 1.375rem; line-height 1.2) with a 0.9375rem Soft Ink note beneath.
- **Label** (700, 0.8125rem, +0.1em, uppercase, Soft Ink): legend terms and the routes heading. The legend title steps up to 800, 1rem, +0.14em.
- **Collar** (500 to 600, 0.8125rem, +0.06em to +0.08em, uppercase, Soft Ink): marginal text outside the neatline.
- **Caption** (600 italic, 0.875rem): the inset caption, with tabular figures for the elevation. Italic is reserved for place names and elevations, as on a map.

### Named Rules
**The Map Lettering Rule.** Uppercase is always tracked open (+0.04em or more); sentence case is never tracked open. Tight tracking appears only on the headline (-0.015em).

**The Halo Rule.** Any lettering that sits over the relief (title block, routes, caption) carries a three-step Woodland Tint text-shadow halo (2px, 4px, 6px), the cartographer's knockout, so contours never cross a letter.

## Layout

The page is a collar header, the sheet, and a collar footer. The sheet sits inside a fluid gutter (clamp(0.75rem, 2.5vw, 2rem)).

- **Below 900px:** one column: title block, inset (16:10 crop), routes, then the legend. Field padding 2rem 1.25rem 2.25rem 1.5rem, gap 1.25rem, so name, photo and routes land on the first phone screen.
- **900px and up:** a 12-column field (column-gap 1.5rem, row-gap 2rem), min-height min(100svh - 7rem, 54rem). Title block spans columns 1 to 7 at the top; the inset spans 8 to 12 across all three rows, vertically centred; routes span 1 to 6 at the bottom. The legend follows below the first viewport, max-width 62rem, with a 13rem term column.
- **Survey grid:** 240px squares of 1px red lines at 16% opacity under everything. Edge ticks every 48px, 10px long, on all four inner edges.
- **Relief:** a 2800px square (2000px below 900px) centred on the inset at 50% / 45%, so the summit follows the photo at every width.

## Elevation & Depth

Flat print with overprinted layers: grid lines, then contour relief, then lettering with halos. There are no cards or raised panels; the legend and inset are framed with ink rules, not lifted.

**Shadow Vocabulary**
- **Inset drop** (`0 10px 28px -12px rgb(22 26 21 / 0.45)`): the photo inset only, as if a print were laid on the sheet. The one box-shadow in the system.
- **Label halo** (`0 0 2px #dfead3, 0 0 4px #dfead3, 0 0 6px #dfead3`): legibility knockout for lettering over relief. Not a glow; it matches the ground colour exactly.

### Named Rules
**The One Print Rule.** Only the photo inset casts a shadow. Everything else is ink on the sheet.

## Shapes

Square corners throughout (0px): sheet, inset frame, legend panel, credential chips. The only radius is 2px on the focus outline. Borders are ink rules at two weights: 1.5px for frames (neatline, inset, legend, legend title rule, chips) and 1px for the outer neatline rule and hairline dividers. Map symbology carries the round forms: route-end circles, the concentric "Now" mark, triangles for summit and AI work, wavy contour lines, a square-in-square for credentials.

## Components

### Neatline (the sheet)
The map frame. A 1.5px ink border with a 1px ink outline offset 5px, `overflow: hidden`, Woodland Tint fill, isolated stacking context. Holds the survey grid and four tick strips (red, 1.5px wide, every 48px, 10px deep).

### Collar
Marginal text outside the neatline: "kenbrown.net / Sheet 1 of 1" above, copyright and "Relief drawn for illustration" below. Uppercase, Soft Ink, 0.8125rem, spaced between the edges.

### Title Block
Name (Display), role line (Title, with a 0.45em rotated red square separator and a screen-reader comma), tagline (Headline). Haloed. Max 38rem on phones; columns 1 to 7 on desktop.

### Photo Inset
A figure with a 6px Survey Paper mat inside a 1.5px ink frame and the single inset drop shadow. Image 560:492 on desktop, 16:10 on phones, `object-fit: cover`. Caption: red summit triangle, italic place name, tabular elevation in Soft Ink. The contour relief is anchored to this figure.

### Routes
Character: the way off the sheet. A list under a "Routes from here" label; each route is a link with a 3.25rem SVG route line (red 2px dash 6/5, round caps, ending in a Paper-filled red circle) beside the name and a note. Minimum height 3rem. The primary route (kenbrownsecurity.com, always first) is solid 3.5px and 800-weight at 1.375rem.
- **Hover and focus:** the name gains a 2px red underline (transition 0.2s on the ease-out curve) and, with motion allowed, the dashes march (0.6s linear, offset -11).
- **Focus:** the global 3px red outline, offset 4px.

### Legend
Character: the decoder for the facts. A Survey Paper panel in a 1.5px ink frame; title in 800 caps over a 1.5px ink rule; rows divided by 1px ink at 18%. Each term pairs a 1.5rem map symbol with a Label. Symbols: concentric red mark (Now), ink triangle (AI security), brown contours (Before), ink square-in-square (Credentials).

### Credential Chip
Square, 1.5px ink border, 0.15rem 0.6rem padding, 800 weight, +0.08em. Abbreviations expand on hover via `abbr[title]` with no underline.

### Contour Relief
Generated art (`scripts/generate-contours.py`, fixed seed 14410, output `public/images/contours.svg`): 34 levels, every fifth an index contour, elevation labels in italic 600 Archivo with a sheet-coloured stroke halo, kept clear of the inset and title block. Revealed on load by a radial mask growing from 0% to 80% over 1.8s; static at 80% when reduced motion is requested.

## Do's and Don'ts

### Do:
- **Do** keep every colour in its map role: Survey Red (#b3261e) for routes, ticks and focus; Contour Brown (#9a6b3f) for relief; Water Blue (#1f5f94) for water only.
- **Do** halo any lettering placed over relief with the three-step Woodland Tint text-shadow.
- **Do** frame with 1.5px ink rules and square corners.
- **Do** set uppercase lettering with open tracking (+0.04em to +0.14em) in Archivo.
- **Do** keep the relief centred on the photo inset when the layout changes.
- **Do** keep motion behind `prefers-reduced-motion: no-preference`, on the shared ease-out curve (cubic-bezier(0.16, 1, 0.3, 1)).

### Don't:
- **Don't** add rounded cards, pills or soft panels; the sheet has no radius beyond the 2px focus outline.
- **Don't** add shadows other than the inset drop.
- **Don't** use warm cream or beige paper; paper is #f4f7f1.
- **Don't** introduce a second typeface or a system display face.
- **Don't** use red for anything that is not a route, tick, mark, selection or focus state.
- **Don't** return to a dark-navy theme or a centered link-in-bio stack.
