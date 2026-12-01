# MATIG CRM

Starter project scaffold for the MATIG Technologix internal CRM.

## Current scope

- React + TypeScript + Vite foundation
- Empty application shell
- No sample leads, sample categories, demo users, or seeded records
- No database connection or authentication configured yet
- Brand colors and final UI design intentionally left for review

## Requirements

- Node.js 20.19+ or 22.12+
- npm

## Run locally

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```

## Planned architecture

The project will grow incrementally. Supabase, multi-user roles, lead management,
pipeline, outreach tracking, and deployment will be added only when requested
and reviewed.

Do not put secrets in frontend environment variables. Supabase service-role keys
must never be exposed to the browser.
