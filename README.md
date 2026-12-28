# PlateNudge

Can't decide what to eat? PlateNudge picks a meal for you based on the time of day and what you've enjoyed before.

**[Try the live app](https://platenudge-seven.vercel.app/)**

It's an installable web app that works on phones and desktops. There's no account to create: your meals, ratings and settings stay in your browser.

## Features

- **One-tap picks:** suggests breakfast, lunch or dinner based on the current time, or whichever meal you choose.
- **Learns your taste:** each rating (Love, Good, Meh, Dislike) changes how often a meal comes up. Disliked meals become rare but never disappear.
- **Avoids repeats:** meals eaten in the last 18 hours are much less likely to be picked.
- **Meal library:** starts with 12 meals, and you can add, edit or remove your own.
- **Nutrition lookup:** import foods from USDA FoodData Central and Open Food Facts by name or barcode.
- **Your data, your copy:** export and import everything as a JSON file.
- **Light and dark themes**, plus basic offline support after your first visit.

## How picking works

Every meal has a weight, starting at `1.0` and kept between `0.05` and `10`. A higher weight means a better chance of being picked.

| Action | Effect on weight |
| --- | --- |
| Love | +25% |
| Good | +10% |
| Spin Again | -10% |
| Meh | -20% |
| Dislike | -50% |

Meals eaten in the last 18 hours temporarily count for a quarter of their weight.

## Tech stack

- [Next.js](https://nextjs.org) (App Router), React and TypeScript
- Tailwind CSS
- IndexedDB for on-device storage
- A service worker and web app manifest for installing and offline use
- Next.js Route Handler for nutrition search
- Hosted on Vercel

## Run it locally

You'll need Node.js 20.9 or newer.

```bash
git clone https://github.com/FavourAlofe/platenudge.git
cd platenudge
npm install
npm run dev
```

Then open [http://localhost:3000](http://localhost:3000).

### Optional: USDA search

Nutrition search uses Open Food Facts by default, with no key needed. To include USDA results, copy the example file and add a [free API key](https://fdc.nal.usda.gov/api-key-signup) to `.env.local`:

```bash
cp .env.example .env.local
```

The key is only used on the server and is never sent to the browser.

## Project structure

| Folder | Contents |
| --- | --- |
| `app/` | Page, layout, styles and the nutrition search API |
| `components/` | The app interface |
| `lib/` | Picking logic, storage, backups and nutrition mapping |
| `data/` | Starter meals |
| `types/` | Shared TypeScript types |

## Data sources

Nutrition data comes from [USDA FoodData Central](https://fdc.nal.usda.gov) and [Open Food Facts](https://world.openfoodfacts.org). Values may be per serving or per 100 g and are estimates, not dietary advice.
