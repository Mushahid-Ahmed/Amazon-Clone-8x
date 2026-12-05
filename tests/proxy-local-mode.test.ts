import assert from "node:assert/strict";
import { test } from "node:test";
import { NextRequest } from "next/server";
import { proxy } from "../proxy";

type Environment = {
  NODE_ENV?: string;
  TEST_TARGET?: string;
  NEXT_PUBLIC_SITE_URL?: string;
  NEXT_PUBLIC_SUPABASE_URL?: string;
};

function setEnvironment(name: keyof Environment, value: string | undefined): void {
  if (value === undefined) Reflect.deleteProperty(process.env, name);
  else Reflect.set(process.env, name, value);
}

function withEnvironment(environment: Environment, run: () => void): void {
  const previous = Object.fromEntries(
    Object.keys(environment).map((name) => [name, process.env[name]]),
  ) as Environment;
  for (const [name, value] of Object.entries(environment)) {
    setEnvironment(name as keyof Environment, value);
  }
  try {
    run();
  } finally {
    for (const name of Object.keys(environment) as (keyof Environment)[]) {
      setEnvironment(name, previous[name]);
    }
  }
}

test("production local mode permits loopback HTTP and omits upgrade-insecure-requests", () => {
  for (const host of ["127.0.0.1", "localhost"]) {
    const siteUrl = `http://${host}:3000`;
    withEnvironment({
      NODE_ENV: "production",
      TEST_TARGET: "local",
      NEXT_PUBLIC_SITE_URL: siteUrl,
      NEXT_PUBLIC_SUPABASE_URL: undefined,
    }, () => {
      const response = proxy(new NextRequest(`${siteUrl}/`));
      assert.equal(response.headers.get("Content-Security-Policy")?.includes("upgrade-insecure-requests"), false);
    });
  }
});

test("production mode rejects HTTP origins unless they are an explicitly local test target", () => {
  const nonLoopbackUrl = "http://example.test";
  withEnvironment({
    NODE_ENV: "production",
    TEST_TARGET: "local",
    NEXT_PUBLIC_SITE_URL: nonLoopbackUrl,
    NEXT_PUBLIC_SUPABASE_URL: undefined,
  }, () => {
    assert.throws(
      () => proxy(new NextRequest(`${nonLoopbackUrl}/`)),
      /NEXT_PUBLIC_SITE_URL must use HTTPS in production/,
    );
  });

  withEnvironment({
    NODE_ENV: "production",
    TEST_TARGET: undefined,
    NEXT_PUBLIC_SITE_URL: "http://localhost:3000",
    NEXT_PUBLIC_SUPABASE_URL: undefined,
  }, () => {
    assert.throws(
      () => proxy(new NextRequest("http://localhost:3000/")),
      /NEXT_PUBLIC_SITE_URL must use HTTPS in production/,
    );
  });
});

test("production HTTPS keeps the upgrade directive", () => {
  withEnvironment({
    NODE_ENV: "production",
    TEST_TARGET: undefined,
    NEXT_PUBLIC_SITE_URL: "https://market.example",
    NEXT_PUBLIC_SUPABASE_URL: undefined,
  }, () => {
    const response = proxy(new NextRequest("https://market.example/"));
    assert.equal(response.headers.get("Content-Security-Policy")?.includes("upgrade-insecure-requests"), true);
  });
});
