# Gate Companion

A mobile-first preparation companion for GATE CSE aspirants. The product is designed to help students understand the official syllabus, plan study sessions, track progress, and build a consistent revision habit.

## Current milestone

**M1 — Preparation foundation**

The first milestone will establish:
- Student authentication and onboarding
- Official GATE CSE syllabus structure
- Personal topic progress
- Study tasks and a basic planner
- Revision scheduling and a useful dashboard

## Tech stack

- React + TypeScript
- Vite
- Supabase (planned for authentication and PostgreSQL)
- Vercel (planned for frontend hosting)

## Run locally

Requirements: Node.js 20+ and npm.

```bash
npm install
npm run dev
```

Create a production build:

```bash
npm run build
```

## Environment variables

Copy `.env.example` to `.env.local` when Supabase integration is introduced. Only public client configuration belongs in frontend environment variables. Never expose a Supabase service-role key in browser code.

## Product principles

- Mobile-first and accessible
- Official syllabus before unverified content
- Student data isolated with database Row Level Security
- Build and test one milestone at a time
- Keep the core preparation tools useful without AI

## Status

The repository currently contains the initial frontend foundation. Authentication, database schema, syllabus data, planner, and revision workflows are upcoming implementation tasks.