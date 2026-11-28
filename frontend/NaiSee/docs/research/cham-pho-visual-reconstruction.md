# CHẠM PHỐ — Visual Reconstruction & Deep Design Critique
## ORDIN × 14ISLANDS × CIVIC TECHNOLOGY
> **Status:** Complete Visual Reconstruction (Replacing 2/10 Rejected Prototype)  
> **Target:** Phường Trấn Biên, Đồng Nai, Vietnam

---

## 1. Critique: Why the Previous Prototype Failed (2/10 Quality Score)

1. **Repetitive Card Grid Fatigue (The Generic SaaS Anti-Pattern):**
   - The rejected design relied on identical white rounded rectangular cards with `shadow-md` across almost every section:
     - 4 identical cards in City Statistics.
     - 6 identical cards in a 3-column grid for the Intelligence Pipeline.
     - Alternating photo cards in the Story section.
   - This made the site look like a generic component library template (e.g. basic Tailwind/shadcn starter) rather than an award-winning creative technology product.
2. **Lack of Ordin's Technical Precision & System Depth:**
   - Failed to implement Ordin's signature **sticky 6-layer rail navigation** where the layer index stays pinned on desktop while operational stages transition.
   - Missing the **Execution Report / Terminal Incident Trace** (`CITY INCIDENT TRACE CASE: TB-2611-065`) with real-time timestamps and log steps.
   - Missing the **Continuous Urban Signal Marquee** (RÁC THẢI • ĐÈN ĐƯỜNG • NGẬP NƯỚC • MẶT ĐƯỜNG...).
   - Missing the **Numbered Technical Governance List** with thin drawing separator rules.
   - Missing the **Numbered FAQ Accordion**.
3. **Lack of 14islands' Expressive Scale & Editorial Asymmetry:**
   - Headline typography was safe and timid rather than oversized, kinetic, and commanding.
   - Lack of dramatic scale contrast between gigantic display letters (`clamp(3.5rem, 8vw, 7rem)`) and ultra-precise monospace coordinates.
   - Sections were rigidly boxed rather than utilizing wide-bleed editorial canvases.

---

## 2. The New Architectural Blueprint & Component Types

To eradicate generic cards, we establish 6 distinct component archetypes:

### Component Type A: Feature Canvas
- Full-bleed asymmetric composition.
- Hosts the interactive 50m PostGIS geodetic buffer convergence demo and Gemini Vision multimodal scanner.
- Rich dark navy (`#071B33`) background with hairline 1px coordinate grid lines.

### Component Type B: Incident Signal Panel
- Tactile, operational incident object.
- Displays incident code (`CP-2026-0814`), status indicator (Red/Amber/Green), severity badge, confirmation counter, and action trigger.
- Embedded inside the interactive Leaflet map canvas as a floating glass inspector.

### Component Type C: Editorial Numbered Block
- Used for the Civic Workflow (01 Report → 02 Understand → 03 Detect → 04 Verify → 05 Resolve → 06 Evaluate).
- **NO rounded white cards.** Enormous monospaced numbers (`01`, `02`...) anchored with clean typographic hierarchy and hairline horizontal dividing rules.

### Component Type D: Technical Data Panel & Incident Trace
- Thin hairline separators (`border-white/10` or `border-[#071B33]/10`).
- Tabular figures with vertical tick lines, monospaced metadata, timestamp tracking, and completion checkmarks.

### Component Type E: Image Story Panel
- Editorial before/after comparison canvas with custom drag physics, clear spatial ratio, and authentic urban evidence documentation.

### Component Type F: Floating Glass Control
- Selective `@samasante/liquid-glass` integration for the top floating navigation pill, map search/filter chips, and selected marker detail sheets.

---

## 3. Motion & Scroll Engineering Architecture

1. **Page Scroll Progress Bar:** Hairline 2px progress bar at the very top of the viewport.
2. **City Operating System Boot Sequence:** Sequential terminal initialization with rolling digits and skippable ESC key.
3. **Hero Masked Reveal:** Headline text wrapped in `overflow-hidden` blocks with staggered vertical slide-up.
4. **Tokenized Content Reveal:** Decomposing citizen reports into structured telemetry tokens (Location, Category, Severity, Supporters, Status).
5. **Urban Signal Marquee:** Seamless infinite horizontal text loop.
6. **Six-Layer Sticky Scroll System:** Pinned rail displaying layers `01 MAP`, `02 AI VISION`, `03 POSTGIS`, `04 COMMUNITY`, `05 OPERATIONS`, `06 TRANSPARENCY`.
7. **Incident Execution Trace:** Terminal-style chronological event log for Case TB-2611-065.
8. **Numbered FAQ Accordion:** Expanding panels with smooth height transitions and rotating glyphs.
9. **Full Reduced-Motion Fallback:** Strict adherence to `@media (prefers-reduced-motion: reduce)`.
