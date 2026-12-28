import type { FoodItem } from "@/types/food";
import { WEIGHT_DEFAULT } from "@/types/food";

const seed = (
  id: string,
  name: string,
  categories: FoodItem["categories"],
  nutrition: Pick<FoodItem, "calories" | "proteinG" | "carbsG" | "fatG">,
): FoodItem => ({
  id,
  name,
  categories,
  weight: WEIGHT_DEFAULT,
  timesEaten: 0,
  source: "manual",
  ...nutrition,
});

export const STARTER_MEALS: FoodItem[] = [
  seed("seed-greek-yogurt-bowl", "Greek yogurt bowl", ["breakfast"], {
    calories: 320,
    proteinG: 24,
    carbsG: 34,
    fatG: 9,
  }),
  seed("seed-avocado-toast", "Avocado toast", ["breakfast"], {
    calories: 380,
    proteinG: 11,
    carbsG: 36,
    fatG: 22,
  }),
  seed("seed-veggie-omelette", "Veggie omelette", ["breakfast", "lunch"], {
    calories: 340,
    proteinG: 22,
    carbsG: 8,
    fatG: 24,
  }),
  seed("seed-overnight-oats", "Overnight oats", ["breakfast"], {
    calories: 410,
    proteinG: 16,
    carbsG: 58,
    fatG: 12,
  }),
  seed("seed-berry-smoothie", "Berry smoothie", ["breakfast"], {
    calories: 290,
    proteinG: 18,
    carbsG: 42,
    fatG: 6,
  }),
  seed("seed-chicken-rice-bowl", "Chicken rice bowl", ["lunch", "dinner"], {
    calories: 620,
    proteinG: 42,
    carbsG: 68,
    fatG: 16,
  }),
  seed("seed-turkey-sandwich", "Turkey sandwich", ["lunch"], {
    calories: 480,
    proteinG: 32,
    carbsG: 46,
    fatG: 18,
  }),
  seed("seed-lentil-soup", "Lentil soup", ["lunch"], {
    calories: 360,
    proteinG: 20,
    carbsG: 48,
    fatG: 8,
  }),
  seed("seed-caprese-salad", "Caprese salad", ["lunch"], {
    calories: 390,
    proteinG: 18,
    carbsG: 12,
    fatG: 30,
  }),
  seed("seed-salmon-potatoes", "Salmon with potatoes", ["dinner"], {
    calories: 640,
    proteinG: 38,
    carbsG: 42,
    fatG: 32,
  }),
  seed("seed-tofu-stir-fry", "Tofu stir-fry with rice", ["lunch", "dinner"], {
    calories: 540,
    proteinG: 26,
    carbsG: 62,
    fatG: 18,
  }),
  seed("seed-tomato-pasta", "Tomato pasta", ["dinner"], {
    calories: 580,
    proteinG: 18,
    carbsG: 86,
    fatG: 16,
  }),
];
