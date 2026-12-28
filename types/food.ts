export type MealCategory = "breakfast" | "lunch" | "dinner";

export type FoodSource = "manual" | "usda" | "off";

export type Rating = "love" | "good" | "meh" | "dislike";

export interface FoodItem {
  id: string;
  name: string;
  categories: MealCategory[];
  weight: number;
  calories?: number;
  proteinG?: number;
  carbsG?: number;
  fatG?: number;
  timesEaten: number;
  lastEatenAt?: string;
  source: FoodSource;
}

export interface Settings {
  breakfastStartHour: number;
  lunchStartHour: number;
  dinnerStartHour: number;
}

export interface NutritionHit {
  id: string;
  name: string;
  brand?: string;
  source: Exclude<FoodSource, "manual">;
  calories?: number;
  proteinG?: number;
  carbsG?: number;
  fatG?: number;
  servingLabel?: string;
}

export const MEAL_CATEGORIES: MealCategory[] = ["breakfast", "lunch", "dinner"];

export const DEFAULT_SETTINGS: Settings = {
  breakfastStartHour: 5,
  lunchStartHour: 11,
  dinnerStartHour: 16,
};

export const WEIGHT_MIN = 0.05;
export const WEIGHT_MAX = 10;
export const WEIGHT_DEFAULT = 1;
