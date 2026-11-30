import { expect, test } from "bun:test";

import {
  canSendFeatureRequest,
  featureRequestBody,
  postFeatureRequest,
  type FeatureRequest,
} from "@/utils/featureRequest";

const REQUEST: FeatureRequest = {
  text: "  Show a yearly total  ",
  pro: true,
  platform: "ios",
  locale: "en-US",
  appVersion: "1.2.0",
};

function respond(status: number) {
  const calls: { url: string; init: RequestInit }[] = [];
  const fetchImpl = (async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    return new Response(status === 202 ? '{"status":"queued"}' : "{}", { status });
  }) as unknown as typeof fetch;
  return { calls, fetchImpl };
}

test("posts only the Worker's fields, with the text trimmed", async () => {
  const { calls, fetchImpl } = respond(202);
  await postFeatureRequest("http://localhost:8787", REQUEST, fetchImpl);
  expect(calls).toHaveLength(1);
  expect(calls[0].url).toBe("http://localhost:8787/v1/feature-requests");
  expect(calls[0].init.method).toBe("POST");
  expect(calls[0].init.headers).toEqual({ "content-type": "application/json" });
  expect(JSON.parse(calls[0].init.body as string)).toEqual({
    app: "paycheck-planner",
    text: "Show a yearly total",
    pro: true,
    platform: "ios",
    locale: "en-US",
    appVersion: "1.2.0",
  });
});

test("drops anything else on the request", () => {
  const body = featureRequestBody({ ...REQUEST, installId: "x", email: "a@b.c" } as FeatureRequest);
  expect(Object.keys(body).sort()).toEqual(["app", "appVersion", "locale", "platform", "pro", "text"]);
});

test.each([
  [202, "sent"],
  [400, "invalid"],
  [429, "rateLimited"],
  [500, "failed"],
  [404, "failed"],
] as const)("%d maps to %s", async (status, result) => {
  expect(await postFeatureRequest("http://x", REQUEST, respond(status).fetchImpl)).toBe(result);
});

test("a network failure maps to failed", async () => {
  const fetchImpl = (async () => {
    throw new TypeError("Network request failed");
  }) as unknown as typeof fetch;
  expect(await postFeatureRequest("http://x", REQUEST, fetchImpl)).toBe("failed");
});

test("Send needs 3 to 1000 characters after trimming", () => {
  expect(canSendFeatureRequest("ab")).toBe(false);
  expect(canSendFeatureRequest("  ab   ")).toBe(false);
  expect(canSendFeatureRequest("abc")).toBe(true);
  expect(canSendFeatureRequest("a".repeat(1000))).toBe(true);
  expect(canSendFeatureRequest("a".repeat(1001))).toBe(false);
});
