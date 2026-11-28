# Chạm Phố Project Relocation Documentation

## 1. Migration Overview
- **Source Location:** `D:\Project\ChamPho\ai-website-cloner-template`
- **Destination Location:** `D:\Project\ChamPho\cham-pho`
- **Reference / Tooling Directory Retained:** `D:\Project\ChamPho\ai-website-cloner-template` (kept 100% intact)
- **Date:** 24/11/2026

## 2. Directory Structure
```text
D:\Project\ChamPho\
├── ai-website-cloner-template/   (Original cloner reference and tooling)
├── cham-pho/                     (Independent Standalone Chạm Phố Application)
│   ├── src/
│   │   ├── app/                  (Next.js App Router routes: /, /report/new, /transparency, /officer)
│   │   ├── components/           (Landing, Map, UI, Motion, Feedback)
│   │   ├── lib/                  (Dataset 64 incidents, ward metrics, utils)
│   │   └── hooks/
│   ├── public/
│   ├── docs/
│   ├── package.json              (Name: cham-pho, scripts, dependencies)
│   ├── package-lock.json
│   ├── tsconfig.json
│   └── next.config.ts            (Turbopack configured with local root)
├── impeccable/                   (Impeccable craft and critique toolset)
├── liquid-glass/                 (Liquid Glass library reference)
└── ponytail/                     (Ponytail lean engineering toolset)
```

## 3. Retained Files and Verification
- **Application Core:** `src/`, `public/`, `docs/`, `package.json`, `package-lock.json`, `tsconfig.json`, `next.config.ts`, `components.json`, `eslint.config.mjs`, `postcss.config.mjs`.
- **Exclusions:** `.git` history of template was NOT copied into `cham-pho`. Cache directories (`node_modules`, `.next`) were cleanly recreated via native `npm install`.
- **Installed Extensions:**
  - `agentation` (`v3.1.2`) installed as devDependency for visual annotations & feedback widget.
  - `gsap` (`v3.12.7`) & `@types/gsap` installed for advanced timeline coordination.
  - `leaflet` (`v1.9.4`) & `@types/leaflet` for real interactive OpenStreetMap cartography.
- **Verification:**
  - `npm run typecheck` passed with 0 errors.
  - `npm run build` compiled 7 static routes with 0 errors.
