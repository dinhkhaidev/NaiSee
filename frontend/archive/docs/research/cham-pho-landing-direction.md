# CHẠM PHỐ — Creative Direction & Architecture
## ORDIN × 14ISLANDS × INTERACTIVE SMART CITY MAP

> **Project:** Smart City Incident Reporting Platform  
> **Location:** Phường Trấn Biên, Đồng Nai, Vietnam  
> **Domain:** Civic Technology / Smart City / Digital Government  
> **Tagline:** *A Living Interface for a Better City — Một chạm kết nối cộng đồng. Một thay đổi cho khu phố.*

---

## 1. Reference Reverse-Engineering & Synthesis

### A. What is Borrowed from ORDIN (https://vault.hyperiux.com/template-demo/ordin)
- **Technical Runtime Aesthetics:** The website opens with an operational system initialization sequence ("City OS Initializing..."), establishing that Chạm Phố is an active real-time infrastructure, not a static government portal.
- **Precision Data Panels & HUD Framing:** Monospace telemetry, coordinate indicators (`10.9574° N, 106.8427° E`), system status badges with pulsing live indicators, and numbered architectural layers (`01`, `02`, `03`).
- **Telemetry Grid & Section Dividers:** Subtle 1px grid lines (`rgba(255, 255, 255, 0.08)` on dark, `rgba(7, 27, 51, 0.08)` on light), technical micro-labels, and progress tracking.
- **Pipeline Reinterpretation:** Ordin’s "Agent Runtime" is transformed into the **Civic Intelligence Pipeline** (See → Understand [Gemini Vision] → Connect [50m PostGIS] → Verify [Community] → Act [Officer SLA] → Resolve [Before/After]).

### B. What is Borrowed from 14ISLANDS (https://www.14islands.com/)
- **Expressive Oversized Typography:** Hero display font with dramatic scale contrasts, tight tracking, and confident editorial headlines that feel human, bold, and modern.
- **Asymmetric Spatial Rhythm:** Break the rigid SaaS grid into dynamic compositions—wide visual canvases, generous whitespace, large typographic anchors paired with fluid interactive widgets.
- **Smooth Organic Motion:** Utilizing 14islands' signature ease curves (`cubic-bezier(0.19, 1, 0.22, 1)` and `cubic-bezier(0.66, 0, 0.34, 1)`), staggered reveals, and responsive cursor/touch feedback.
- **Human-Centric Warmth:** Subverting sterile minimalism by grounding the tech in real community stories, photo evidence, and neighborhood identity.

### C. What Remains Unique to CHẠM PHỐ
- **Vietnamese Civic Context:** Designed specifically for Phường Trấn Biên, Đồng Nai. Terminology and microcopy speak directly to Vietnamese citizens and local ward officers ("Tổ dân phố", "Mặt đường", "Đèn chiếu sáng", "Ngập úng", "Rác thải tồn đọng").
- **Signature Interactive Live Map:** The map is the living heart of the interface—not a decorative widget or a static mockup. Citizens can explore real incidents, filter by status and category, search addresses, trigger locate-me, and inspect individual case sheets.
- **Interactive 50-Meter Duplicate Convergence (WOW Moment):** A live interactive demonstration showing two overlapping citizen reports within 50m converging into a single verified case with a combined `+1` confirmation count.
- **Interactive Before/After Proof Slider:** Real visual accountability where citizens drag to inspect the transformation of urban spaces post-resolution.
- **Civic Trust & Open Data Transparency:** Clean, honest presentation of 64 demonstration incident metrics without inflated claims.

---

## 2. Design Tokens & Color System

The color palette adheres strictly to the approved Chạm Phố identity, synthesized with Ordin’s deep technical contrast:

```css
:root {
  /* Core Brand Tokens */
  --color-ink: #071B33;         /* Deep Navy Black - Primary dark sections, high-contrast text */
  --color-navy: #164E9A;        /* Civic Navy - Secondary dark surfaces, brand accents */
  --color-primary: #246BFC;     /* Radiant Civic Blue - Interactive actions, active states, map focus */
  --color-primary-hover: #1A56D6;
  --color-background: #F4F7FA;  /* Daylight Slate - Page light background */
  --color-surface: #FFFFFF;     /* Pure Card & Panel White */
  --color-muted: #E8EEF5;       /* Subtle Border & Divider Gray */

  /* Semantic Incident Tokens */
  --color-danger: #DC454B;      /* "Mới" / "Quá hạn" - Red marker & alert badge */
  --color-warning: #E7A32B;     /* "Đang xử lý" - Amber marker & in-progress badge */
  --color-success: #1C9B68;     /* "Đã xử lý" - Green marker & resolved verification */

  /* Dark Mode & Immersive Overlays (Ordin-inspired) */
  --color-dark-bg: #050D1A;
  --color-dark-surface: #0B192E;
  --color-dark-border: rgba(255, 255, 255, 0.1);
  --color-dark-text-muted: rgba(255, 255, 255, 0.6);
}
```

---

## 3. Typography Hierarchy

- **Display Headline:** Inter / Plus Jakarta Sans / system neo-grotesque with negative letter-spacing (`-0.03em`), bold weights (700/800), and fluid clamp scaling (`clamp(2.5rem, 6vw, 4.5rem)`).
- **Body & Editorial:** Clean sans-serif with high legibility (`line-height: 1.6`, neutral contrast for effortless reading in Vietnamese).
- **Technical & Telemetry Microcopy:** Monospace (`font-mono` / JetBrains Mono / IBM Plex Mono fallback) for incident IDs, GPS coordinates, timestamps, and pipeline step codes (`SYS_INIT`, `LOC_10.9574`, `SLA_3.2D`).

---

## 4. Motion Principles & Liquid Glass Strategy

### Motion
- **Boot Sequence:** 1.2s non-blocking, skippable terminal telemetry initialization.
- **Section Reveals:** Staggered upward mask reveals (`y: 24 -> 0`, `opacity: 0 -> 1`) using `cubic-bezier(0.19, 1, 0.22, 1)`.
- **Map Pulses:** Live pulse rings on critical/new incident markers.
- **Interactive Sliders & Convergence:** Real pointer/touch drag handling with zero lag.
- **Accessibility:** Strict compliance with `prefers-reduced-motion: reduce`.

### Liquid Glass Application (`@samasante/liquid-glass`)
- Floating navigation header over the page (`backdrop-blur-md bg-white/70 dark:bg-[#071B33]/80 border-white/20`).
- Floating Map Toolbar & Filter chips with subtle specular highlights.
- Selected Incident Detail floating sheet on desktop and bottom-sheet on mobile.
- High-contrast fallbacks for Safari/Firefox.

---

## 5. Landing Page Section Architecture

```text
[SECTION 00]  City Initialization (Boot Sequence — skippable)
[SECTION 01]  Floating Glass Navigation (Brand, Anchors, Quick Action)
[SECTION 02]  Hero Editorial ("Chạm một điểm. Đổi thay cả khu phố." + Map CTA)
[SECTION 03]  Interactive Live Incident Map (React Leaflet, Phường Trấn Biên, Filters, Marker Clusters, Detail Drawer)
[SECTION 04]  City Pulse Data Strip (64 total, 47 resolved, 17 in-progress, 3.2 days SLA)
[SECTION 05]  The Civic Intelligence Pipeline (AI Vision + 50m PostGIS Convergence interactive demo)
[SECTION 06]  From Signal to Action (5-stage resident-to-officer editorial photo story)
[SECTION 07]  Proof of Change (Interactive Before/After comparison slider)
[SECTION 08]  Public Transparency & Ward Performance (Category distribution, SLAs, ward stats)
[SECTION 09]  Instant QR Participation (Scan & report without installing apps)
[SECTION 10]  Final Call to Action ("Phố tốt hơn khi tất cả cùng chung tay")
[SECTION 11]  Footer (Civic metadata, navigation links, open data declaration)
```

---

## 6. Map Specification & Coordinates

- **Target City:** Phường Trấn Biên, TP. Biên Hòa, Đồng Nai, Vietnam.
- **Center Coordinates:** Latitude `10.9574° N`, Longitude `106.8427° E`.
- **Default Zoom:** 14 (showing the urban fabric of Trấn Biên, commercial corridors, and residential zones).
- **Demonstration Dataset:** 64 categorized incidents (21 Rác thải, 18 Đèn đường, 15 Ngập nước, 10 Mặt đường).
- **Status Markers:**
  - Red (`#DC454B`): Mới (New), Quá hạn (Overdue)
  - Amber (`#E7A32B`): Đang xử lý (In Progress)
  - Green (`#1C9B68`): Đã hoàn thành (Resolved)
- **Features:** Category filters, status filters, keyword search, "Định vị vị trí của tôi" (Locate Me), full-screen toggle, responsive detail panel.
