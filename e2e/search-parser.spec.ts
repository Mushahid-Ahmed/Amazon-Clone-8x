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

test("recognizes compact iPhone queries with a bare storage-size filter", () => {
  const parsed = parseSearchQuery("iphone13 128", {
    ...aliases,
    brands: [...aliases.brands, { alias: "iphone", brand: "Apple" }],
    models: [...aliases.models, { alias: "iphone13", brand: "Apple", model: "iPhone 13" }],
  });

  expect(parsed.filters.brand).toBe("Apple");
  expect(parsed.filters.model).toBe("iPhone 13");
  expect(parsed.filters.variantTerms).toEqual(["128"]);
  expect(parsed.searchText).toBe("");
});

test("resolves the Phase 6 popular phone aliases to a model and brand", () => {
  const phaseSixAliases: SearchAliases = {
    ...aliases,
    brands: [
      ...aliases.brands,
      { alias: "samsung", brand: "Samsung" },
      { alias: "redmi", brand: "Redmi" },
      { alias: "infinix", brand: "Infinix" },
      { alias: "google", brand: "Google" },
    ],
    models: [
      ...aliases.models,
      { alias: "s23 ultra", brand: "Samsung", model: "Galaxy S23 Ultra" },
      { alias: "redmi note 12", brand: "Redmi", model: "Redmi Note 12" },
      { alias: "hot 30", brand: "Infinix", model: "Infinix Hot 30" },
      { alias: "pixel 8 pro", brand: "Google", model: "Pixel 8 Pro" },
      { alias: "m15 5g", brand: "Samsung", model: "Galaxy M15 5G" },
    ],
  };
  const cases = [
    ["s23 ultra", "Samsung", "Galaxy S23 Ultra"],
    ["redmi note 12", "Redmi", "Redmi Note 12"],
    ["hot 30", "Infinix", "Infinix Hot 30"],
    ["pixel 8 pro", "Google", "Pixel 8 Pro"],
    ["m15 5g", "Samsung", "Galaxy M15 5G"],
  ] as const;

  for (const [input, brand, model] of cases) {
    const parsed = parseSearchQuery(input, phaseSixAliases);
    expect(parsed.filters.brand).toBe(brand);
    expect(parsed.filters.model).toBe(model);
    expect(parsed.searchText).toBe("");
  }
});

test("generated bare-number model aliases never hijack a longer model phrase", () => {
  const catalogAliases: SearchAliases = {
    ...aliases,
    brands: [
      ...aliases.brands,
      { alias: "oneplus", brand: "OnePlus" },
      { alias: "iphone", brand: "Apple" },
    ],
    models: [
      ...aliases.models,
      { alias: "oneplus 3", brand: "OnePlus", model: "OnePlus 3" },
      { alias: "3", brand: "OnePlus", model: "OnePlus 3" },
      { alias: "13", brand: "Apple", model: "iPhone 13" },
    ],
  };

  const phrase = parseSearchQuery("OnePlus Nord 3", catalogAliases);
  expect(phrase.filters.brand).toBe("OnePlus");
  expect(phrase.filters.model).toBeUndefined();
  expect(phrase.searchText).toBe("nord 3");

  const exact = parseSearchQuery("OnePlus 3", catalogAliases);
  expect(exact.filters.brand).toBe("OnePlus");
  expect(exact.filters.model).toBe("OnePlus 3");
  expect(exact.searchText).toBe("");

  const adjacentToBrand = parseSearchQuery("iPhone 13", catalogAliases);
  expect(adjacentToBrand.filters.brand).toBe("Apple");
  expect(adjacentToBrand.filters.model).toBe("iPhone 13");
  expect(adjacentToBrand.searchText).toBe("");
});
