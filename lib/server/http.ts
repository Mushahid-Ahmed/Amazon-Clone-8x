import { createHash } from "node:crypto";
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import { NextRequest, NextResponse } from "next/server";
import type { ZodType } from "zod";

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: unknown,
  ) {
    super(message);
  }
}

export function ok(data: unknown, init?: ResponseInit): NextResponse {
  return NextResponse.json(data, init);
}

export function errorBody(status: number, code: string, message: string, details?: unknown) {
  return NextResponse.json({ error: { code, message, details } }, { status });
}

export function toErrorResponse(error: unknown): NextResponse {
  if (error instanceof ApiError) return errorBody(error.status, error.code, error.message, error.details);
  if (typeof error === "object" && error !== null && (error as { code?: string }).code === "P2002") {
    return errorBody(409, "CONFLICT", "A record with this value already exists.");
  }
  if (typeof error === "object" && error !== null && (error as { code?: string }).code === "P2025") {
    return errorBody(404, "NOT_FOUND", "Record not found.");
  }
  console.error("[api] Unhandled error:", error);
  return errorBody(500, "INTERNAL", "Something went wrong on our side.");
}

type RouteContext = { params: Promise<Record<string, string>> };

export function withApi(
  handler: (req: NextRequest, ctx: RouteContext) => Promise<NextResponse>,
) {
  return async (req: NextRequest, ctx: RouteContext): Promise<NextResponse> => {
    try {
      return await handler(req, ctx);
    } catch (error) {
      return toErrorResponse(error);
    }
  };
}

export async function parseBody<T>(schema: ZodType<T>, req: NextRequest): Promise<T> {
  const maxBytes = 64 * 1024;
  const contentLength = req.headers.get("content-length");
  if (contentLength && /^\d+$/.test(contentLength) && Number(contentLength) > maxBytes) {
    throw new ApiError(413, "PAYLOAD_TOO_LARGE", "Request body exceeds the allowed size.");
  }
  const reader = req.body?.getReader();
  if (!reader) throw new ApiError(400, "BAD_REQUEST", "Request body must not be empty.");
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > maxBytes) {
        try {
          await reader.cancel();
        } catch (error) {
          console.error("[api] Could not cancel oversized request body:", error);
        }
        throw new ApiError(413, "PAYLOAD_TOO_LARGE", "Request body exceeds the allowed size.");
      }
      chunks.push(value);
    }
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(400, "BAD_REQUEST", "Could not read request body.");
  } finally {
    reader.releaseLock();
  }
  let json: unknown;
  try {
    json = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(Buffer.concat(chunks)));
  } catch {
    throw new ApiError(400, "BAD_REQUEST", "Request body must be valid JSON.");
  }
  const result = schema.safeParse(json);
  if (!result.success) {
    throw new ApiError(
      400,
      "VALIDATION_ERROR",
      "Invalid request data.",
      result.error.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message })),
    );
  }
  return result.data;
}

export function parseQuery<T>(schema: ZodType<T>, url: string): T {
  const { searchParams } = new URL(url);
  const params: Record<string, string> = {};
  searchParams.forEach((value, key) => {
    params[key] = value;
  });
  const result = schema.safeParse(params);
  if (!result.success) {
    throw new ApiError(
      400,
      "VALIDATION_ERROR",
      "Invalid query parameters.",
      result.error.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message })),
    );
  }
  return result.data;
}

const distributedLimiters = new Map<string, Ratelimit>();
const buckets = new Map<string, { count: number; resetAt: number }>();

const LOCAL_SUPABASE_URL = "http://127.0.0.1:54321";

function localTestMayUseMemoryLimiter(): boolean {
  return process.env.NODE_ENV === "production"
    && process.env.TEST_TARGET === "local"
    && process.env.LOCAL_SUPABASE_URL === LOCAL_SUPABASE_URL
    && process.env.ALLOW_LOCAL_MEMORY_RATE_LIMIT === "I_CONFIRM_LOCAL_ONLY";
}

type RateLimitClient = {
  limit: (identifier: string) => Promise<{ success: boolean }>;
};

export async function enforceRateLimit(
  limiter: RateLimitClient,
  identifier: string,
): Promise<void> {
  let result: { success: boolean };
  try {
    result = await limiter.limit(identifier);
  } catch {
    throw new ApiError(503, "SHARED_RATE_LIMIT_UNAVAILABLE", "This action is temporarily unavailable.");
  }
  if (!result.success) {
    throw new ApiError(429, "RATE_LIMITED", "Too many requests. Please slow down and try again.");
  }
}

function getDistributedLimiter(limit: number, windowMs: number): Ratelimit | null {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;

  const configKey = `${limit}:${windowMs}`;
  let limiter = distributedLimiters.get(configKey);
  if (!limiter) {
    limiter = new Ratelimit({
      redis: Redis.fromEnv(),
      limiter: Ratelimit.fixedWindow(limit, `${Math.ceil(windowMs / 1000)} s`),
      prefix: "techdrop:rate-limit",
    });
    distributedLimiters.set(configKey, limiter);
  }
  return limiter;
}

export async function rateLimit(key: string, limit: number, windowMs: number): Promise<void> {
  let limiter: Ratelimit | null;
  try {
    limiter = getDistributedLimiter(limit, windowMs);
  } catch {
    throw new ApiError(503, "SHARED_RATE_LIMIT_UNAVAILABLE", "This action is temporarily unavailable.");
  }
  if (limiter) {
    const identifier = createHash("sha256").update(key).digest("hex");
    await enforceRateLimit(limiter, identifier);
    return;
  }

  if (process.env.NODE_ENV === "production" && !localTestMayUseMemoryLimiter()) {
    throw new ApiError(503, "SHARED_RATE_LIMIT_UNAVAILABLE", "This action is temporarily unavailable.");
  }

  const now = Date.now();
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt < now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return;
  }
  bucket.count += 1;
  if (buckets.size > 10_000) {
    for (const [k, v] of buckets) if (v.resetAt < now) buckets.delete(k);
  }
  if (bucket.count > limit) {
    throw new ApiError(429, "RATE_LIMITED", "Too many requests. Please slow down and try again.");
  }
}

export function rateLimitHealthMode(): "distributed" | "memory" | "disabled" {
  if (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) return "distributed";
  return process.env.NODE_ENV !== "production" || localTestMayUseMemoryLimiter()
    ? "memory"
    : "disabled";
}

export async function checkRateLimitStore(): Promise<"distributed" | "memory" | "disabled"> {
  const mode = rateLimitHealthMode();
  if (mode !== "distributed") return mode;
  try {
    await Redis.fromEnv().ping();
    return "distributed";
  } catch {
    return "disabled";
  }
}

export async function rateLimitIp(req: NextRequest, key: string, limit: number, windowMs: number): Promise<void> {
  await rateLimit(`ip:${key}:${clientIp(req)}`, limit, windowMs);
}

export async function rateLimitUser(userId: string, key: string, limit: number, windowMs: number): Promise<void> {
  await rateLimit(`user:${key}:${userId}`, limit, windowMs);
}

export function clientIp(req: NextRequest): string {
  return req.headers.get("x-real-ip")?.trim()
    || req.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
    || "local";
}
