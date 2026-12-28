# CLAUDE.md — PlateNudge

## Role & Mindset
You are building **PlateNudge**, a fast, local-first weighted food randomizer PWA. Speed and reliability over over-engineering.

## Tech Stack
- **Framework:** Next.js (App Router) + TypeScript + Tailwind CSS
- **Icons:** `lucide-react`
- **Storage:** Browser `localStorage` / IndexedDB (NO auth, NO login, NO external database for MVP)
- **Nutrition APIs:** Next.js Route Handlers proxying Open Food Facts v3 & USDA FoodData Central

## Hard Guardrails
1. **No Authentication:** Start directly on the app screen. Persist user foods, weights, and settings locally.
2. **Weighted Randomizer Math (Non-Negotiable):**
   - Every food has `weight >= 0.05` (default `1.0`).
   - Disliking reduces weight (`Math.max(weight * 0.5, 0.05)`) — **NEVER set weight to `0`** so disliked foods remain rare but never mathematically impossible.
   - Liking/Accepting boosts weight (`Math.min(weight * 1.25, 10.0)`).
   - Apply a temporary `0.25x` recency penalty if eaten within the last 18 hours (unless only 1 option exists).
3. **Open Food Facts Gotcha:** Open Food Facts frequently returns HTTP `200` with `"status": 0` for missing items. Always validate `status === 1` or non-empty `products`.
4. **PWA Ready:** Include `public/manifest.json`, app icons, and mobile-first responsive layout (PC, iOS, Android).
5. **Verification:** Before finishing, run `npm run build` and verify zero TypeScript or ESLint errors.