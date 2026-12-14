# Branding

Umaykan visual identity: colors, type, and the wordmark. Source of truth in code is [`src/app/globals.css`](../src/app/globals.css) and [`src/app/layout.tsx`](../src/app/layout.tsx).

## Fonts

| Role | Family | How it is loaded | CSS / Tailwind |
| --- | --- | --- | --- |
| Body / UI | **Nunito** | `next/font/google` → `--font-nunito` | `--font-sans`, default body |
| Headings / wordmark | **Fredoka** | `next/font/google` → `--font-display` | `--font-heading`, `font-heading` |

Use **Fredoka** for the product name “Umaykan” (nav, splash, marketing logo treatment) and for H1–H2 / `font-heading`. Use **Nunito** for body copy, forms, and tables.

The SVG wordmark ([`docs/assets/umaykan-mark.svg`](assets/umaykan-mark.svg), [`public/umaykan-mark.svg`](../public/umaykan-mark.svg)) sets `font-family` to Fredoka. In-app splash uses the same mark asset; when the browser cannot apply Fredoka inside an `<img>` SVG, prefer the HTML wordmark with `font-heading` (see splash components).

## Colors

Brand tokens are defined as `--umay-*` and exposed to Tailwind as `--color-umay-*` (e.g. `bg-umay-mist`, `text-umay-lagoon-deep`).

| Token | Hex | Typical use |
| --- | --- | --- |
| Lagoon | `#0b6e6b` | Primary, CTAs, focus ring |
| Lagoon deep | `#064e4c` | Strong headings, deep accents |
| Palm | `#2f6b3a` | Secondary green |
| Palm soft | `#5c8f5a` | Soft green (charts) |
| Sand | `#e8d5a8` | Secondary surfaces |
| Sand warm | `#c4a574` | Borders, warm sand |
| Bamboo | `#8b6914` | Chart accent |
| Ink | `#1a2b24` | Text / foreground |
| Mist | `#f3f0e6` | Page background |
| Foam | `#ffffff` | Cards / white |
| Danger | `#b33a3a` | Errors / destructive |
| Success | `#1f7a4c` | Success |

### Semantic mapping (shadcn)

| Semantic | Maps to |
| --- | --- |
| `--background` | Mist |
| `--foreground` | Ink |
| `--primary` | Lagoon |
| `--secondary` | Sand |
| `--card` | Foam |
| `--destructive` | Danger |
| `--ring` | Lagoon |
| Border / input | Sand warm mixed with white |

Wordmark art background in the SVG uses a soft sand field `#F3EDE3` (close to mist) with the lagoon disc `#0B6E6B` and ink text `#1A2B24`.

## Assets

| File | Role |
| --- | --- |
| `docs/assets/umaykan-mark.svg` | README / docs wordmark |
| `public/umaykan-mark.svg` | App splash and static serving |

Keep both SVGs in sync when changing the mark.
