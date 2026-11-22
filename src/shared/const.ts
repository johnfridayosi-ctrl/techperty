export const COOKIE_NAME = "app_session_id";
export const ONE_YEAR_MS = 1000 * 60 * 60 * 24 * 365;
export const AXIOS_TIMEOUT_MS = 30_000;
export const UNAUTHED_ERR_MSG = "Please login (10001)";
export const NOT_ADMIN_ERR_MSG = "You do not have required permission (10002)";

export const OAUTH_STATE_COOKIE = "__Host-oauth_state";

export type OAuthState = { redirectUri: string; nonce?: string };

export const encodeOAuthState = (state: OAuthState): string => {
  if (typeof btoa !== "undefined") return btoa(JSON.stringify(state));
  return Buffer.from(JSON.stringify(state)).toString("base64");
};

export const decodeOAuthState = (state: string): OAuthState => {
  let decoded: string;
  try {
    if (typeof atob !== "undefined") decoded = atob(state);
    else decoded = Buffer.from(state, "base64").toString("utf8");
  } catch {
    return { redirectUri: "" };
  }
  try {
    const parsed = JSON.parse(decoded);
    if (parsed && typeof parsed.redirectUri === "string") return parsed;
  } catch {}
  return { redirectUri: decoded };
};
