# BahayLink — Visual + UX Brief

Single-owner tool for Philippine home resorts (private pool / villa staycation). Guest surfaces feel like the bahay; owner surfaces stay calm and tactile.

**Direction:** Warm tropical greens + deep lagoon teal + sunlit sand (not purple SaaS, not cream/terracotta, not broadsheet). Rationale: matches bamboo, lagoon water, late-afternoon light; reads “home resort,” not hotel chain or startup.

---

### 1. Brand personality
Welcoming · Grounded · Sunlit · Unfussy · Trusted

### 2. Color tokens
```css
--bahay-lagoon:        #0B6E6B; /* deep water / primary */
--bahay-lagoon-deep:   #064E4C; /* nav, emphasis */
--bahay-palm:          #2F6B3A; /* tropical green */
--bahay-palm-soft:     #5C8F5A; /* secondary accents */
--bahay-sand:          #E8D5A8; /* sunlit sand / soft fill */
--bahay-sand-warm:     #C4A574; /* borders, sticky edges */
--bahay-bamboo:        #8B6914; /* rare accent / paid stamp */
--bahay-ink:           #1A2B24; /* body text */
--bahay-mist:          #F3F0E6; /* page wash (green-tinted, not cream cliché) */
--bahay-foam:          #FFFFFF; /* cards / stickies */
--bahay-danger:        #B33A3A; /* overdue only */
--bahay-success:       #1F7A4C; /* paid / confirmed */
```

### 3. Font pairing (Google Fonts)
- **Display:** Fraunces — soft optical sizes; warm, slightly playful, not hotel-corporate.
- **UI / body:** Figtree — friendly, highly readable on dashboards and mobile; far from Inter/Roboto.

### 4. Landing first viewport
One full-bleed composition: lagoon pool + bamboo shade as edge-to-edge atmosphere (photo or painted wash), not an inset card.

| Element | Content |
|---|---|
| Brand | **Silong Private Pool** (hero-level wordmark) |
| Headline | Your tropa’s private staycation |
| Support | Whole-house booking. Private pool. No hotel lobby energy. |
| CTA | **Check dates** · secondary: Message us on Viber |

No badges, stats, or overlays on the hero. Below fold only: amenities, house rules teaser, booking form.

### 5. Kanban columns + card fields
**Columns:** Inquiry → Tentative → Deposit in → Fully paid → Checked in → Done  
(Sidebar or filter: Cancelled / No-show — not a main column.)

**Sticky card fields:** Guest name · Stay dates (short) · Pax · Balance due (₱) · Channel (FB / walk-in / link) · Soft due cue if unpaid  
Feel: slight rotate, paper shadow, drag with lift; color tint by column, not rainbow pills.

### 6. Confirmation page hierarchy (`/b/[token]`)
1. Resort name (brand first)  
2. Status line: **Paid · Confirmed** (or Deposit received / Balance due)  
3. Guest name  
4. Check-in → check-out + nights  
5. Guests (adults / kids)  
6. Money block: Total · Paid · Balance (₱)  
7. Booking reference + share hint  
8. Owner contact / Viber · light house-rules link  

Quiet receipt energy: mist background, one bamboo rule, no dashboard chrome.

### 7. Motion (intentional)
1. **Hero light drift** — slow 8–12s shift of warm highlight across the pool scene (desktop); reduced on mobile.  
2. **Sticky lift** — card rises, soft shadow blooms, slight tilt while dragging on the board.  
3. **Paid stamp settle** — confirmation status fades/scales in once, like a stamp landing; no loop.

### 8. Demo seed — Silong Private Pool
**Place:** Sta. Rosa, Laguna · sleeps 12 · private lagoon-style pool · bamboo lanai  

**Landing blurb:** “Buong bahay for your tropa—private pool, grill-ready yard, quiet cul-de-sac. Book the dates, send the deposit, we’re good.”  

**Owner dashboard seed:** Today — 1 arrival (Reyes, 10 pax, balance ₱3,000); 1 departure (Santos, settled). Pending balances: 2. Recent: three stickies in Deposit in / Fully paid.  

**Confirmation sample:** “Hi Ate Mara — you’re confirmed at Silong, Fri–Sun, 10 guests. Total ₱18,000 · Paid ₱15,000 · Balance ₱3,000 on check-in. Salamat!”
