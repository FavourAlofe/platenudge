import { STARTER_MEALS } from "@/data/seed";
import {
  DEFAULT_SETTINGS,
  type FoodItem,
  type Settings,
} from "@/types/food";
import { clampWeight } from "@/lib/weights";

const DB_NAME = "platenudge";
const DB_VERSION = 1;
const FOODS = "foods";
const KV = "kv";
const SETTINGS_KEY = "settings";
const SEEDED_KEY = "seeded";

type KvRecord = { key: string; value: unknown };

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(FOODS)) {
        db.createObjectStore(FOODS, { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains(KV)) {
        db.createObjectStore(KV, { keyPath: "key" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function reqToPromise<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function txDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

function normalizeFood(food: FoodItem): FoodItem {
  return {
    ...food,
    weight: clampWeight(food.weight),
    categories: food.categories.length > 0 ? food.categories : ["lunch"],
    timesEaten: Number.isFinite(food.timesEaten) ? food.timesEaten : 0,
  };
}

export async function loadAppData(): Promise<{
  foods: FoodItem[];
  settings: Settings;
}> {
  const db = await openDb();
  const tx = db.transaction([FOODS, KV], "readwrite");
  const foodsStore = tx.objectStore(FOODS);
  const kvStore = tx.objectStore(KV);

  const [foods, settingsRow, seededRow] = await Promise.all([
    reqToPromise(foodsStore.getAll() as IDBRequest<FoodItem[]>),
    reqToPromise(kvStore.get(SETTINGS_KEY) as IDBRequest<KvRecord | undefined>),
    reqToPromise(kvStore.get(SEEDED_KEY) as IDBRequest<KvRecord | undefined>),
  ]);

  let nextFoods = foods.map(normalizeFood);
  const settings = {
    ...DEFAULT_SETTINGS,
    ...((settingsRow?.value as Settings | undefined) ?? {}),
  };

  if (nextFoods.length === 0 && !seededRow?.value) {
    nextFoods = STARTER_MEALS.map(normalizeFood);
    for (const food of nextFoods) {
      foodsStore.put(food);
    }
    kvStore.put({ key: SEEDED_KEY, value: true });
    kvStore.put({ key: SETTINGS_KEY, value: settings });
  }

  await txDone(tx);
  db.close();
  return { foods: nextFoods, settings };
}

export async function saveFoods(foods: FoodItem[]): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(FOODS, "readwrite");
  const store = tx.objectStore(FOODS);
  store.clear();
  for (const food of foods) {
    store.put(normalizeFood(food));
  }
  await txDone(tx);
  db.close();
}

export async function saveSettings(settings: Settings): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(KV, "readwrite");
  tx.objectStore(KV).put({ key: SETTINGS_KEY, value: settings });
  await txDone(tx);
  db.close();
}

export async function replaceAll(
  foods: FoodItem[],
  settings: Settings,
): Promise<void> {
  const db = await openDb();
  const tx = db.transaction([FOODS, KV], "readwrite");
  const foodsStore = tx.objectStore(FOODS);
  const kvStore = tx.objectStore(KV);
  foodsStore.clear();
  for (const food of foods) {
    foodsStore.put(normalizeFood(food));
  }
  kvStore.put({ key: SETTINGS_KEY, value: settings });
  kvStore.put({ key: SEEDED_KEY, value: true });
  await txDone(tx);
  db.close();
}
