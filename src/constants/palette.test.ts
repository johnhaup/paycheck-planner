import { expect, test } from "bun:test";
import { DarkPalette as dark, TILE_TINTS } from "@/constants/palette";

function luminance(hex: string) {
  const channel = (offset: number) => {
    const value = parseInt(hex.slice(offset, offset + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
}

function contrast(lighter: string, darker: string) {
  return (luminance(lighter) + 0.05) / (luminance(darker) + 0.05);
}

test("dark cards, sheets and toasts stay distinct from the surfaces beneath them", () => {
  expect(contrast(dark.cardBackground, dark.screenBackground)).toBeGreaterThanOrEqual(1.2);
  for (const surface of [dark.modalBackground, dark.cardBackgroundElevated]) {
    expect(luminance(surface)).toBeGreaterThan(luminance(dark.cardBackground));
  }
  expect(dark.tourDim).not.toBe(dark.shadow);
});

test("dark text stays legible without stark white on cards", () => {
  const primary = contrast(dark.textDefault, dark.cardBackground);
  expect(primary).toBeGreaterThanOrEqual(11);
  expect(primary).toBeLessThanOrEqual(13);
  for (const surface of [dark.screenBackground, dark.cardBackground, dark.cardBackgroundElevated]) {
    for (const text of [dark.textSecondary, dark.textMuted]) {
      expect(contrast(text, surface)).toBeGreaterThanOrEqual(4.5);
    }
  }
  for (const tile of [...TILE_TINTS.dark, TILE_TINTS.neutral.dark]) {
    expect(contrast(tile.foreground, tile.background)).toBeGreaterThanOrEqual(4.5);
  }
});
