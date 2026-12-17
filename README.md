# Gate Companion

A mobile-first preparation companion for GATE CSE aspirants. The first milestone focuses on student accounts, the official syllabus, personal progress, study planning, and revision.

## Current milestone

**M1 — Preparation foundation**

Implemented in the repository:
- React + TypeScript + Vite frontend foundation
- Supabase JavaScript client configuration
- Student sign-up, sign-in, password-reset request, session persistence, and sign-out UI
- PostgreSQL schema for profiles, branches, syllabus, topics, progress, plans, tasks, and revisions
- Row Level Security policies for public syllabus reads and student-owned records
- Auth trigger migration to create a student profile after account creation

Still to complete:
- Apply and verify the auth profile trigger migration
- Configure deployment environment variables
- Run a production build and browser smoke tests
- Test email verification, password recovery, and cross-account RLS isolation
- Import reviewed official GATE CSE syllabus content
- Build onboarding, syllabus, planner, progress, and revision workflows

## Tech stack

- React 19 + TypeScript
- Vite 6
- Supabase Auth + PostgreSQL + RLS
- Vercel planned for frontend hosting

## Run locally

Requirements: Node.js 20+ and npm.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Create a production build:

```bash
npm run build
```

## Supabase environment variables

Set these in `.env.local` for local development and in the hosting provider's environment settings for deployment:

```env
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
```

Use the Supabase Project URL and the publishable/anon client key. Never put a service-role or secret key in browser code or any `VITE_` variable.

## Database migrations

Run these files in Supabase SQL Editor in numerical order, if they have not already been applied:

1. `supabase/migrations/001_initial_schema.sql`
2. `supabase/migrations/002_row_level_security.sql`
3. `supabase/migrations/003_auth_profile_trigger.sql`

The first two migrations were applied and verified during setup. The third migration adds automatic student-profile creation and still needs to be applied.

## Product and security principles

- Mobile-first and accessible
- Official syllabus before unverified content
- Student data isolated with database Row Level Security
- Never expose privileged Supabase credentials in the browser
- Build and test one milestone at a time
- Keep the core preparation tools useful without AI


## GATE 2027 syllabus import

The reviewed GATE 2027 CS and common General Aptitude syllabus is seeded by:

- `supabase/migrations/004_gate_2027_cs_syllabus.sql`

Source documents:
- IIT Madras official GATE 2027 CS syllabus: https://gate2027.iitm.ac.in/static/doc/GATE2027_Syllabus/CS_GATE2027_Syllabus.pdf
- IIT Madras official GATE 2027 General Aptitude syllabus: https://gate2027.iitm.ac.in/static/doc/GATE2027_Syllabus/GA_GATE2027_Syllabus.pdf

Run migration 004 in Supabase SQL Editor after migrations 001–003. It is safe to rerun and marks the GATE 2027 CS syllabus as published.

The student dashboard reads the published syllabus and the signed-in student's topic progress. Topic status updates are saved to `topic_progress` under the authenticated user's ID.
