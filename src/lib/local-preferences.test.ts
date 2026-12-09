import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  clearRecentlyUsed,
  getFavorites,
  getRecentlyUsed,
  recordRecentlyUsed,
  setFavorites,
  toggleFavorite,
} from "./local-preferences";

describe("local tool preferences", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  beforeEach(() => {
    localStorage.clear();
    setFavorites([]);
    clearRecentlyUsed();
  });

  it("adds and removes favorite tools", () => {
    expect(toggleFavorite("image-compressor")).toBe(true);
    expect(getFavorites()).toEqual(["image-compressor"]);
    expect(toggleFavorite("image-compressor")).toBe(false);
    expect(getFavorites()).toEqual([]);
  });

  it("moves recently used tools to the front, caps history, and clears it", () => {
    for (let index = 0; index < 10; index += 1) {
      recordRecentlyUsed(`tool-${index}`);
    }
    recordRecentlyUsed("tool-8");
    expect(getRecentlyUsed()).toHaveLength(8);
    expect(getRecentlyUsed()[0]).toBe("tool-8");
    clearRecentlyUsed();
    expect(getRecentlyUsed()).toEqual([]);
  });

  it("migrates saved preferences from the previous brand keys", () => {
    localStorage.removeItem("daros-360-tools-favorites");
    localStorage.removeItem("daros-360-tools-recently-used");
    localStorage.setItem(
      "toolora-favorites",
      JSON.stringify(["image-compressor"]),
    );
    localStorage.setItem(
      "toolora-recently-used",
      JSON.stringify(["word-counter"]),
    );

    expect(getFavorites()).toEqual(["image-compressor"]);
    expect(getRecentlyUsed()).toEqual(["word-counter"]);
    expect(localStorage.getItem("daros-360-tools-favorites")).toBe(
      JSON.stringify(["image-compressor"]),
    );
    expect(localStorage.getItem("toolora-favorites")).toBeNull();
    expect(localStorage.getItem("toolora-recently-used")).toBeNull();
  });

  it("keeps preferences usable for the current tab when storage is disabled", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("Storage is unavailable");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("Storage is unavailable");
    });

    expect(toggleFavorite("word-counter")).toBe(true);
    expect(getFavorites()).toEqual(["word-counter"]);
    recordRecentlyUsed("word-counter");
    expect(getRecentlyUsed()).toEqual(["word-counter"]);
  });
});
