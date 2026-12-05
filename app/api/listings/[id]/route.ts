import { z } from "zod";
import { isSubcategoryForCategory, LISTING_CATEGORIES, CONDITIONS, PTA_STATUSES, PAKISTAN_CITIES } from "../../../../lib/marketplace";
import { ApiError, ok, parseBody, rateLimitUser, withApi } from "../../../../lib/server/http";
import { requireVerifiedPhoneUser } from "../../../../lib/supabase/auth";
import { hasSupabaseConfig } from "../../../../lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = withApi(async (_request, context) => {
  if (!hasSupabaseConfig()) throw new ApiError(503, "MARKETPLACE_NOT_CONFIGURED", "Listing edits are unavailable until Supabase is configured.");
  const { supabase, user } = await requireVerifiedPhoneUser();
  await rateLimitUser(user.id, "listing-update", 30, 60 * 60_000);
  const { id } = await context.params;
  const { data, error } = await supabase
    .from("listings")
    .select("id,title,brand,model,category,subcategory,variant,condition,price_pkr,city,area,pta_status,imei_last_four,seller_notes,images,status")
    .eq("id", id)
    .eq("seller_id", user.id)
    .maybeSingle();
  if (error) throw new ApiError(502, "LISTING_UNAVAILABLE", "Could not load your listing.");
  if (!data) throw new ApiError(404, "NOT_FOUND", "Listing not found.");
  return ok({ listing: data });
});

const updateSchema = z.object({
  brand: z.string().trim().min(1).max(80).optional(),
  model: z.string().trim().min(1).max(120).optional(),
  category: z.enum(LISTING_CATEGORIES).optional(),
  subcategory: z.string().trim().min(1).max(40).optional(),
  variant: z.string().trim().max(120).nullable().optional(),
  condition: z.enum(CONDITIONS).optional(),
  price_pkr: z.number().int().min(1).max(1_000_000_000).optional(),
  city: z.enum(PAKISTAN_CITIES).optional(),
  area: z.string().trim().min(1).max(100).optional(),
  pta_status: z.enum(PTA_STATUSES).optional(),
  imei_last_four: z.string().regex(/^\d{4}$/).nullable().optional(),
  seller_notes: z.string().trim().max(4000).optional(),
  status: z.enum(["sold", "removed"]).optional(),
}).strict().refine((value) => Object.keys(value).length > 0, "Provide at least one field to update.");

export const PATCH = withApi(async (request, context) => {
  if (!hasSupabaseConfig()) throw new ApiError(503, "MARKETPLACE_NOT_CONFIGURED", "Listing edits are unavailable until Supabase is configured.");
  const { supabase, user } = await requireVerifiedPhoneUser();
  await rateLimitUser(user.id, "listing-update", 30, 60 * 60_000);
  const { id } = await context.params;
  const input = await parseBody(updateSchema, request);
  const { data: current, error: readError } = await supabase
    .from("listings")
    .select("id,brand,model,variant,category,subcategory")
    .eq("id", id)
    .eq("seller_id", user.id)
    .maybeSingle();
  if (readError) throw new ApiError(502, "LISTING_UNAVAILABLE", "Could not load your listing.");
  if (!current) throw new ApiError(404, "NOT_FOUND", "Listing not found.");
  if (input.category && input.category !== "Phones" && input.imei_last_four) {
    throw new ApiError(400, "VALIDATION_ERROR", "IMEI details are only accepted for phones.");
  }

  const update = { ...input } as Record<string, unknown>;
  if (!input.status) update.status = "pending_review";
  const brand = input.brand ?? current.brand;
  const model = input.model ?? current.model;
  const variant = input.variant === undefined ? current.variant : input.variant;
  const category = input.category ?? current.category;
  const subcategory = input.subcategory ?? current.subcategory;
  if (!isSubcategoryForCategory(category, subcategory)) {
    throw new ApiError(400, "VALIDATION_ERROR", "Select a device type that matches the category.");
  }
  update.subcategory = subcategory;
  if (category === "Phones" && input.category !== undefined && input.category !== current.category && !input.pta_status) {
    throw new ApiError(400, "VALIDATION_ERROR", "Select the phone's PTA status.");
  }
  if (category === "Phones" && input.pta_status === "Not applicable") {
    throw new ApiError(400, "VALIDATION_ERROR", "Select the phone's PTA status.");
  }
  if (input.brand !== undefined || input.model !== undefined || input.variant !== undefined) {
    update.title = `${brand} ${model}${variant ? ` ${variant}` : ""}`;
  }
  if (category !== "Phones") {
    update.pta_status = "Not applicable";
    update.imei_last_four = null;
  }
  const { data, error } = await supabase
    .from("listings")
    .update(update)
    .eq("id", id)
    .eq("seller_id", user.id)
    .select("id,title,status")
    .maybeSingle();
  if (error) throw new ApiError(400, "LISTING_UPDATE_FAILED", "The listing could not be updated.");
  if (!data) throw new ApiError(404, "NOT_FOUND", "Listing not found or cannot be edited.");
  return ok({ listing: data });
});

export const DELETE = withApi(async (_request, context) => {
  if (!hasSupabaseConfig()) throw new ApiError(503, "MARKETPLACE_NOT_CONFIGURED", "Listing removal is unavailable until Supabase is configured.");
  const { supabase, user } = await requireVerifiedPhoneUser();
  await rateLimitUser(user.id, "listing-update", 30, 60 * 60_000);
  const { id } = await context.params;
  const { data, error } = await supabase
    .from("listings")
    .update({ status: "removed" })
    .eq("id", id)
    .eq("seller_id", user.id)
    .select("id")
    .maybeSingle();
  if (error) throw new ApiError(400, "LISTING_REMOVE_FAILED", "The listing could not be removed.");
  if (!data) throw new ApiError(404, "NOT_FOUND", "Listing not found or cannot be removed.");
  return ok({ removed: true });
});
