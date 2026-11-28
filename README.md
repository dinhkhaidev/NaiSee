# NaiSee

**English** · [Tiếng Việt](README.vi.md)

**Civic issue reporting and follow-up for urban infrastructure in Đồng Nai, Vietnam.** NaiSee connects residents, municipal officers, and youth volunteers from the first report through field verification, resolution, and feedback.

[Live demo](https://naisee.vercel.app/) · [Features](#features) · [Workflow](#one-issue-many-reports) · [Run locally](#run-locally) · [Hackathon](#hackathon)

[![NaiSee homepage on Vercel, with shortcuts to report, track, and look up issues](docs/assets/naisee-live-home.png)](https://naisee.vercel.app/)

## Why we built it

When a street floods or a streetlight fails, a submission receipt tells residents that their report arrived. They still need to know what is happening at the site and whether the response worked. Officers may receive several reports about the same hazard while deciding which cases need immediate attention. Residents may also hesitate to report if they expect their contact details to be visible to others.

The team reviewed reporting flows and public maps in iHanoi, alongside user feedback, to identify opportunities around case follow-up, privacy, and location-based discovery. Trấn Biên ward provided the setting for the hackathon prototype. [iHanoi incident map](https://congdanso.hanoi.gov.vn/ban-do) · [Hackathon domain notes](frontend/docs/NAISEE_DOMAIN.md)

## One issue, many reports

A **report** is a resident's submission or contribution. An **issue** is the operational record that officers assign, track, and resolve. PostgreSQL links multiple reports to an issue. Proximity helps surface possible matches, and officers can merge cases after reviewing the evidence.

### Example · A flooded street after heavy rain

1. **A resident reports the flooding.** They attach a photo, confirm the location on the map, and review the category and description. A second resident sees the nearby issue and can confirm the same problem or add evidence.
2. **An officer reviews the case.** The intake queue shows what needs action. If the situation is unclear, the officer can request a field check. If another issue already describes the same flooding, the officer can merge the cases.
3. **A volunteer verifies the site when needed.** They claim the task and return a finding, notes, and evidence. The officer uses that finding to assign work to the relevant department and set a deadline.
4. **The officer records the result.** The case records progress and can include an after photo. The resident follows the timeline, rates the result, or requests another review if the flooding persists.

## Features

| Area | What the prototype supports | App routes |
| --- | --- | --- |
| **Resident reporting** | A three-step form for photo, location, and review. Set a map pin manually or start from GPS. With provider configuration, the app suggests a category from the photo and offers a voice-assisted reporting flow. Residents can review and edit suggestions before submitting. | `/report/new`, `/report/voice` |
| **Public map and lookup** | Browse nearby issues on a clustered map, filter by category and status, and look up a case by its code. Public listings and map data apply staff review and status rules. | `/nearby-reports`, `/reports`, `/tra-cuu` |
| **Follow-up and evidence** | Confirm an existing issue with **I encountered this too**, submit additional information or photos, and track cases linked to your account. Residents can give a satisfaction rating or ask staff to reopen a resolved case. | `/my-reports`, `/reports/[id]` |
| **Officer workspace** | Work queues for intake, verification review, assignment, and approaching or overdue deadlines. Officers can adjust priority, request more information, merge duplicates, assign work, publish updates, and review requests to reopen a case. | `/admin`, `/admin/reports`, `/admin/sla` |
| **Field verification** | Volunteers can view and claim verification tasks and submit photos, field notes, and an outcome such as still present, resolved, or unclear. Their findings are attached to the issue for staff review. | `/volunteer/tasks` |
| **Readability** | Residents can change the text size from the public header or their profile. | `/`, `/citizen/profile` |

## Design decisions

- **Show the result.** The public timeline makes approved progress updates visible. Before, verification, and after photos serve different purposes in the case history.
- **Make the next action easy to find.** The officer dashboard surfaces work waiting for intake, review, or assignment and flags deadlines. Rule-based priority suggestions use the category default, report volume, and keywords, with a reason the officer can inspect.
- **Use location to support decisions.** A location on the map helps residents find an existing issue and gives volunteers a field reference. Residents can move the pin before sending.
- **Separate public case information from contact details.** The public listing response exposes case information without dedicated reporter contact fields. Public text and photos still require review, and phone verification remains simulated.

### Prototype boundaries

- **External integrations** depend on configured providers and the browser. Image suggestions use DeepSeek. The voice route can use DeepSeek and fall back to Gemini. Geoapify supports geocoding and map tiles, and the backend uses Cloudinary for image uploads.
- **Demo and partial flows** include simulated phone verification, sample cases, and a browser-local offline queue. Signed-in residents can retry queued items manually. Automatic background sync remains future work.
- **Future scope** includes verified phone onboarding, alternative routes around disruptions, and a full volunteer calendar and community activity workflow.

## Architecture

- [Frontend](frontend/README.md) — Next.js App Router and React for the public map and role-based workspaces. Next.js route handlers provide server-side AI and geocoding integrations.
- [Backend](backend/README.md) — NestJS REST API with TypeORM and PostgreSQL. It handles the shared issue lifecycle, role checks, verification tasks, dashboards, and feedback. Cloudinary provides media storage when configured.
- [Domain notes](frontend/docs/NAISEE_DOMAIN.md) — Hackathon problem scope and product context.

## Run locally

**Prerequisites** · Node.js 24 or later, npm, and a local PostgreSQL database.

Copy `backend/.env.example` to `backend/.env` and configure the database URL and a unique local JWT secret. For frontend integrations, use `frontend/NaiSee/.env.example` to create `frontend/NaiSee/.env.local` and add your own service credentials.

### Start the API

Run from the repository root.

```sh
cd backend
npm ci
npm run seed
npm run start:dev
```

### Start the web app

Open a second terminal at the repository root.

```sh
cd frontend
npm ci --prefix NaiSee
npm run dev
```

| Service | Local URL |
| --- | --- |
| Web app | [localhost:3000](http://localhost:3000) |
| Swagger API docs | [localhost:3001/docs](http://localhost:3001/docs) |

See the [frontend guide](frontend/README.md) and [backend guide](backend/README.md) for configuration and checks.

## Hackathon

Team **Bô Lão Hưởng Lạc** built NaiSee for Hackathon Đồng Nai 360, 24–26 November 2026. The team had three technical members and one non-technical member. It chose Challenge 2, urban infrastructure incident reporting, and worked through the UI/UX design and implementation stages. The name combines *Nai* from Đồng Nai and *See* to reflect a community that observes and responds to problems around it.
