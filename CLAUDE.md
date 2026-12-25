@AGENTS.md

# PlayPort

A sports and entertainment arena booking app for Chennai: Explore arenas, book and pay for slots, a Community feed of moments, Messages with players and arenas, and a Wallet of PlayPort Coins. The live site builds from `main` on Vercel.

## Stack

- Next.js 16 (App Router, Turbopack), React 19 with the React Compiler lint rules, TypeScript, Tailwind CSS v4
- Supabase (Postgres + auth + storage), zod for validation, vitest for tests
- lucide-react icons, MapLibre with OpenFreeMap tiles for maps
- Install packages with `npm install --legacy-peer-deps`

## Commands

- `npm run dev` (port 3000), `npm run build`
- `npx tsc --noEmit`, `npx eslint src`, `npx vitest run`
- Run all three checks before saying a change is done.

## Where things live

- `src/app/(customer)/`: signed-in customer pages (Home, Explore, Search, Community, Messages, Profile, Settings, Wallet, venues, updates). The layout sends signed-out visitors to `/login`.
- `src/app/(auth)/`: login, register, forgot password. `src/app/(legal)/`: Terms and Privacy, public.
- `src/app/owner/`, `src/app/admin/`: Owner Studio and Admin Console.
- `src/components/customer/`: screens and cards. `src/components/ui/`: shared pieces (BottomSheet, Chip, GlideTabs, PhotoCropper, Switch).
- `src/lib/`: coupons, booking drafts, recent searches, explore filters, forgiving search, wallet, sample data.
- `src/services/`: server data access. Each falls back to the sample data in `src/lib/*sample-data.ts` when Supabase isn't set up.
- `supabase/migrations/`: numbered SQL files, run by hand in the Supabase SQL editor.

## Design rules

- Brand orange `#FF5500` (hover `#E04800`, tint `#FFF1EA`) with white text on it. Font is Poppins.
- Keep it plain: a neutral page (`#F7F7F8`), white cards with a hairline border, no gradients, glows, tilts, confetti, stickers or emoji. Orange is for the main action, the selected state and ratings; small icons are zinc-500.
- One main (orange) button per card or section. Everything next to it is an outline button or a text link.
- Corner, shadow and weight sizes are set in `@theme` in `globals.css`: 6px tags, 8px controls, 10-12px cards. Only floating things (menus, sheets, toasts) have a shadow. `font-semibold` is 500, `font-bold` 600, `font-extrabold` 700.
- Sentence case everywhere, no all-caps labels.
- Avoid black UI: selected states, toggles and chips are orange with white text, not black.
- The bottom tab bar is mobile-only. Settings, chats, sheets and full-screen tools hide it (`useHideBottomNav`).
- Phones first: check screens at 375px and 320px wide. No sideways overflow, and keep tap targets at least 44px.
- Search opens its own full screen (arenas `/search`, Community `/community/search`, Messages `/messages/search`) with recent and popular searches, a back button that slides in, and typo-forgiving matches.
- Motion lives in `src/app/globals.css` (morph, back-in, search-shift, chip-in, fade-up, toast-in). Use `backwards` fill for anything that wraps a sheet, so no leftover transform breaks `position: fixed`. Respect `prefers-reduced-motion`.
- Buttons say what they do, verb first. Empty and error states explain what happened and offer an action.

## Code rules

- React Compiler lint: no synchronous setState inside effects (set it in a `setTimeout` or `requestAnimationFrame` callback), no reading refs during render, and no assigning browser globals such as `document.cookie` inside components (put it in a `src/lib` helper).
- Escape apostrophes in JSX as `&apos;`.
- Coupons are checked the same way on client and server (`src/lib/coupons.ts`). The server recomputes the total, so the client can't change the price.
- Explore filters are kept in the URL and a session cookie, `pp-explore`. Signing in or out clears it.

## Testing customer pages

Customer pages need a signed-in account. Don't sign in with real credentials. Instead, make a temporary `src/app/qa-check/page.tsx` that renders the component with sample data, check it in the browser, and delete it before committing.

## Git

- Never commit `docs/` (private planning docs) or `.claude/`. Stage with `git add -A -- . ':!docs' ':!.claude'`.
- Commit or push only when asked. Push with `git push origin HEAD:main`.
- Never put keys or passwords in code or chat. They go in `.env.local` locally and in Vercel environment variables. `.env.example` lists the names.
