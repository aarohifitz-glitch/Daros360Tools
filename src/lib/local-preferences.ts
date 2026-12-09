import { useSyncExternalStore } from "react";

export type ToolPreference = "favorites" | "recently-used";

const STORAGE_KEYS: Record<ToolPreference, string> = {
  favorites: "daros-360-tools-favorites",
  "recently-used": "daros-360-tools-recently-used",
};
const LEGACY_STORAGE_KEYS: Record<string, string> = {
  [STORAGE_KEYS.favorites]: "toolora-favorites",
  [STORAGE_KEYS["recently-used"]]: "toolora-recently-used",
};
const CHANGE_EVENT = "daros-360-tools:preferences-changed";
const MAX_RECENT_TOOLS = 8;
const memoryStorage = new Map<string, string>();
const unavailableStorage = new Set<string>();

function readStorage(key: string) {
  if (typeof window === "undefined") return "[]";
  if (unavailableStorage.has(key)) {
    return memoryStorage.get(key) ?? "[]";
  }
  try {
    let stored = window.localStorage.getItem(key);
    const legacyKey = LEGACY_STORAGE_KEYS[key];
    if (stored === null && legacyKey) {
      stored = window.localStorage.getItem(legacyKey);
      if (stored !== null) {
        memoryStorage.set(key, stored);
        window.localStorage.setItem(key, stored);
        window.localStorage.removeItem(legacyKey);
      }
    }
    if (stored !== null) {
      memoryStorage.set(key, stored);
      return stored;
    }
    memoryStorage.delete(key);
    return "[]";
  } catch {
    unavailableStorage.add(key);
    return memoryStorage.get(key) ?? "[]";
  }
  return memoryStorage.get(key) ?? "[]";
}

function parseIds(raw: string): string[] {
  try {
    const value: unknown = JSON.parse(raw);
    return Array.isArray(value)
      ? [...new Set(value.filter((id): id is string => typeof id === "string"))]
      : [];
  } catch {
    return [];
  }
}

function writeIds(preference: ToolPreference, ids: string[]) {
  const key = STORAGE_KEYS[preference];
  const value = JSON.stringify([...new Set(ids)]);
  memoryStorage.set(key, value);
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, value);
    unavailableStorage.delete(key);
  } catch {
    unavailableStorage.add(key);
    // Keep the preference available for this tab when storage is disabled.
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

function subscribe(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || Object.values(STORAGE_KEYS).includes(event.key)) {
      callback();
    }
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(CHANGE_EVENT, callback);
  };
}

export function getFavorites() {
  return parseIds(readStorage(STORAGE_KEYS.favorites));
}

export function setFavorites(ids: string[]) {
  writeIds("favorites", ids);
}

export function toggleFavorite(id: string) {
  const favorites = getFavorites();
  const isFavorite = favorites.includes(id);
  setFavorites(
    isFavorite
      ? favorites.filter((favorite) => favorite !== id)
      : [...favorites, id],
  );
  return !isFavorite;
}

export function getRecentlyUsed() {
  return parseIds(readStorage(STORAGE_KEYS["recently-used"]));
}

export function recordRecentlyUsed(id: string) {
  const recentlyUsed = getRecentlyUsed().filter((recentId) => recentId !== id);
  writeIds("recently-used", [id, ...recentlyUsed].slice(0, MAX_RECENT_TOOLS));
}

export function clearRecentlyUsed() {
  writeIds("recently-used", []);
}

export function useToolPreferenceIds(preference: ToolPreference) {
  const snapshot = useSyncExternalStore(
    subscribe,
    () => readStorage(STORAGE_KEYS[preference]),
    () => "[]",
  );
  return parseIds(snapshot);
}
