export type Theme = "light" | "dark";

export const THEME_KEY = "platenudge-theme";

export function applyTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme;
  document.documentElement.style.colorScheme = theme;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute("content", theme === "dark" ? "#1c1410" : "#f6efe6");
  }
  window.localStorage.setItem(THEME_KEY, theme);
  window.dispatchEvent(new Event("platenudge-theme"));
}

export function subscribeTheme(onStoreChange: () => void): () => void {
  window.addEventListener("platenudge-theme", onStoreChange);
  window.addEventListener("storage", onStoreChange);
  return () => {
    window.removeEventListener("platenudge-theme", onStoreChange);
    window.removeEventListener("storage", onStoreChange);
  };
}

export function getThemeSnapshot(): Theme {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

export function getServerThemeSnapshot(): Theme {
  return "light";
}
