import type { ProductCategory } from "../types";

/** Single source of truth for the TechDrop department list and its presentation. */
export const CATEGORIES: Array<{
  name: ProductCategory;
  emoji: string;
  description: string;
}> = [
  { name: "Keyboards", emoji: "⌨️", description: "Mechanical, low-profile, and ergonomic boards" },
  { name: "Monitors", emoji: "🖥️", description: "Ultrawide, portable, and color-accurate panels" },
  { name: "Audio", emoji: "🎧", description: "Headphones, speakers, and studio microphones" },
  { name: "Accessories", emoji: "🖱️", description: "Hubs, docks, cams, and desk upgrades" },
  { name: "Storage", emoji: "💾", description: "Portable SSDs, drives, and enclosures" },
  { name: "Wearables", emoji: "⌚", description: "Smartwatches, rings, and smart glasses" },
];

export const CATEGORY_NAMES = CATEGORIES.map((category) => category.name);
