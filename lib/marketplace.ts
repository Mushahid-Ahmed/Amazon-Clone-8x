export const LISTING_CATEGORIES = [
  "Phones",
  "Laptops",
  "Tablets",
  "Gaming",
  "Cameras",
  "Audio",
  "TVs & Monitors",
  "PC Components",
  "Accessories",
  "Wearables",
  "Networking",
  "Storage",
] as const;

export const PAKISTAN_CITIES = [
  "Karachi",
  "Lahore",
  "Islamabad",
  "Rawalpindi",
  "Faisalabad",
  "Multan",
  "Peshawar",
  "Quetta",
  "Sialkot",
  "Hyderabad",
] as const;

export const CONDITIONS = ["New", "Like new", "Good", "Fair", "For parts"] as const;

export const PTA_STATUSES = ["PTA approved", "Non-PTA", "Unknown", "Not applicable"] as const;

export const CATEGORY_SUBCATEGORIES = {
  Phones: ["Smartphone", "Feature phone"],
  Laptops: ["Laptop"],
  Tablets: ["Tablet"],
  Gaming: ["Console", "Controller", "Game"],
  Cameras: ["Camera", "Lens"],
  Audio: ["Headphones", "Earbuds", "Speakers", "Microphone"],
  "TVs & Monitors": ["Monitor", "Television"],
  "PC Components": ["Graphics card", "Processor", "Memory", "Motherboard", "Power supply", "PC case", "Cooling"],
  Accessories: ["Keyboard", "Mouse", "Dock", "Charger", "Cable", "Stand", "Phone case", "Other"],
  Wearables: ["Smartwatch", "Fitness band"],
  Networking: ["Router", "Switch", "Access point", "Network adapter"],
  Storage: ["SSD", "HDD", "USB drive", "Memory card"],
} as const satisfies Record<(typeof LISTING_CATEGORIES)[number], readonly string[]>;

export const LISTING_SUBCATEGORIES = [
  "Smartphone", "Feature phone", "Laptop", "Tablet", "Console", "Controller", "Game",
  "Camera", "Lens", "Headphones", "Earbuds", "Speakers", "Microphone", "Monitor",
  "Television", "Graphics card", "Processor", "Memory", "Motherboard", "Power supply",
  "PC case", "Cooling", "Keyboard", "Mouse", "Dock", "Charger", "Cable", "Stand",
  "Phone case", "Other", "Smartwatch", "Fitness band", "Router", "Switch",
  "Access point", "Network adapter", "SSD", "HDD", "USB drive", "Memory card",
] as const;

export type ListingCategory = (typeof LISTING_CATEGORIES)[number];
export type ListingSubcategory = (typeof LISTING_SUBCATEGORIES)[number];

export function isSubcategoryForCategory(category: ListingCategory, subcategory: string): subcategory is ListingSubcategory {
  return CATEGORY_SUBCATEGORIES[category].some((item) => item === subcategory);
}

export interface ListingSummary {
  id: string;
  title: string;
  brand: string;
  model: string;
  category: ListingCategory;
  subcategory: ListingSubcategory;
  variant: string | null;
  condition: (typeof CONDITIONS)[number];
  price_pkr: number;
  city: string;
  area: string;
  pta_status: (typeof PTA_STATUSES)[number];
  images: string[];
  status: "draft" | "pending_review" | "active" | "sold" | "removed" | "expired";
  created_at: string;
}

export interface Listing extends ListingSummary {
  imei_last_four: string | null;
  seller_notes: string;
}

export function formatPkr(amount: number): string {
  return new Intl.NumberFormat("en-PK", {
    style: "currency",
    currency: "PKR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function getListingImageUrl(path: string): string {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!url) return "";
  const encodedPath = path.split("/").map(encodeURIComponent).join("/");
  return `${url.replace(/\/$/, "")}/storage/v1/object/public/listing-images/${encodedPath}`;
}
