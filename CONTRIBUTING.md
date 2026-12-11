# Contributing

## Before you start

* Node.js 20 or later
* `npm install` from the repo root

## Do this

1. Create a branch from `main`:

```bash
git checkout -b cursor/your-change-e606
```

2. Make one focused change (feature, fix, or docs).
3. Run checks:

```bash
npm test
env -u DATABASE_URL npm run build
```

4. Commit with a short imperative message, then open a pull request.

## Rules

* Prefer the existing Next.js App Router patterns (`export const instant = false`, `await connection()` on dynamic pages).
* Do not commit secrets, `.env` files, or real database passwords.
* Keep UI copy free of em-dash spam; match the Umaykan voice already in the app.
* Schema changes go in `migrations/` as a new numbered SQL file, then update `src/lib/schema.ts` if runtime patches are needed.

## Questions

Open a GitHub issue with the path that fails and the first error line.
