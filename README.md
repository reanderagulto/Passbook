# Passbook household budget

A shared household budget tracker. Households set up their own income and expense categories and subcategories.
Next.js 16, Supabase (Postgres and Auth), Prisma 7, Tailwind CSS 4.

## Run locally

Needs Node 22+ and Docker.

```bash
npm install                 # also generates the Prisma client
npx supabase start          # local Postgres + Auth; .env.example matches its default keys
cp .env.example .env
npx prisma migrate deploy
npm run dev                 # http://localhost:3000
```

## Tests

```bash
npm test                    # unit tests: year math
npm run e2e                 # browser tests for every feature (needs the local Supabase stack)
```

## Go live

1. Create a Supabase project. Set `DATABASE_URL` (transaction pooler, port 6543), `DIRECT_URL` (session pooler, port 5432, used only for migrations), `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
2. `npx prisma migrate deploy` against it.
3. In Supabase Auth, set the site URL and choose whether email confirmation is required.
4. Deploy the Next.js app with the same three variables.

## Where things are

- `prisma/schema.prisma`: households, members, accounts, categories, items, budgets, transactions
- `src/lib/auth.ts`: the household access check every page and action uses
- `src/lib/summary.ts`: the year math (forecast, net, running balance)
- `src/app/(app)/categories/page.tsx`: add, edit and delete categories and subcategories; `sortable.tsx` drags them into order
- `src/app/(app)/categories/import-form.tsx`, `categories/export/route.ts`, `src/lib/category-sheet.ts`: download and upload categories as spreadsheets
- `src/app/(app)/quick-add.tsx`: header Quick add menu and income/expense modal
- `src/app/(app)/budget/export/route.ts`, `src/app/(app)/spending/export/route.ts`: .xlsx downloads (`src/lib/xlsx.ts`)
- `src/app/actions.ts`: all server actions, with input validation
- `src/app/globals.css`: Planner design tokens for light and dark mode
