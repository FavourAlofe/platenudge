import type { NutritionHit } from "@/types/food";

const OFF_USER_AGENT = "PlateNudge/0.1 (local-first food randomizer)";

export function offHeaders(): HeadersInit {
  return {
    Accept: "application/json",
    "User-Agent": OFF_USER_AGENT,
  };
}

function num(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) {
    return Math.round(value * 10) / 10;
  }
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return Math.round(parsed * 10) / 10;
  }
  return undefined;
}

export function isOffFound(payload: unknown): boolean {
  if (!payload || typeof payload !== "object") return false;
  const data = payload as Record<string, unknown>;
  if (data.status === 0 || data.status === "0" || data.status === "failure") {
    return false;
  }
  if (Array.isArray(data.products) && data.products.length === 0) {
    return false;
  }
  if (data.status === 1 || data.status === "1" || data.status === "success") {
    return Boolean(data.product) || (Array.isArray(data.products) && data.products.length > 0);
  }
  const result = data.result as { id?: string } | undefined;
  if (result?.id === "product_found") return Boolean(data.product);
  if (result?.id === "product_not_found") return false;
  return Boolean(data.product);
}

function nutrimentsFrom(
  nutriments: Record<string, unknown> | undefined,
): Pick<NutritionHit, "calories" | "proteinG" | "carbsG" | "fatG" | "servingLabel"> {
  if (!nutriments) return {};
  const serving = {
    calories: num(nutriments["energy-kcal_serving"]),
    proteinG: num(nutriments.proteins_serving),
    carbsG: num(nutriments.carbohydrates_serving),
    fatG: num(nutriments.fat_serving),
  };
  if (
    serving.calories !== undefined ||
    serving.proteinG !== undefined ||
    serving.carbsG !== undefined ||
    serving.fatG !== undefined
  ) {
    return { ...serving, servingLabel: "per serving" };
  }
  return {
    calories: num(nutriments["energy-kcal_100g"] ?? nutriments["energy-kcal"]),
    proteinG: num(nutriments.proteins_100g ?? nutriments.proteins),
    carbsG: num(nutriments.carbohydrates_100g ?? nutriments.carbohydrates),
    fatG: num(nutriments.fat_100g ?? nutriments.fat),
    servingLabel: "per 100g",
  };
}

export function mapOffProduct(
  product: Record<string, unknown>,
  fallbackCode?: string,
): NutritionHit | null {
  const name = String(
    product.product_name_en ||
      product.product_name ||
      product.generic_name ||
      "",
  ).trim();
  if (!name) return null;
  const code = String(product.code || fallbackCode || name);
  const brand = cleanBrand(product.brands);
  return {
    id: `off-${code}`,
    name,
    brand,
    source: "off",
    ...nutrimentsFrom(
      product.nutriments as Record<string, unknown> | undefined,
    ),
  };
}

type UsdaNutrient = {
  nutrientId?: number;
  nutrientNumber?: string;
  nutrientName?: string;
  unitName?: string;
  value?: number;
  amount?: number;
};

function usdaValue(
  nutrients: UsdaNutrient[],
  ids: number[],
  numbers: string[],
  names: string[],
): number | undefined {
  const match = nutrients.find((nutrient) => {
    // USDA lists energy in both kcal and kJ under the same name.
    if (nutrient.unitName?.toLowerCase() === "kj") return false;
    if (nutrient.nutrientId && ids.includes(nutrient.nutrientId)) return true;
    if (nutrient.nutrientNumber && numbers.includes(nutrient.nutrientNumber)) {
      return true;
    }
    const name = nutrient.nutrientName?.toLowerCase() ?? "";
    return names.some((candidate) => name === candidate);
  });
  return num(match?.value ?? match?.amount);
}

export function mapUsdaFood(food: Record<string, unknown>): NutritionHit | null {
  const name = String(food.description || "").trim();
  if (!name) return null;
  const nutrients = Array.isArray(food.foodNutrients)
    ? (food.foodNutrients as UsdaNutrient[])
    : [];
  const calories = usdaValue(
    nutrients,
    [1008, 2047, 2048],
    ["208"],
    ["energy"],
  );
  return {
    id: `usda-${String(food.fdcId ?? name)}`,
    name: name === name.toUpperCase() ? titleCase(name) : name,
    brand: typeof food.brandOwner === "string" ? food.brandOwner : undefined,
    source: "usda",
    calories,
    proteinG: usdaValue(nutrients, [1003], ["203"], ["protein"]),
    carbsG: usdaValue(
      nutrients,
      [1005],
      ["205"],
      ["carbohydrate, by difference"],
    ),
    fatG: usdaValue(nutrients, [1004], ["204"], ["total lipid (fat)"]),
    servingLabel: "per 100g",
  };
}

function cleanBrand(brands: unknown): string | undefined {
  const parts = Array.isArray(brands)
    ? brands.map(String)
    : typeof brands === "string"
      ? brands.split(",")
      : [];
  const cleaned = parts
    .map((part) => part.replace(/^[a-z]{2}:/i, "").trim())
    .filter(Boolean);
  return cleaned.length > 0 ? cleaned.join(", ") : undefined;
}

function titleCase(value: string): string {
  return value
    .toLowerCase()
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

export function isBarcodeQuery(query: string): boolean {
  return /^\d{8,14}$/.test(query.trim());
}
