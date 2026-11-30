/** The Worker's limits on a request's text, counted after trimming. */
export const FEATURE_REQUEST_MIN = 3;
export const FEATURE_REQUEST_MAX = 1000;

export interface FeatureRequest {
  text: string;
  pro: boolean;
  platform: "ios" | "android";
  locale: string;
  appVersion: string;
}

/** sent: 202. invalid: 400 (too short, too long, only a link). rateLimited: 429. failed: anything else. */
export type FeatureRequestResult = "sent" | "invalid" | "rateLimited" | "failed";

const TIMEOUT_MS = 15_000;

export function canSendFeatureRequest(text: string): boolean {
  const length = text.trim().length;
  return length >= FEATURE_REQUEST_MIN && length <= FEATURE_REQUEST_MAX;
}

/** Exactly what the Worker takes, and nothing that identifies the sender. */
export function featureRequestBody(request: FeatureRequest) {
  return {
    app: "paycheck-planner",
    text: request.text.trim(),
    pro: request.pro,
    platform: request.platform,
    locale: request.locale,
    appVersion: request.appVersion,
  };
}

export function featureRequestResult(status: number): FeatureRequestResult {
  if (status === 202) return "sent";
  if (status === 400) return "invalid";
  if (status === 429) return "rateLimited";
  return "failed";
}

/** Posts to `<baseUrl>/v1/feature-requests`; never throws. */
export async function postFeatureRequest(
  baseUrl: string,
  request: FeatureRequest,
  fetchImpl: typeof fetch = fetch
): Promise<FeatureRequestResult> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetchImpl(`${baseUrl}/v1/feature-requests`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(featureRequestBody(request)),
      signal: controller.signal,
    });
    return featureRequestResult(response.status);
  } catch {
    return "failed";
  } finally {
    clearTimeout(timeout);
  }
}
