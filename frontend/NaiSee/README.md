# NaiSee Next.js app

This directory contains the source for NaiSee's web interface and Next.js route handlers. See the [frontend guide](../README.md) for workflows, external integrations, and hosting, and the [project overview](../../README.md) for the product context.

From this directory, run:

```sh
npm ci
npm run dev
```

Open `http://localhost:3000`. Create `.env.local` using the [environment template](.env.example) and add your own values. See the [backend guide](../../backend/README.md) to start the API on port 3001. Use `npm run check` to run linting, TypeScript checks, and a production build.
