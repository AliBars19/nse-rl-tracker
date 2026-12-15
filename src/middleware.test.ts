import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { config, middleware } from "./middleware";

type CookieAdapter = {
  setAll: (toSet: { name: string; value: string; options: object }[], headers?: Record<string, string>) => void;
};

const getClaims = vi.hoisted(() => vi.fn());
const createServerClient = vi.hoisted(() => vi.fn());
vi.mock("@supabase/ssr", () => ({ createServerClient }));

const request = (cookie?: string) =>
  new NextRequest("https://city.test/spring-26/champions", cookie ? { headers: { cookie } } : undefined);

describe("session refresh", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://project.supabase.test");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "publishable");
    getClaims.mockReset();
    createServerClient.mockReset();
    // Stands in for Supabase rotating an expiring session while it reads the claims.
    createServerClient.mockImplementation((_url: string, _key: string, { cookies }: { cookies: CookieAdapter }) => ({
      auth: {
        getClaims: getClaims.mockImplementation(async () => {
          cookies.setAll([{ name: "sb-token", value: "rotated", options: { path: "/" } }], { "cache-control": "no-store" });
        }),
      },
    }));
  });
  afterEach(() => vi.unstubAllEnvs());

  it("does nothing without Supabase configured", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    await middleware(request("sb-token=old"));
    expect(createServerClient).not.toHaveBeenCalled();
  });

  it("skips visitors who carry no auth cookie", async () => {
    await middleware(request("theme=dark"));
    expect(createServerClient).not.toHaveBeenCalled();
  });

  it("sends rotated cookies to both the page and the browser", async () => {
    const req = request("sb-token=old");
    const res = await middleware(req);
    expect(getClaims).toHaveBeenCalledOnce();
    expect(req.cookies.get("sb-token")?.value).toBe("rotated");
    expect(res.cookies.get("sb-token")?.value).toBe("rotated");
    expect(res.headers.get("cache-control")).toBe("no-store");
  });

  it("accepts the older anon key name", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "anon");
    await middleware(request("sb-token=old"));
    expect(createServerClient).toHaveBeenCalledWith("https://project.supabase.test", "anon", expect.anything());
  });

  it("runs on pages and API routes but not on static files", () => {
    const matches = (url: string) => unstable_doesMiddlewareMatch({ config, url });
    expect(matches("/admin")).toBe(true);
    expect(matches("/api/admin/replays/upload")).toBe(true);
    expect(matches("/_next/static/chunk.js")).toBe(false);
    expect(matches("/icon.svg")).toBe(false);
    expect(matches("/socials/assets/brand/city-esports-banner.png")).toBe(false);
  });
});
