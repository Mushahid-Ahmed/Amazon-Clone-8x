import { expect, test } from "@playwright/test";
import { parseSearchQuery, type SearchAliases } from "../lib/search-parser";

const aliases: SearchAliases = {
  brands: [
    { alias: "motorola", brand: "Motorola" },
    { alias: "motorolla", brand: "Motorola" },
    { alias: "moto", brand: "Motorola" },
    { alias: "samsung", brand: "Samsung" },
    { alias: "logitech", brand: "Logitech" },
  ],
  models: [
    { alias: "edge 2022", brand: "Motorola", model: "Edge 2022" },
    { alias: "moto edge 2022", brand: "Motorola", model: "Edge 2022" },
    { alias: "mx keys", brand: "Logitech", model: "MX Keys" },
    { alias: "mx keys mini", brand: "Logitech", model: "MX Keys Mini" },
    { alias: "logitech mx keys mini", brand: "Logitech", model: "MX Keys Mini" },
  ],
  categories: [
    { alias: "phones", category: "Phones" },
    { alias: "accessories", category: "Accessories" },
    { alias: "keyboard", category: "Accessories" },
  ],
  subcategories: [
    { alias: "keyboard", category: "Accessories", subcategory: "Keyboard" },
    { alias: "keyboards", category: "Accessories", subcategory: "Keyboard" },
  ],
  cities: [
    { alias: "karachi", city: "Karachi" },
    { alias: "کراچی", city: "Karachi" },
  ],
};

test("resolves Motorola Edge 2022 with hard brand, PTA, city, and PKR filters", () => {
  const parsed = parseSearchQuery("Motorolla Edge 2022 non-PTA in Karāchi under Rs. 100,000", aliases);

  expect(parsed.filters.brand).toBe("Motorola");
  expect(parsed.filters.model).toBe("Edge 2022");
  expect(parsed.filters.ptaStatus).toBe("Non-PTA");
  expect(parsed.filters.city).toBe("Karachi");
  expect(parsed.filters.maxPrice).toBe(100_000);
  expect(parsed.searchText).toBe("");
  expect(parsed.conflictingBrand).toBe(false);
});

test("a conflicting explicit brand remains a no-results condition", () => {
  const parsed = parseSearchQuery("Samsung Motorola Edge 2022", aliases);
  const reversed = parseSearchQuery("Motorola Edge 2022 Samsung", aliases);

  expect(parsed.filters.brand).toBe("Samsung");
  expect(parsed.filters.model).toBe("Edge 2022");
  expect(parsed.conflictingBrand).toBe(true);
  expect(reversed.conflictingBrand).toBe(true);
});

test("keyboard and model aliases retain narrow accessory and variant filters", () => {
  const parsed = parseSearchQuery("Logitech MX Keys Mini keyboard 8 GB RAM 256 GB in Gulberg Karachi under 80k", aliases);

  expect(parsed.filters.brand).toBe("Logitech");
  expect(parsed.filters.model).toBe("MX Keys Mini");
  expect(parsed.filters.category).toBe("Accessories");
  expect(parsed.filters.subcategory).toBe("Keyboard");
  expect(parsed.filters.variantTerms).toEqual(["8 gb ram", "256 gb"]);
  expect(parsed.filters.city).toBe("Karachi");
  expect(parsed.filters.area).toBe("gulberg");
  expect(parsed.filters.maxPrice).toBe(80_000);
  expect(parsed.conflictingBrand).toBe(false);
});

test("supports a PKR price range without leaking its numbers into text search", () => {
  const parsed = parseSearchQuery("Motorola Edge 2022 PKR 50,000-75,000", aliases);

  expect(parsed.filters.minPrice).toBe(50_000);
  expect(parsed.filters.maxPrice).toBe(75_000);
  expect(parsed.searchText).toBe("");
});

test("understands Pakistani lakh price shorthand", () => {
  const parsed = parseSearchQuery("Motorola Edge 2022 under 1 lac", aliases);

  expect(parsed.filters.maxPrice).toBe(100_000);
  expect(parsed.searchText).toBe("");
});

test("normalizes Urdu city aliases while preserving the canonical city filter", () => {
  const parsed = parseSearchQuery("کراچی keyboard", aliases);

  expect(parsed.filters.city).toBe("Karachi");
  expect(parsed.filters.subcategory).toBe("Keyboard");
  expect(parsed.filters.category).toBe("Accessories");
});
