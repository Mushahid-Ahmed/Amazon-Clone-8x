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

export interface Listing {
  id: string;
  title: string;
  brand: string;
  model: string;
  category: (typeof LISTING_CATEGORIES)[number];
  variant: string | null;
  condition: (typeof CONDITIONS)[number];
  price_pkr: number;
  city: string;
  area: string;
  pta_status: (typeof PTA_STATUSES)[number];
  imei_last_four: string | null;
  seller_notes: string;
  images: string[];
  status: "draft" | "pending_review" | "active" | "sold" | "removed" | "expired";
  created_at: string;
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
