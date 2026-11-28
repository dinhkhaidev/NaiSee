# NaiSee Web

The NaiSee web app brings public issue discovery, resident reporting, municipal case management, and volunteer field verification into one interface. See the [project overview](../README.md) for the problem, domain model, and current scope.

## Start the app

Use Node.js 24 or later and npm. Start the [backend](../backend/README.md) first for API-backed workflows. From `frontend/`:

```sh
npm ci --prefix NaiSee
npm run dev
```

Open `http://localhost:3000`. Configuration belongs in `NaiSee/.env.local`. Use [`NaiSee/.env.example`](NaiSee/.env.example) as a reference and supply your own credentials.

| Variable | Use |
| --- | --- |
| `NEXT_PUBLIC_API_URL` | Backend base URL. Defaults to `http://localhost:3001/api/v1`. |
| `DEEPSEEK_API_KEY` | Server-side image classification and the voice assistant's primary provider. |
| `GEMINI_API_KEY` | Server-side fallback provider for the voice assistant. |
| `GEOAPIFY_API_KEY` | Server-side geocoding and map tiles. |

Only the API base URL is configured as a public browser variable. File uploads use the backend's Cloudinary configuration. The production build downloads fonts from Google Fonts.

## Browse the main workflows

| Entry point | Workflow |
| --- | --- |
| `/reports`, `/nearby-reports` | Public issue listings, detail pages, and the map. |
| `/report/new`, `/report/voice` | Manual and voice-assisted reporting with location selection, nearby issue review, and optional multimedia. |
| `/citizen`, `/my-reports` | Resident workspace and report tracking. |
| `/admin/reports` | Staff issue queue and case workspace. |
| `/volunteer/tasks` | Verification task list and field evidence submission. |

The source is under [`NaiSee/`](NaiSee/). The App Router pages and server handlers are in `src/app`. UI components live in `src/components` and API clients in `src/services` and `src/lib/api`. The map uses Leaflet and Supercluster. The browser-local incident store and prototype Supabase SQL are separate from the NestJS database setup.

## Checks and hosting

Run `npm run check` from `frontend/` to lint, type-check, and build. Configure `frontend/NaiSee` as the app root when hosting from the repository root, and set the backend URL and server-side provider keys in the hosting environment. Configure the backend CORS allowlist for the web origin.
