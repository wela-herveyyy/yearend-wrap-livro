import crypto from "node:crypto";

export const FRAPPE_SITE_URL = (
  process.env.FRAPPE_SITE_URL || "https://erp.livro.systems"
).replace(/\/+$/, "");

export const FRAPPE_OAUTH_CLIENT_ID =
  process.env.FRAPPE_OAUTH_CLIENT_ID?.trim() || "7n9k0fmlsp";

export const FRAPPE_OAUTH_REDIRECT_URI =
  process.env.FRAPPE_OAUTH_REDIRECT_URI?.trim() ||
  `${FRAPPE_SITE_URL}/erp-link-complete`;

export const FRAPPE_OAUTH_SCOPE =
  process.env.FRAPPE_OAUTH_SCOPE?.trim() || "all openid";

export const SESSION_COOKIE_NAME = "livro_access_token";
export const PKCE_COOKIE_NAME = "livro_oauth_pkce";

export class FrappeError extends Error {
  status: number;
  constructor(message: string, status = 500) {
    super(message);
    this.name = "FrappeError";
    this.status = status;
  }
}

export function createPkcePair(): {
  state: string;
  codeVerifier: string;
  codeChallenge: string;
} {
  const state = crypto.randomBytes(24).toString("base64url");
  const codeVerifier = crypto.randomBytes(32).toString("base64url");
  const codeChallenge = crypto
    .createHash("sha256")
    .update(codeVerifier)
    .digest("base64url");
  return { state, codeVerifier, codeChallenge };
}

export function buildPkceAuthorizeUrl(
  state: string,
  codeChallenge: string
): string {
  const params = new URLSearchParams({
    response_type: "code",
    client_id: FRAPPE_OAUTH_CLIENT_ID,
    redirect_uri: FRAPPE_OAUTH_REDIRECT_URI,
    scope: FRAPPE_OAUTH_SCOPE,
    state,
    code_challenge: codeChallenge,
    code_challenge_method: "S256",
  });

  return `${FRAPPE_SITE_URL}/api/method/frappe.integrations.oauth2.authorize?${params.toString()}`;
}

export function parseOAuthCallbackInput(
  raw: string
): { code: string; state: string | null } | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const urlMatch = trimmed.match(/https?:\/\/\S+/i);
  if (urlMatch) {
    try {
      const parsed = new URL(urlMatch[0]);
      const code = parsed.searchParams.get("code")?.trim() || "";
      const state = parsed.searchParams.get("state")?.trim() || null;
      return code ? { code, state } : null;
    } catch {
      return null;
    }
  }

  if (trimmed.startsWith("?") || trimmed.includes("code=")) {
    const params = new URLSearchParams(trimmed.replace(/^\?/, ""));
    const code = params.get("code")?.trim() || "";
    const state = params.get("state")?.trim() || null;
    return code ? { code, state } : null;
  }

  return null;
}

export async function frappeExchangePkceCode(
  code: string,
  codeVerifier: string
): Promise<{ access_token: string; expires_in: number }> {
  const body = new URLSearchParams({
    grant_type: "authorization_code",
    code,
    redirect_uri: FRAPPE_OAUTH_REDIRECT_URI,
    client_id: FRAPPE_OAUTH_CLIENT_ID,
    code_verifier: codeVerifier,
  });

  const clientSecret = process.env.FRAPPE_OAUTH_CLIENT_SECRET?.trim();
  if (clientSecret) {
    body.set("client_secret", clientSecret);
  }

  const res = await fetch(
    `${FRAPPE_SITE_URL}/api/method/frappe.integrations.oauth2.get_token`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Accept: "application/json",
      },
      body: body.toString(),
      cache: "no-store",
    }
  );

  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;

  if (!res.ok) {
    const msg =
      (typeof data.error_description === "string" && data.error_description) ||
      (typeof data.message === "string" && data.message) ||
      "Failed to exchange authorization code. Tap step 1 to get a fresh link.";
    throw new FrappeError(msg, res.status);
  }

  if (typeof data.access_token !== "string" || !data.access_token) {
    throw new FrappeError(
      "Frappe OAuth token response did not include an access_token.",
      502
    );
  }

  return {
    access_token: data.access_token,
    expires_in:
      typeof data.expires_in === "number" && data.expires_in > 0
        ? data.expires_in
        : 3600,
  };
}

export function frappeAuthHeaders(token: string): Record<string, string> {
  return {
    Authorization: `Bearer ${token}`,
  };
}

export async function frappeGetLoggedUser(token: string): Promise<string> {
  const res = await fetch(
    `${FRAPPE_SITE_URL}/api/method/frappe.auth.get_logged_user`,
    {
      method: "GET",
      headers: {
        ...frappeAuthHeaders(token),
        Accept: "application/json",
      },
      cache: "no-store",
    }
  );

  if (!res.ok) {
    throw new FrappeError("Session expired", res.status);
  }

  const data = (await res.json()) as { message?: string };
  if (!data.message || data.message === "Guest") {
    throw new FrappeError("Not authenticated", 401);
  }
  return data.message;
}

export async function frappeLogout(token: string): Promise<void> {
  try {
    const body = new URLSearchParams({
      token,
      client_id: FRAPPE_OAUTH_CLIENT_ID,
    });
    const clientSecret = process.env.FRAPPE_OAUTH_CLIENT_SECRET?.trim();
    if (clientSecret) {
      body.set("client_secret", clientSecret);
    }

    await fetch(
      `${FRAPPE_SITE_URL}/api/method/frappe.integrations.oauth2.revoke_token`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          Accept: "application/json",
        },
        body: body.toString(),
        cache: "no-store",
      }
    );
  } catch {
    // Best-effort remote token revocation
  }
}

export interface FrappeListOptions {
  fields: string[];
  filters?: unknown[];
  or_filters?: unknown[];
  limit_page_length?: number;
  limit_start?: number;
  order_by?: string;
}

export async function frappeGetList<T = Record<string, unknown>>(
  doctype: string,
  opts: FrappeListOptions,
  token: string
): Promise<T[]> {
  const params = new URLSearchParams();
  params.set("fields", JSON.stringify(opts.fields));
  if (opts.filters && opts.filters.length > 0) {
    params.set("filters", JSON.stringify(opts.filters));
  }
  if (opts.or_filters && opts.or_filters.length > 0) {
    params.set("or_filters", JSON.stringify(opts.or_filters));
  }
  params.set("limit_page_length", String(opts.limit_page_length ?? 500));
  if (opts.limit_start) {
    params.set("limit_start", String(opts.limit_start));
  }
  if (opts.order_by) {
    params.set("order_by", opts.order_by);
  }

  const res = await fetch(
    `${FRAPPE_SITE_URL}/api/resource/${encodeURIComponent(doctype)}?${params.toString()}`,
    {
      method: "GET",
      headers: {
        ...frappeAuthHeaders(token),
        Accept: "application/json",
      },
      cache: "no-store",
    }
  );

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new FrappeError(
      `Failed fetching ${doctype} (${res.status}): ${errText.slice(0, 160)}`,
      res.status
    );
  }

  const json = (await res.json()) as { data?: T[] };
  return Array.isArray(json.data) ? json.data : [];
}
