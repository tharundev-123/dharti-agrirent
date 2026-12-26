---
name: "DHARTI — AgriTech ERP Design System"
description: "Bilingual (English & Hindi), offline-first agricultural equipment rental ERP design system built on Forest Green, Soft Off-White surfaces, crisp card elevation, and subtle 3D micro-interactions."
---

## Overview

DHARTI is an offline-first agricultural machinery rental management ERP connecting equipment owners, managers, farmers, machine operators, and mechanics across rural India. The interface projects **trustworthy precision**, **field-ready clarity**, and **modern SaaS authority**—replacing paper diaries and manual khata ledgers with calm, high-contrast digital workflows.

The visual language pairs a **Soft Off-White (`#F8FAF7`)** canvas with **Pure White (`#FFFFFF`)** elevated cards, **Forest Green (`#166534`)** primary actions, and **Fresh Green (`#22C55E`)** live status accents. Subtle 3D perspective hover elevation, smooth transitions, and crisp data visualizations bring depth without visual clutter or unnecessary gradients.

### Do's and Don'ts
- **Do** include a persistent bilingual switcher (`English` / `हिन्दी`) and an offline-first sync status indicator (`Online — Synced`, `Offline — Working Locally`, `Pending Sync`, `Sync Conflict`) in the application header.
- **Do** use `tabular-nums` for all Indian Rupee (`₹`) amounts, acreages, engine hours, and dates.
- **Do** use `lucide` icons consistently across navigation, status badges, and action buttons.
- **Don't** use cartoon agricultural illustrations, heavy drop shadows, neon glows, or decorative gradients.
- **Don't** apply GST to farming machine-hire invoices.
- **Don't** hide offline sync errors or show live machine availability as guaranteed when offline.

## Colors

The palette anchors on **Forest Green (`#166534`)** for primary actions and brand authority, supported by **Fresh Green (`#22C55E`)** for active indicators and growth metrics. **Soft Off-White (`#F8FAF7`)** reduces glare outdoors, while **Pure White (`#FFFFFF`)** cards with **Dark Charcoal (`#17251D`)** ink ensure maximum readability in bright sunlight. Semantic status colors are strictly reserved for operational states: **Green** (online/completed), **Orange** (offline), **Blue** (synchronising), **Amber (`#F59E0B`)** (warning/maintenance due), and **Red (`#DC2626`)** (error/breakdown/overdue).

```yaml
colors:
  brand-green: "#166534"
  fresh-green: "#22C55E"
  warning: "#F59E0B"
  on-warning: "#17251D"
  warning-container: "#FEF3C7"
  on-warning-container: "#78350F"
  success: "#16A34A"
  on-success: "#272727"
  success-container: "#DCFCE7"
  on-success-container: "#14532D"
  offline: "#EA580C"
  on-offline: "#212121"
  offline-container: "#FFEDD5"
  on-offline-container: "#7C2D12"
  syncing: "#2563EB"
  on-syncing: "#FFFFFF"
  syncing-container: "#DBEAFE"
  on-syncing-container: "#1E3A8A"
  light:
    primary: "#166534"
    on-primary: "#FFFFFF"
    primary-container: "#DCFCE7"
    on-primary-container: "#14532D"
    secondary: "#22C55E"
    on-secondary: "#05200E"
    secondary-container: "#EBF9EE"
    on-secondary-container: "#166534"
    error: "#DC2626"
    on-error: "#FFFFFF"
    error-container: "#FEE2E2"
    on-error-container: "#7F1D1D"
    background: "#F8FAF7"
    on-background: "#17251D"
    surface: "#F8FAF7"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F1F5EE"
    surface-container: "#E8EFE4"
    surface-container-high: "#DCE5D7"
    on-surface: "#17251D"
    on-surface-variant: "#46584D"
    outline: "#728479"
    outline-variant: "#D4DFD1"
    inverse-surface: "#17251D"
    inverse-on-surface: "#F8FAF7"
  dark:
    primary: "#4ADE80"
    on-primary: "#05200E"
    primary-container: "#14532D"
    on-primary-container: "#DCFCE7"
    secondary: "#22C55E"
    on-secondary: "#05200E"
    secondary-container: "#1B3621"
    on-secondary-container: "#BBF7D0"
    error: "#F87171"
    on-error: "#450A0A"
    error-container: "#7F1D1D"
    on-error-container: "#FEE2E2"
    background: "#0E1410"
    on-background: "#E8EFE4"
    surface: "#0E1410"
    surface-container-lowest: "#151D17"
    surface-container-low: "#1A241D"
    surface-container: "#212D25"
    surface-container-high: "#2A382E"
    on-surface: "#E8EFE4"
    on-surface-variant: "#A6B8AC"
    outline: "#6E8074"
    outline-variant: "#2E3D33"
    inverse-surface: "#E8EFE4"
    inverse-on-surface: "#17251D"
```

## Typography

**Inter** drives all English UI copy, data tables, and financial figures, paired seamlessly with **Noto Sans Devanagari** for complete Hindi (`हिन्दी`) interface parity. **JetBrains Mono** is used for machine IDs, invoice numbers, offline transaction hashes, and engine-hour meter readings.

Icons: Lucide

```yaml
typography:
  display-lg:
    fontFamily: "Inter"
    fontSize: 44px
    fontWeight: 700
    lineHeight: 52px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Inter"
    fontSize: 30px
    fontWeight: 700
    lineHeight: 38px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Inter"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 36px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Inter"
    fontSize: 22px
    fontWeight: 600
    lineHeight: 30px
    letterSpacing: -0.15px
  title-lg:
    fontFamily: "Inter"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: 0px
  title-md:
    fontFamily: "Inter"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 21px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0.1px
  label-sm:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.2px
  mono-md:
    fontFamily: "JetBrains Mono"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
```

## Layout & Spacing

Desktop ERP views use a fixed `256px` left sidebar with a fluid main workspace (`max-w-7xl` content grid, `24px` gutters) that collapses cleanly into a slide-over drawer on tablet (`<1024px`) and mobile (`<768px`). Operator and Farmer mobile-first screens use a single-column `390px` layout with large touch targets (`min-h-[48px]`) and a sticky bottom action bar. All spacing follows a strict `4px`/`8px` rhythm.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 48px
  page-margin: 24px
```

## Elevation & Depth

Cards sit on **Pure White (`#FFFFFF`)** over the **Soft Off-White (`#F8FAF7`)** ground, separated by crisp `1px` `#D4DFD1` outlines and soft, low-opacity ambient shadows (`0 2px 8px -2px rgba(23, 37, 29, 0.06)`). Interactive cards and KPI tiles feature a subtle 3D perspective lift on hover (`translateY(-2px)` + `perspective(800px) rotateX(1deg)` with a soft green-tinted shadow) to give tactile responsiveness without visual noise.

## Shapes

Generous, friendly radii soften the dense ERP data while keeping tables and inputs crisp.

```yaml
rounded:
  sm: 6px
  DEFAULT: 10px
  md: 12px
  lg: 16px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Motion is crisp, tactile, and purposeful. Interactive controls respond in `150ms` (`cubic-bezier(0.2, 0, 0, 1)`), 3D card hover lifts settle in `220ms`, and language switches or view transitions fade cleanly without layout shift. All animations respect `prefers-reduced-motion`.

```yaml
motion:
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  card-lift:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-enter:
    duration: 280ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
```

## Voice & Content Strategy

- **Tone of voice:** Direct, practical, and respectful—written for rural machinery fleet owners, field operators, and farmers. Avoid Silicon Valley buzzwords.
- **Bilingual parity:** Every label, table header, status badge, button, and toast notification supports instant switching between English (`en`) and Hindi (`hi` — Devanagari).
- **Formatting:** Indian currency (`₹1,24,500`), Indian numbering (`1,200`), Indian dates (`26 Dec 2026`), and clear agricultural units (`acres`, `hrs`, `L`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Table** → `@components/table.html` — `table-standard`, `table-interactive`, `table-selectable`
