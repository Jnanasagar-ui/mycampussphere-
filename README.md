# CampusSphere — VS Code Project Guide

University Student Commons web application for managing **Clubs, Events, Calendar & Notices, Achievements, Gallery, Faculty Coordinators, Feedback, Contact Inquiries, and Admin Content Curation**.

## Opening in VS Code

1. Download the project archive from AI Studio (**Download / Export**), extract it, and open the folder in **VS Code** (`File -> Open Folder...`).
2. Accept the prompt to install the recommended extensions in `.vscode/extensions.json`.
3. Install npm packages in the VS Code integrated terminal:
   ```bash
   npm install
   ```
4. Copy `.env.example` to `.env` and fill in your PostgreSQL / Cloud SQL credentials:
   ```bash
   cp .env.example .env
   ```
   > **Note on Firebase Authentication**: `firebase-applet-config.json` configures client Google Sign-In. When running locally on `http://localhost:3000`, ensure `localhost` is listed under Authorized Domains in your Firebase Console Authentication settings, and provide Google Application Default Credentials (`GOOGLE_APPLICATION_CREDENTIALS`) for `firebase-admin` token verification if verifying tokens outside Cloud Run.

5. Push the PostgreSQL schema using Drizzle:
   ```bash
   npm run db:push
   ```
6. Start the full-stack dev server:
   - Press **`F5`** in VS Code (uses `.vscode/launch.json`), **or**
   - Run `npm run dev` and open `http://localhost:3000`.

## Available Scripts & Tasks

- `npm run dev` — Starts Express + Vite middleware on port `3000`
- `npm run lint` — Runs TypeScript check (`tsc --noEmit`)
- `npm run build` — Builds production frontend into `dist/`
- `npm start` — Runs production Node server (`NODE_ENV=production node server.ts`)
- `npm run db:push` — Pushes `src/db/schema.ts` to PostgreSQL via Drizzle Kit
