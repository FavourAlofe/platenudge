import { NextResponse } from "next/server";
import type { NutritionHit } from "@/types/food";
import {
  isBarcodeQuery,
  isOffFound,
  mapOffProduct,
  mapUsdaFood,
  offHeaders,
} from "@/lib/nutritionMap";

async function searchUsda(query: string): Promise<NutritionHit[]> {
  const apiKey = process.env.USDA_API_KEY?.trim().replace(/^['"]|['"]$/g, "");
  if (!apiKey) return [];

  const url = new URL("https://api.nal.usda.gov/fdc/v1/foods/search");
  url.searchParams.set("api_key", apiKey);

  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    cache: "no-store",
    body: JSON.stringify({
      query,
      pageSize: 8,
      dataType: ["Foundation", "SR Legacy", "Survey (FNDDS)"],
    }),
  });
  if (!response.ok) return [];
  const data = (await response.json()) as { foods?: Record<string, unknown>[] };
  if (!Array.isArray(data.foods)) return [];
  return data.foods
    .map(mapUsdaFood)
    .filter((hit): hit is NutritionHit => hit !== null);
}

async function lookupOffBarcode(code: string): Promise<NutritionHit[]> {
  const response = await fetch(
    `https://world.openfoodfacts.org/api/v3/product/${encodeURIComponent(code)}`,
    { headers: offHeaders(), cache: "no-store" },
  );
  if (response.status === 404) return [];
  if (!response.ok) return [];
  const data = (await response.json()) as Record<string, unknown>;
  if (!isOffFound(data)) return [];
  const product = data.product as Record<string, unknown> | undefined;
  if (!product) return [];
  const hit = mapOffProduct(product, code);
  return hit ? [hit] : [];
}

async function searchOffText(query: string): Promise<NutritionHit[]> {
  const searchUrl = new URL("https://search.openfoodfacts.org/search");
  searchUrl.searchParams.set("q", query);
  searchUrl.searchParams.set("page_size", "8");

  try {
    const response = await fetch(searchUrl, {
      headers: offHeaders(),
      cache: "no-store",
    });
    if (response.ok) {
      const data = (await response.json()) as {
        hits?: Record<string, unknown>[];
      };
      if (Array.isArray(data.hits) && data.hits.length > 0) {
        return data.hits
          .map((hit) => mapOffProduct(hit))
          .filter((hit): hit is NutritionHit => hit !== null);
      }
    }
  } catch {
    // Fall through to the legacy keyword endpoint.
  }

  const legacy = new URL("https://world.openfoodfacts.org/cgi/search.pl");
  legacy.searchParams.set("search_terms", query);
  legacy.searchParams.set("search_simple", "1");
  legacy.searchParams.set("action", "process");
  legacy.searchParams.set("json", "1");
  legacy.searchParams.set("page_size", "8");

  const response = await fetch(legacy, {
    headers: offHeaders(),
    cache: "no-store",
  });
  if (!response.ok) return [];
  const data = (await response.json()) as Record<string, unknown>;
  if (
    !isOffFound(data) &&
    !(Array.isArray(data.products) && data.products.length > 0)
  ) {
    return [];
  }
  const products = Array.isArray(data.products)
    ? (data.products as Record<string, unknown>[])
    : [];
  return products
    .map((product) => mapOffProduct(product))
    .filter((hit): hit is NutritionHit => hit !== null);
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q")?.trim() ?? "";
  if (query.length < 2) {
    return NextResponse.json(
      { results: [], usdaEnabled: Boolean(process.env.USDA_API_KEY) },
      { status: 400 },
    );
  }

  const usdaEnabled = Boolean(process.env.USDA_API_KEY);
  const offPromise = isBarcodeQuery(query)
    ? lookupOffBarcode(query)
    : searchOffText(query);
  const usdaPromise = usdaEnabled ? searchUsda(query) : Promise.resolve([]);

  const [usda, off] = await Promise.all([usdaPromise, offPromise]);
  return NextResponse.json({
    results: [...usda, ...off],
    usdaEnabled,
  });
}
