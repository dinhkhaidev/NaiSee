# NaiSee — Full Route Audit (`route-audit.md`)

**Date:** 2026-11-25  
**Design Source of Truth:** Homepage `/` (`home.module.css` tokens & surface system) + Citizen Portal `/citizen`

---

## 1. Public & Civic Portal Routes

| Route | Status | Design System | Notes |
| :--- | :--- | :--- | :--- |
| `/` | ✅ Approved | `home.module.css` | Hero Center Focus Carousel (`1372×672`), Recent Reports horizontal scroll, Map 10km preview, WardSummary Donut Charts, CivicFooter |
| `/reports` | ✅ Good | `home.module.css` | `1240px` container, search & filters |
| `/reports/[id]` | ✅ Good | `home.module.css` | Public detail, Before/After slider, rating |
| `/nearby-reports` | ✅ Good | `home.module.css` | Neighborhood pills, 10km toggle, `IncidentMap` |
| `/report/new` | ✅ Good | `report.module.css` | 3-step wizard (`1040px`), GPS / map pin |
| `/report/success/[code]` | ✅ Good | `home.module.css` | Submission confirmation |
| `/tra-cuu` | ✅ Good | `home.module.css` | Lookup + recent lookup history (`1140px`) |
| `/huong-dan` | ✅ Good | `home.module.css` | Citizen reporting guide |
| `/transparency` | ✅ Good | `home.module.css` | SLA & open metrics |
| `/auth` | ✅ Good | `home.module.css` | Auth gateway |

---

## 2. Citizen Portal Routes (`/citizen/*` & `/my-reports/*`)

| Route | Current State | Action Needed (Milestone 3) |
| :--- | :--- | :--- |
| `/citizen` | ✅ Restructured (`home.module.css`) | Preserve quality, verify Light/Dark & links |
| `/citizen/notifications` | ⚠️ Uses old `from-[#F6FCFE]` gradient & custom header | Rebuild with `home.module.css` (`1240px`), unread/read filters, mark-read, mark-all-read, deep links |
| `/citizen/profile` | ⚠️ Uses old `from-[#F6FCFE]` gradient & custom header | Rebuild with `home.module.css` (`1240px`), profile info, auth status, quick links |
| `/citizen/settings` | ⚠️ Needs alignment & full accessibility controls | Align with `home.module.css`, include `A-/A/A+`, Light/Dark, High Contrast, Reduced Motion |
| `/citizen/reports` | ⚠️ Check & align with `/my-reports` | Ensure consistent card/filter styling & links |
| `/citizen/access` | ⚠️ Uses old gradient & custom header | Align card/surface styling with `home.module.css` |
| `/my-reports` | ✅ Good (`1240px`, `home.module.css`) | Verify links from `/citizen` |
| `/my-reports/[id]` | ✅ Good (`home.module.css`) | Timeline, Before/After, rating, reopen |

---

## 3. Volunteer Workspace Routes (`/volunteer/*`)

| Route | Current State | Action Needed (Milestone 4) |
| :--- | :--- | :--- |
| `/volunteer` | ⚠️ Masthead aligned, body still mixed styles | Organize desktop layout (Overview, Current Assignment, Available Tasks, Recent Activity) using NaiSee tokens |
| `/volunteer/tasks` | ⚠️ Needs consistent task list & filters | List/Map view, status tabs (Available, Assigned, In progress, Pending review, Completed) |
| `/volunteer/tasks/[id]` | ⚠️ Check desktop layout & links | Clean detail panel, GPS check-in, directions, verification link |
| `/volunteer/tasks/[id]/verify` | ⚠️ Check mobile sticky actions & form | Photo capture/upload, GPS check-in, notes, submit (no self-resolve) |
| `/volunteer/history` | ⚠️ Needs full rebuild | Summary metrics + searchable/filterable assignment history table/cards |
| `/volunteer/profile` | ⚠️ Uses old gradient/header | Align with Citizen Profile & `home.module.css` |
| `/volunteer/settings` | ⚠️ Needs accessibility & theme parity | Include `A-/A/A+`, Light/Dark, High Contrast, Reduced Motion |
| `/volunteer/login` | ⚠️ Uses old gradient | Align card surface with NaiSee tokens |

---

## 4. Admin Civic CRM Routes (`/admin/*`)

| Route | Current State | Action Needed (Milestone 5) |
| :--- | :--- | :--- |
| `/admin` | ⚠️ Masthead aligned, check density & layout | Compact command center: short KPI row, priority queue, map overview, recent activity |
| `/admin/reports` | ⚠️ Check table density & horizontal scroll | Clean compact table, multi-filter, search, pagination |
| `/admin/reports/[id]` | ⚠️ Check action grouping | Clear overview, evidence, verification, assignment, SLA, resolution actions |
| `/admin/reports/[id]/resolve` | ✅ Functional | Verify Light/Dark & confirmation |
| `/admin/assignments` | ✅ Keys verified (`item.key`, `unassigned-${task.id}`) | Ensure clean status tabs & zero duplicate key warnings |
| `/admin/sla` | ⚠️ Check consistency | Single SLA config source, overdue & approaching deadline views |
| `/admin/volunteers` | ⚠️ Uses old `#03045E` gradient in parts | Align with `home.module.css` / `admin.module.css` tokens |
| `/admin/citizens` | ⚠️ Check PII protection & styling | Clean table/cards, Light/Dark |
| `/admin/map` | ✅ Functional | Verify Light/Dark & responsive drawer |
| `/admin/analytics` | ✅ Functional | Verify Light/Dark & chart contrast |
| `/admin/audit` | ✅ Functional | Verify Light/Dark |
| `/admin/settings` | ✅ Functional | Align form controls with NaiSee tokens |
| `/admin/login` | ⚠️ Uses old gradient | Align card surface with NaiSee tokens |

---

## 5. Accessibility & Global Controls (Milestone 2)

- **Header Font Control:** Convert 3-button `[A- | A | A+]` in `CivicHeader` into a **single cycling button** (`A → A+ → A- → A`) displaying the active state with tooltip and `aria-label`.
- **Global Font Scaling:** Apply `data-text-size="small" | "normal" | "large"` on `<html>` (`14px` / `16px` / `18px`) so body, nav, headings, forms, cards, tables, and notifications scale together without breaking layouts.
