# PlateNudge MVP Tasks

Local-first weighted food randomizer PWA. No auth, no external DB. Follow [`CLAUDE.md`](CLAUDE.md) and [`README.md`](README.md).

## 1. Scaffold
- [x] Create Next.js (App Router) + TypeScript + Tailwind CSS app
- [x] Add `lucide-react`
- [x] Land on the app screen with no login or accounts
- [x] Document optional `USDA_API_KEY` in `.env.example` (add the real key in `.env.local`)

## 2. Types and storage
- [x] Define `MealCategory`, `FoodItem`, and `Settings` in `types/food.ts`
- [x] Persist foods, weights, and settings in `localStorage` or IndexedDB
- [x] Default new foods to `weight = 1.0` and clamp every weight to `>= 0.05` and `<= 10.0`

## 3. Seed data
- [x] On first launch, seed 12 realistic starter meals across breakfast, lunch, and dinner
- [x] Foods can belong to one, two, or all three categories

## 4. Randomizer math
- [x] Pick 1 meal by weighted probability among foods in the active category
- [x] Apply `0.25x` recency penalty if eaten within the last 18 hours (skip penalty if only 1 option exists)
- [x] Skip / Spin Again: subtle `-10%` weight nudge, never set weight to `0`, then roll next item
- [x] Love: `Math.min(weight * 1.25, 10.0)`
- [x] Good: `+10%` weight
- [x] Meh: `-20%` weight, clamp at `0.05`
- [x] Dislike: `Math.max(weight * 0.5, 0.05)`

## 5. Meal windows and home
- [x] Default windows: Breakfast 05:00–10:59, Lunch 11:00–15:59, Dinner 16:00–04:59
- [x] Derive the current category from local time and `Settings` start hours
- [x] Big CTA: **"I don't know what [Breakfast/Lunch/Dinner] to eat"**
- [x] Instant category switcher pills to override the time-of-day default

## 6. Recommendation loop
- [x] Show the picked meal and nutrition when available
- [x] **Spin Again / Skip** and **Eat This!** actions
- [x] **Eat This!** prompts Love / Good / Meh / Dislike, updates weight, increments `timesEaten`, logs `lastEatenAt`

## 7. Food library
- [x] List, add, edit, and remove meals
- [x] Manual add: name, categories, optional calories / protein / carbs / fat
- [x] Keep `source` as `'manual' | 'usda' | 'off'`

## 8. Nutrition lookup
- [x] Add `/api/nutrition/search` Route Handler proxying USDA FoodData Central and Open Food Facts v3
- [x] Treat missing `USDA_API_KEY` as OFF-only search
- [x] Validate Open Food Facts with `status === 1` or non-empty `products` (HTTP 200 + `"status": 0` is a miss)
- [x] Import a search hit into the library with mapped macros and source

## 9. Settings and backup
- [x] Customize breakfast, lunch, and dinner start hours
- [x] Reset all weights to `1.0`
- [x] Export and import a JSON backup of foods and settings

## 10. PWA and UI
- [x] Add `public/manifest.json` and app icons
- [x] Mobile-first responsive layout for PC, iOS, and Android

## 11. Verify
- [x] Run `npm run build` with zero TypeScript and ESLint errors
