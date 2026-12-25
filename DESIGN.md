---
name: FinTrack
description: A Metical budget app in brand green, DM Sans and white surfaces, where the amount is the loudest thing on screen.
colors:
  deep-green: "#006B47"
  forest: "#004F34"
  night-green: "#003324"
  focus-green: "#008A5C"
  chart-green: "#009D69"
  signal-green: "#00B679"
  mint: "#6DE2AF"
  pale-mint: "#D0F7E5"
  mist: "#EDFBF4"
  bucket-blue: "#2563EB"
  bucket-amber: "#D97706"
  alert-red: "#DC2626"
  ink: "#111827"
  ink-label: "#374151"
  ink-soft: "#4B5563"
  ink-faint: "#6B7280"
  rule: "#D1D5DB"
  track: "#F3F4F6"
  field: "#F9FAFB"
  canvas: "#F5F5F5"
  surface: "#FFFFFF"
typography:
  display:
    fontFamily: "DM Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "4rem"
    fontWeight: 700
    lineHeight: 1.03
    letterSpacing: "-0.032em"
  headline:
    fontFamily: "DM Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "2.75rem"
    fontWeight: 700
    lineHeight: 1.08
    letterSpacing: "-0.03em"
  verdict:
    fontFamily: "DM Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 700
    lineHeight: 1.375
    letterSpacing: "-0.025em"
  title:
    fontFamily: "DM Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 700
  lead:
    fontFamily: "DM Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: 1.625
  body:
    fontFamily: "DM Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.625
  label:
    fontFamily: "DM Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 600
  mono-amount:
    fontFamily: "DM Mono, ui-monospace, monospace"
    fontSize: "12.5px"
    fontWeight: 600
rounded:
  md: "6px"
  lg: "8px"
  xl: "12px"
  2xl: "16px"
  full: "9999px"
spacing:
  "2": "8px"
  "3": "12px"
  "4": "16px"
  "5": "20px"
  "6": "24px"
  "8": "32px"
  "16": "64px"
  "20": "80px"
  "32": "128px"
components:
  button-primary:
    backgroundColor: "{colors.deep-green}"
    textColor: "{colors.surface}"
    rounded: "{rounded.lg}"
    padding: "0 24px"
    height: "48px"
  button-primary-hover:
    backgroundColor: "{colors.forest}"
  button-primary-active:
    backgroundColor: "{colors.night-green}"
  button-app:
    backgroundColor: "{colors.signal-green}"
    textColor: "{colors.surface}"
    rounded: "{rounded.lg}"
    padding: "10px 16px"
  button-app-hover:
    backgroundColor: "{colors.chart-green}"
  button-app-active:
    backgroundColor: "{colors.focus-green}"
  button-tinted:
    backgroundColor: "{colors.mist}"
    textColor: "{colors.deep-green}"
    typography: "{typography.label}"
    rounded: "{rounded.lg}"
    padding: "0 14px"
    height: "40px"
  button-tinted-hover:
    backgroundColor: "{colors.pale-mint}"
  card:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.xl}"
    padding: "20px"
  input:
    backgroundColor: "{colors.field}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.lg}"
    padding: "8px 12px"
    height: "42px"
  income-field:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "0 16px"
    height: "56px"
  split-needs:
    backgroundColor: "{colors.deep-green}"
    textColor: "{colors.surface}"
  split-wants:
    backgroundColor: "{colors.mint}"
    textColor: "{colors.night-green}"
  split-savings:
    backgroundColor: "{colors.pale-mint}"
    textColor: "{colors.night-green}"
---

# Design System: FinTrack

## Overview

**Creative North Star: "The Divided Income"**

FinTrack looks like a tidy household account: white surfaces, thin borders, one green, and amounts set larger and heavier than the words around them. The interface gives the answer in a sentence first, then the figures behind it. "Outubro está dentro do plano" comes before the bar that proves it.

The system has two registers built from the same parts. The app is compact: 13 to 16px text in white cards on a pale grey canvas, beside a fixed sidebar on desktop or above a bottom bar on phones. The landing page is open: white ground, 16 to 17px text, large headlines, and the 50/30/20 split drawn as full-bleed fields of green. It reuses the app's own verdict and category panels, so visitors see the product and not a picture of it.

**Key Characteristics:**
- One green family carries the brand; blue, amber and red carry data meaning in the app.
- DM Sans at bold weight with tight tracking for headings and amounts.
- White cards with a hairline border and a barely visible shadow.
- Proportion as the main visual device: split fields, stacked bars, progress tracks.
- Plain ruled rows for plans, months and actions.

## Colors

A single green family on white and cool grey, with three working data colours. Names in parentheses are the Tailwind steps used in code.

### Primary
- **Deep Green** (#006B47, brand 800): filled actions on the landing page and planner, text links, slider accents, positive changes, the Necessidades field. White on it reads at 6.6:1.
- **Forest** (#004F34, brand 900) and **Night Green** (#003324, brand 950): hover and pressed fills for Deep Green; text on Mint and Pale Mint.
- **Focus Green** (#008A5C, brand 700): the keyboard focus outline.
- **Signal Green** (#00B679, brand 500): the app's incumbent accent. It fills `.btn-primary`, the app logo tile, the quick-action button, progress bars and the Economia bucket, and colours active navigation. White on it reads at only 2.6:1.
- **Chart Green** (#009D69, brand 600): hover fill for `.btn-primary`, and spending columns in the month trend.

### Secondary
- **Mint** (#6DE2AF, brand 300): the Desejos field and the matching footer field.
- **Pale Mint** (#D0F7E5, brand 100): the Economia field and the matching footer field.
- **Mist** (#EDFBF4, brand 50): the tinted landing section, the current or selected row, the positive verdict icon.

### Tertiary
- **Bucket Blue** (#2563EB): Necessidades in app bars, legends and category marks.
- **Bucket Amber** (#D97706): Desejos in the app, and spending close to its limit.
- **Alert Red** (#DC2626): over plan, spending increases and errors.

### Neutral
- **Ink** (#111827): headings and amounts. Global body and app chrome use the near-identical #1A1A1A.
- **Label Ink** (#374151): form labels, navigation text and the neutral category bars.
- **Soft Ink** (#4B5563): supporting copy.
- **Faint Ink** (#6B7280): minor captions on white.
- **Rule** (#D1D5DB): landing plan dividers. App rows use the lighter #F3F4F6.
- **Track** (#F3F4F6), **Field** (#F9FAFB), **Canvas** (#F5F5F5), **Surface** (#FFFFFF): bar tracks, input fills, app background, cards and landing ground.

### Named Rules
**The Deep Green Action Rule.** New filled actions and green text use Deep Green (#006B47). Signal Green stays a colour for marks and bars; existing `.btn-primary` buttons still use it with white text and are a known contrast weakness.

**The Two Bucket Palettes Rule.** App data uses blue, amber and green for Necessidades, Desejos and Economia. The landing split uses Deep Green, Mint and Pale Mint. Choose by surface and keep a single chart within one palette.

## Typography

**Display and Body Font:** DM Sans, with the system sans stack as fallback
**Mono Font:** DM Mono, with the system monospace stack as fallback

One friendly geometric sans does nearly everything; weight, size and tight tracking make the hierarchy. DM Mono remains on amounts and percentages in older app screens, while the dashboard panels, planner and landing page set amounts in DM Sans with tabular figures.

### Hierarchy
- **Display** (700, 2.5rem on phones, 3.5rem from 640px, 4rem from 1280px, line-height 1.03, tracking -0.032em): the landing headline only.
- **Headline** (700, 2rem to 2.75rem, line-height 1.08, tracking -0.03em): landing section headings.
- **Split amount** (700, up to 5.5rem on desktop and 2.25rem on phones, tracking -0.04em): sized by its container so long amounts always fit.
- **Verdict** (700, 20px): the sentence that answers the screen's question.
- **Title** (700, 16px): card and dialog headings. App page headings are 17px.
- **Lead** (400, 17px, line-height 1.625, 48 to 60ch): landing introductions; other landing copy is 16px.
- **Body** (400, 14px, line-height 1.625, up to 70ch): app explanations. Supporting app text is 12.5 to 13.5px.
- **Label** (600, 13px, sentence case): planner form labels.

### Named Rules
**The Tabular Amount Rule.** Amounts that are compared, stacked or updated live use tabular figures, bold or semibold, with the MT label after the number.

## Layout

**App.** From 1024px a 232px white sidebar is fixed at the left. Below that, a 54px sticky top bar and a 62px bottom navigation replace it. Standard page content is centred at 1100px, with 20px side padding on phones, 24px from 640px and 32px from 1024px. Cards sit 16px apart with 20 to 24px of padding. The planner pairs a 340px form with a flexible results column from 1024px.

**Landing.** Content follows an 80rem (1280px) measure through a computed gutter of at least 20px, so full-bleed fields line up with centred text. Sections have 80px vertical padding on phones and 112 to 128px from 640px. Two-column sections use unequal ratios (7/5, 5/7, 4/8) with 64px gaps and stack below 1024px.

**Split fields.** The hero and footer share a 50/30/20 grid. The hero fields sit side by side from 1024px and stack below it inside a 480px block, each with a 92px minimum height.

Breakpoints in use are 640px, 768px, 1024px and 1280px. Landing controls are at least 44px high; several compact app controls are 36 to 42px.

## Elevation & Depth

Surfaces are nearly flat. In the app, white cards separate from the grey canvas by a hairline border (7% black) and a faint shadow. The landing page separates sections with colour fields and space; its shadows come only from the reused app panels and the split handles.

### Shadow Vocabulary
- **Card** (`0 1px 2px 0 rgb(0 0 0 / 0.05)`): dashboard and planner cards. The shared `.card` class uses the close equivalent `0 1px 3px rgba(0,0,0,0.04)`.
- **Handle** (`0 1px 4px rgba(0,51,36,0.28)`): the white grips on the split dividers.
- **Floating** (`0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)`): toasts. The quick-action button uses this shape tinted with 30% Signal Green; the sign-in card uses it at 6% black.

### Named Rules
**The Resting Surface Rule.** Content cards keep the border and faint shadow. Stronger shadows belong to things that float above the page or can be dragged.

## Shapes

Corners are gently rounded and step up with size: 8px for buttons, fields and navigation items, 12px for cards, 16px for dialogs and the sign-in card. Full rounding is for badges, progress tracks, status circles and the quick-action button. Split fields are square and run edge to edge.

Borders are 1px: 7% black on cards, 10 to 12% black on app fields, #6B7280 on the landing income field. Icons are 24-unit outline SVGs with rounded ends, mostly 1.75 to 2.5 stroke, coloured by their text.

## Components

### Buttons
Compact, solid and plainly worded.
- **Shape:** 8px corners, semibold label.
- **Primary (landing):** Deep Green with white 16px text, at least 48px high (56px in the hero). Hover is Forest, pressed is Night Green, focus is a 2px Focus Green outline offset by 2px.
- **On Deep Green:** white fill with Forest text, Pale Mint on hover, white focus outline.
- **App (`.btn-primary`):** Signal Green with white 13 to 14px text and 10px by 16px padding. Hover is Chart Green with a soft green shadow, pressed is Focus Green, focus is a 3px translucent green ring, disabled is 50% opacity. The planner overrides its fill to Deep Green.
- **Secondary (`.btn-secondary`):** transparent with #737373 text and a 12% black border; hover darkens the text and border.
- **Tinted (in-panel suggestions):** Mist fill with 13px semibold Deep Green text, at least 40px high; hover is Pale Mint.
- **Text action:** Deep Green, semibold, underlined on hover.

### Badges
Small full-round labels (12px semibold, 4px by 10px padding) with a 10% tint of their colour: blue, amber, green, emerald, red or brand.

### Cards / Containers
White, 12px corners, hairline border, faint shadow, 20px padding (24px from 640px). Lists inside a card use full-width hairline rows; the current row gets a Mist background.

### Inputs / Fields
- **App field:** #F9FAFB fill, 10% black border, 8px corners, 14px text, at least 42px high in the planner. Focus turns the fill white, the border green and adds a soft green ring.
- **Income field (landing):** white, #6B7280 border, 56px high, 28px bold tabular amount with MT at the right. Focus turns the border Deep Green with a 25% ring.
- **Slider:** native range with a Deep Green accent, label at the left and live reading at the right.
- **Error:** 12.5px red text directly below the field.

### Navigation
- **Sidebar item:** 14px label with an 18px outline icon, 9px by 12px padding, 8px corners. The active item is semibold Signal Green on a 9% green tint.
- **Bottom bar:** icon above label, with Signal Green for the active tab.
- **Landing header:** 72px high, logo at the left and plain text links at the right, underlined on hover.

### Income Split (signature)
Three fields sized by percentage. Name and percentage sit at the top, the amount at the bottom; on phones the amount moves to the right. White grips on the two dividers drag or respond to arrow, Page, Home and End keys. The fields settle from thirds to 50/30/20 once on load over 1000ms, and skip that when reduced motion is requested.

### Month Verdict (signature)
A status circle, one bold sentence, one line of detail and the amount available per day. Below it, a 12px stacked bar shows Necessidades, Desejos and Poupado against income, with a labelled legend. Tone is green, amber, red or grey, always paired with an icon and words.

### Category Breakdown (signature)
Ranked rows with name and amount above a 6px dark grey bar, then share and change from the previous month below. Increases are red and decreases are Deep Green, each stated as "a mais" or "a menos".

### Ruled Tables and Plans
Months and plans are rows divided by 1px rules, with right-aligned tabular amounts and the deciding column in bold. Landing plans show description, features and price in one row, stacked on phones.

## Do's and Don'ts

### Do:
- **Do** use Deep Green (#006B47) for new filled actions, links and slider accents.
- **Do** lead a results panel with a sentence that answers the question, then show the figures.
- **Do** set compared amounts in DM Sans with tabular figures and the MT label.
- **Do** pair every status colour with words or an icon.
- **Do** reuse the app's real panels on the landing page and label their figures as an example.
- **Do** use Night Green or Forest for text on Mint and Pale Mint.
- **Do** respect the reduced-motion preference in every transition of layout or position.

### Don't:
- **Don't** put white text on Signal Green (#00B679) in new work; it reaches only 2.6:1.
- **Don't** mix the app bucket colours with the landing split greens inside one chart.
- **Don't** give resting content cards more than the faint card shadow.
- **Don't** use green, amber or red as the only sign of a good or bad month.
