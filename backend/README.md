# NaiSee API

The NaiSee API supports a shared workflow for reporting and resolving urban infrastructure issues. It persists resident submissions, gives municipal officers a single record to manage and update, and captures field evidence from youth volunteers. See the [project overview](../README.md) for the product and hackathon context.

## Domain and API

TypeORM maps separate `Issue` and `Report` entities to PostgreSQL. An issue can contain an initial report, additional reports, and supporting evidence. Staff can merge duplicate issues and publish progress on the shared record. Related entities store media, progress updates, verification tasks, and feedback.

| API area | Responsibility |
| --- | --- |
| `/issues` | Create and look up issues, find nearby cases and map points, and add support or evidence. |
| `/staff/issues` | Triage, prioritize, assign, merge, and resolve issues. Staff can review public visibility and request field verification. |
| `/volunteer/verifications` | List, claim, and submit field verification tasks. |
| Authentication and roles | JWT bearer authentication and role guards for citizen, volunteer, staff, and admin access. |
| Supporting modules | Ward boundaries, issue categories and departments, public and staff dashboards, feedback, Cloudinary uploads, and AI image categorization. |

## Run locally

Install Node.js 24 or later, npm, and PostgreSQL. From `backend/`, copy [`.env.example`](.env.example) to `.env`, then set `DbConnectionString` to an empty local development database and choose a unique `JWT_SECRET`. The seed command reads `.env` in this directory and synchronizes the local schema before loading data.

```sh
npm ci
npm run seed
npm run start:dev
```

- API base URL — `http://localhost:3001/api/v1`
- Health check — `http://localhost:3001/api/v1/health`
- Swagger UI — `http://localhost:3001/docs`
- OpenAPI JSON — `http://localhost:3001/docs/openapi.json`

The seed loads the bundled Đồng Nai ward boundaries, reference data, and sample city issues. To reload ward data independently, run `npm run import:wards` on your development database. Use `npm run seed:reset` only on a disposable database because it truncates seeded tables.

## Environment

| Variable | Use |
| --- | --- |
| `DbConnectionString` or `DATABASE_URL` | PostgreSQL connection string. `DbConnectionString` takes precedence. |
| `JWT_SECRET`, `JWT_EXPIRES_IN` | Token signing secret and lifetime. |
| `PORT`, `API_PREFIX`, `CORS_ORIGIN`, `SWAGGER_ENABLED` | Server port, global API prefix, allowed browser origins, and Swagger availability. |
| `DB_SYNCHRONIZE`, `DB_SSL` | Schema synchronization and PostgreSQL SSL settings. |
| `CLOUDINARY_URL` or `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Credentials for media uploads. |
| `DEEPSEEK_API_KEY`, `DEEPSEEK_VISION_MODEL` | Backend image classification integration. |

Keep service credentials in local or injected environment variables.

## Development and deployment

```sh
npm run lint
npm test
npm run test:e2e
npm run build
```

Business modules live under [`src/features/`](src/features/). Shared guards and validation live in [`src/common/`](src/common/). The database configuration, import tooling, and seed assets live under [`src/core/`](src/core/).

The [Dockerfile](Dockerfile) packages the API using Node.js 24. The runtime expects database configuration and an existing schema. The TypeORM CLI is wired for migrations, but the backend currently ships no migration files. Supply a schema deployment plan before hosting the API against persistent data.

Phone verification and role switching are demo flows. Use demo accounts and sample data in an isolated environment. Verified onboarding and disabling demo sign-in are prerequisites for a deployment that serves real users.
