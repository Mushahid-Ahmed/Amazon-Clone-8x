import type { ListingCategory, ListingSubcategory } from "./marketplace";

export interface BrandAlias {
  alias: string;
  brand: string;
}

export interface ModelAlias {
  alias: string;
  brand: string;
  model: string;
}

export interface CategoryAlias {
  alias: string;
  category: ListingCategory;
}

export interface SubcategoryAlias {
  alias: string;
  category: ListingCategory;
  subcategory: ListingSubcategory;
}

export interface CityAlias {
  alias: string;
  city: string;
}

export interface SearchAliases {
  brands: BrandAlias[];
  models: ModelAlias[];
  categories: CategoryAlias[];
  subcategories: SubcategoryAlias[];
  cities: CityAlias[];
}

export interface SearchFilters {
  brand?: string;
  model?: string;
  category?: string;
  subcategory?: string;
  variantTerms: string[];
  ptaStatus?: string;
  city?: string;
  area?: string;
  minPrice?: number;
  maxPrice?: number;
}

export interface ParsedSearch {
  normalizedQuery: string;
  searchText: string;
  filters: SearchFilters;
  conflictingBrand: boolean;
}

export function normalizeSearchText(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/,/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .replace(/\s+/g, " ");
}

interface TokenMatch<T> {
  item: T;
  indexes: number[];
}

function findTokenMatches<T extends { alias: string }>(tokens: string[], aliases: T[]): TokenMatch<T>[] {
  const matches: TokenMatch<T>[] = [];
  for (const item of aliases) {
    const aliasTokens = normalizeSearchText(item.alias).split(" ").filter(Boolean);
    if (!aliasTokens.length) continue;
    for (let start = 0; start <= tokens.length - aliasTokens.length; start += 1) {
      const indexes = aliasTokens.map((_, offset) => start + offset);
      if (indexes.every((index, offset) => tokens[index] === aliasTokens[offset])) {
        matches.push({ item, indexes });
      }
    }
  }
  return matches.sort((left, right) =>
    right.indexes.length - left.indexes.length || left.indexes[0] - right.indexes[0],
  );
}

function markConsumed(consumed: Set<number>, indexes: number[]): void {
  for (const index of indexes) consumed.add(index);
}

// Catalog aliases are generated from model names, so "OnePlus 3" also answers to a bare "3".
// Matching that numeric alias inside a longer phrase ("OnePlus Nord 3") would silently swap the
// model to OnePlus 3 and hide the real listing, so a bare number only counts on its own or next
// to tokens already consumed by the brand match.
function isFragileBareNumberMatch(
  match: TokenMatch<{ alias: string }>,
  tokens: string[],
  consumed: Set<number>,
): boolean {
  if (!/^\d+$/.test(normalizeSearchText(match.item.alias))) return false;
  return match.indexes.some((index) =>
    [index - 1, index + 1].some((neighbor) => {
      const token = tokens[neighbor];
      return token !== undefined && !consumed.has(neighbor) && /\p{L}/u.test(token);
    }),
  );
}

function extractPrice(input: string): { minPrice?: number; maxPrice?: number; remaining: string } {
  const amount = "(\\d[\\d,]*(?:\\.\\d+)?\\s*(?:thousand|million|crores?|cr|lakhs?|lacs?|[km])?)";
  const range = new RegExp(`(?:\\b(?:rs\\.?|pkr)\\s*)?${amount}\\s*(?:-|to)\\s*(?:rs\\.?|pkr)?\\s*${amount}\\b`, "i");
  const ceiling = new RegExp(`\\b(?:under|below|less than|up to|upto|max(?:imum)?)\\s*(?:rs\\.?|pkr)?\\s*${amount}\\b`, "i");
  const floor = new RegExp(`\\b(?:over|above|more than|from|min(?:imum)?)\\s*(?:rs\\.?|pkr)?\\s*${amount}\\b`, "i");

  function parseAmount(value: string): number | undefined {
    const parsed = value.toLowerCase().replace(/,/g, "").match(
      /(\d+(?:\.\d+)?)\s*(thousand|million|crores?|cr|lakhs?|lacs?|k|m)?/,
    );
    if (!parsed) return undefined;
    const unit = parsed[2];
    const multiplier = unit === "m" || unit === "million"
      ? 1_000_000
      : unit?.startsWith("crore") || unit === "cr"
        ? 10_000_000
        : unit?.startsWith("lakh") || unit?.startsWith("lac")
          ? 100_000
          : unit === "k" || unit === "thousand"
            ? 1_000
            : 1;
    const total = Math.round(Number(parsed[1]) * multiplier);
    return Number.isSafeInteger(total) && total > 0 && total <= 1_000_000_000 ? total : undefined;
  }

  const rangeMatch = range.exec(input);
  if (rangeMatch) {
    const first = parseAmount(rangeMatch[1]);
    const second = parseAmount(rangeMatch[2]);
    if (first !== undefined && second !== undefined) {
      return {
        minPrice: Math.min(first, second),
        maxPrice: Math.max(first, second),
        remaining: input.replace(rangeMatch[0], " "),
      };
    }
  }

  const ceilingMatch = ceiling.exec(input);
  if (ceilingMatch) {
    const maxPrice = parseAmount(ceilingMatch[1]);
    if (maxPrice !== undefined) return { maxPrice, remaining: input.replace(ceilingMatch[0], " ") };
  }

  const floorMatch = floor.exec(input);
  if (floorMatch) {
    const minPrice = parseAmount(floorMatch[1]);
    if (minPrice !== undefined) return { minPrice, remaining: input.replace(floorMatch[0], " ") };
  }

  return { remaining: input };
}

const PTA_ALIASES = [
  { alias: "pta approved", ptaStatus: "PTA approved" },
  { alias: "pta ok", ptaStatus: "PTA approved" },
  { alias: "non pta", ptaStatus: "Non-PTA" },
  { alias: "nonpta", ptaStatus: "Non-PTA" },
  { alias: "not pta", ptaStatus: "Non-PTA" },
  { alias: "pta unknown", ptaStatus: "Unknown" },
  { alias: "unknown pta", ptaStatus: "Unknown" },
];

export function parseSearchQuery(
  input: string,
  aliases: SearchAliases,
  overrides: Partial<SearchFilters> = {},
): ParsedSearch {
  const priced = extractPrice(input);
  const normalizedQuery = normalizeSearchText(input);
  const tokens = normalizeSearchText(priced.remaining).split(" ").filter(Boolean);
  const consumed = new Set<number>();

  const brandMatches = findTokenMatches(tokens, aliases.brands);
  const brandMatch = brandMatches[0];
  const hasConflictingBrands = new Set(brandMatches.map(({ item }) => item.brand)).size > 1;
  if (brandMatch) markConsumed(consumed, brandMatch.indexes);

  const modelCandidates = findTokenMatches(tokens, aliases.models)
    .filter((match) => !isFragileBareNumberMatch(match, tokens, consumed));
  const longestModelAlias = modelCandidates[0]?.indexes.length;
  const longestCandidates = modelCandidates.filter(({ indexes }) => indexes.length === longestModelAlias);
  const preferredModels = brandMatch
    ? longestCandidates.filter(({ item }) => item.brand === brandMatch.item.brand)
    : [];
  const longestModels = preferredModels.length ? preferredModels : longestCandidates;
  const distinctModels = new Map(longestModels.map(({ item }) => [`${item.brand}\u0000${item.model}`, item]));
  const model = distinctModels.size === 1 ? [...distinctModels.values()][0] : undefined;
  const modelMatch = model && longestModels.find((candidate) => candidate.item.brand === model.brand && candidate.item.model === model.model);
  if (modelMatch) markConsumed(consumed, modelMatch.indexes);

  const explicitBrand = brandMatch?.item.brand;
  const categoryMatch = findTokenMatches(tokens, aliases.categories)[0];
  const subcategoryMatch = findTokenMatches(tokens, aliases.subcategories)[0];
  const cityMatch = findTokenMatches(tokens, aliases.cities)[0];
  const ptaMatch = findTokenMatches(tokens, PTA_ALIASES)[0];

  if (cityMatch) markConsumed(consumed, cityMatch.indexes);
  if (ptaMatch) markConsumed(consumed, ptaMatch.indexes);

  const remainingTokens = tokens
    .map((token, index) => ({ token, index }))
    .filter(({ index }) => !consumed.has(index));
  const remainingForVariants = remainingTokens.map(({ token }) => token).join(" ");
  const variantTerms: string[] = [];
  const variantPattern = /\b\d+\s*(?:gb|tb|mb)(?:\s+(?:ram|storage))?\b/g;
  for (const match of remainingForVariants.matchAll(variantPattern)) {
    variantTerms.push(match[0].replace(/\s+/g, " "));
    const start = remainingForVariants.slice(0, match.index).trim().split(/\s+/).filter(Boolean).length;
    const length = match[0].trim().split(/\s+/).length;
    for (let index = start; index < start + length; index += 1) {
      const tokenIndex = remainingTokens[index]?.index;
      if (tokenIndex !== undefined) consumed.add(tokenIndex);
    }
  }
  if (modelMatch) {
    const bareMemoryPattern = /\b(?:32|64|128|256|512|1024|2048)\b(?!\s*(?:gb|tb|mb))/g;
    for (const match of remainingForVariants.matchAll(bareMemoryPattern)) {
      variantTerms.push(match[0]);
      const start = remainingForVariants.slice(0, match.index).trim().split(/\s+/).filter(Boolean).length;
      const tokenIndex = remainingTokens[start]?.index;
      if (tokenIndex !== undefined) consumed.add(tokenIndex);
    }
  }

  const prepositionIndex = tokens.indexOf("in");
  let area: string | undefined;
  if (cityMatch && prepositionIndex >= 0) {
    const afterCity = cityMatch.indexes[cityMatch.indexes.length - 1] + 1;
    const areaTokens = tokens
      .map((token, index) => ({ token, index }))
      .filter(({ index }) => index > prepositionIndex && index < afterCity && !consumed.has(index))
      .map(({ token }) => token);
    if (areaTokens.length) {
      area = areaTokens.join(" ");
      for (let index = prepositionIndex + 1; index < afterCity; index += 1) consumed.add(index);
    }
  }
  if (prepositionIndex >= 0) consumed.add(prepositionIndex);

  const filters: SearchFilters = {
    brand: overrides.brand ?? explicitBrand ?? model?.brand,
    model: overrides.model ?? model?.model,
    category: overrides.category ?? categoryMatch?.item.category,
    subcategory: overrides.subcategory ?? subcategoryMatch?.item.subcategory,
    variantTerms: overrides.variantTerms ?? variantTerms,
    ptaStatus: overrides.ptaStatus ?? ptaMatch?.item.ptaStatus,
    city: overrides.city ?? cityMatch?.item.city,
    area: overrides.area ?? area,
    minPrice: overrides.minPrice ?? priced.minPrice,
    maxPrice: overrides.maxPrice ?? priced.maxPrice,
  };
  const conflictingBrand = hasConflictingBrands || Boolean(model && filters.brand && model.brand !== filters.brand);
  const searchText = tokens.filter((_, index) => !consumed.has(index)).join(" ");

  return {
    normalizedQuery,
    searchText,
    filters,
    conflictingBrand,
  };
}
