# PlateNudge

> *Can't decide what to eat? Get a smart, weighted nudge based on the time of day and what you actually enjoy.*

## MVP Scope & Features
1. **Meal Categories (Multi-Select):**
   - Foods belong to one, two, or all three categories: `breakfast`, `lunch`, `dinner`.
2. **Time-of-Day Smart Defaults + Override:**
   - Configurable time windows (default: Breakfast 05:00–10:59, Lunch 11:00–15:59, Dinner 16:00–04:59).
   - Big one-tap CTA: **"I don't know what [Breakfast/Lunch/Dinner] to eat"** (plus instant category switcher pills).
3. **Weighted Recommendation Loop:**
   - Picks 1 meal using weighted probability (with recency cooldown).
   - User actions:
     - **"Spin Again / Skip"** (subtle `-10%` weight nudge, rolls next item)
     - **"Eat This!"** → prompts quick rating (**Love +25%**, **Good +10%**, **Meh -20%**, **Dislike -50%**) and logs `lastEatenAt`.
4. **Food Library & Free Nutrition Lookup:**
   - Add custom meals manually (name, categories, optional calories/protein/carbs/fat).
   - Search & import from **USDA FoodData Central** (whole foods) and **Open Food Facts** (packaged items) via `/api/nutrition/search`.
   - Seed with 12 realistic starter meals across Breakfast/Lunch/Dinner on first launch so the app works immediately.
5. **Settings & Backup:**
   - Customize Breakfast/Lunch/Dinner start hours.
   - Reset weights or Export/Import JSON backup.

## Data Model (`types/food.ts`)
- `FoodItem`: `{ id, name, categories: MealCategory[], weight: number, calories?: number, proteinG?: number, carbsG?: number, fatG?: number, timesEaten: number, lastEatenAt?: string, source: 'manual' | 'usda' | 'off' }`
- `Settings`: `{ breakfastStartHour: number, lunchStartHour: number, dinnerStartHour: number }`

## Environment Variables (`.env.local`)
- `USDA_API_KEY` *(optional; if omitted, Open Food Facts keyless search still works)*

## Run & Deploy
```bash
npm install
npm run dev
# Deploy PWA to Vercel:
npx vercel --prod
```
