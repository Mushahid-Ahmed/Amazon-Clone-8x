import assert from "node:assert/strict";
import { test } from "node:test";
import { NextRequest } from "next/server";
import { GET as getHealth } from "../app/api/health/route";
import { GET as getListings } from "../app/api/listings/route";
import { ApiError, enforceRateLimit } from "../lib/server/http";

function setEnvironment(name: string, value: string | undefined): void {
  if (value === undefined) Reflect.deleteProperty(process.env, name);
  else Reflect.set(process.env, name, value);
}

test("the distributed limiter allows its configured requests and rejects the next one", async () => {
  let attempts = 0;
  const mockedRateLimit = {
    limit: async () => ({ success: ++attempts <= 2 }),
  };

  await enforceRateLimit(mockedRateLimit, "test-key");
  await enforceRateLimit(mockedRateLimit, "test-key");
  await assert.rejects(
    enforceRateLimit(mockedRateLimit, "test-key"),
    (error: unknown) => error instanceof ApiError && error.status === 429 && error.code === "RATE_LIMITED",
  );
  assert.equal(attempts, 3);
});

test("health reports degraded when Supabase and distributed rate limiting are unavailable", async () => {
  const previous = {
    nodeEnv: process.env.NODE_ENV,
    supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL,
    supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    redisUrl: process.env.UPSTASH_REDIS_REST_URL,
    redisToken: process.env.UPSTASH_REDIS_REST_TOKEN,
  };
  setEnvironment("NODE_ENV", "production");
  setEnvironment("NEXT_PUBLIC_SUPABASE_URL", undefined);
  setEnvironment("NEXT_PUBLIC_SUPABASE_ANON_KEY", undefined);
  setEnvironment("UPSTASH_REDIS_REST_URL", undefined);
  setEnvironment("UPSTASH_REDIS_REST_TOKEN", undefined);
  try {
    const response = await getHealth();
    assert.equal(response.status, 503);
    assert.deepEqual(await response.json(), {
      status: "degraded",
      database: "unknown",
      rateLimit: "disabled",
      storage: "unknown",
    });
  } finally {
    setEnvironment("NODE_ENV", previous.nodeEnv);
    setEnvironment("NEXT_PUBLIC_SUPABASE_URL", previous.supabaseUrl);
    setEnvironment("NEXT_PUBLIC_SUPABASE_ANON_KEY", previous.supabaseAnonKey);
    setEnvironment("UPSTASH_REDIS_REST_URL", previous.redisUrl);
    setEnvironment("UPSTASH_REDIS_REST_TOKEN", previous.redisToken);
  }
});

test("the distributed limiter fails closed when its store rejects the request", async () => {
  const mockedRateLimit = { limit: async () => { throw new Error("offline"); } };

  await assert.rejects(
    enforceRateLimit(mockedRateLimit, "test-key"),
    (error: unknown) => error instanceof ApiError
      && error.status === 503
      && error.code === "SHARED_RATE_LIMIT_UNAVAILABLE",
  );
});

test("a production route returns 503 when shared rate limiting is not configured", async () => {
  const previous = {
    nodeEnv: process.env.NODE_ENV,
    testTarget: process.env.TEST_TARGET,
    supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL,
    supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    redisUrl: process.env.UPSTASH_REDIS_REST_URL,
    redisToken: process.env.UPSTASH_REDIS_REST_TOKEN,
  };
  setEnvironment("NODE_ENV", "production");
  setEnvironment("TEST_TARGET", undefined);
  setEnvironment("NEXT_PUBLIC_SUPABASE_URL", "http://127.0.0.1:54321");
  setEnvironment("NEXT_PUBLIC_SUPABASE_ANON_KEY", "local-unit-test-key");
  setEnvironment("UPSTASH_REDIS_REST_URL", undefined);
  setEnvironment("UPSTASH_REDIS_REST_TOKEN", undefined);
  try {
    const response = await getListings(new NextRequest("http://127.0.0.1:3000/api/listings"), {
      params: Promise.resolve({}),
    });
    assert.equal(response.status, 503);
    assert.deepEqual(await response.json(), {
      error: {
        code: "SHARED_RATE_LIMIT_UNAVAILABLE",
        message: "This action is temporarily unavailable.",
      },
    });
  } finally {
    setEnvironment("NODE_ENV", previous.nodeEnv);
    setEnvironment("TEST_TARGET", previous.testTarget);
    setEnvironment("NEXT_PUBLIC_SUPABASE_URL", previous.supabaseUrl);
    setEnvironment("NEXT_PUBLIC_SUPABASE_ANON_KEY", previous.supabaseAnonKey);
    setEnvironment("UPSTASH_REDIS_REST_URL", previous.redisUrl);
    setEnvironment("UPSTASH_REDIS_REST_TOKEN", previous.redisToken);
  }
});
