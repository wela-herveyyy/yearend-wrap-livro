export const FRAPPE_SITE_URL = (
  process.env.FRAPPE_SITE_URL || "https://erp.livro.systems"
).replace(/\/+$/, "");

export const SESSION_COOKIE_NAME = "livro_sid";

export class FrappeError extends Error {
  status: number;
  constructor(message: string, status = 500) {
    super(message);
    this.name = "FrappeError";
    this.status = status;
  }
}

/**
 * Extracts Frappe's `sid` session cookie from Set-Cookie headers,
 * ignoring unauthenticated `sid=Guest`.
 */
export function extractSidFromSetCookie(headers: Headers): string | null {
  const cookieLines: string[] =
    typeof headers.getSetCookie === "function"
      ? headers.getSetCookie()
      : (headers.get("set-cookie") || "").split(/,(?=[^;]+=[^;]+)/);

  for (const line of cookieLines) {
    const match = line.match(/(?:^|;\s*)sid=([^;]+)/i);
    if (match && match[1] && match[1] !== "Guest") {
      return decodeURIComponent(match[1]);
    }
  }
  return null;
}

export type FrappeLoginResult =
  | {
      requiresOtp: true;
      tmp_id: string;
      prompt: string;
    }
  | {
      requiresOtp: false;
      sid: string;
      full_name: string;
      user: string;
    };

export async function frappeLogin(
  usr: string,
  pwd: string
): Promise<FrappeLoginResult> {
  const body = new URLSearchParams({ usr, pwd });
  const res = await fetch(`${FRAPPE_SITE_URL}/api/method/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Accept: "application/json",
    },
    body: body.toString(),
    cache: "no-store",
  });

  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;

  if (!res.ok) {
    const msg =
      (typeof data.message === "string" && data.message) ||
      "Invalid email or password.";
    throw new FrappeError(msg, res.status);
  }

  // Frappe 2FA / OTP challenge response
  if (data.verification && typeof data.tmp_id === "string") {
    const verification = data.verification as Record<string, unknown>;
    return {
      requiresOtp: true,
      tmp_id: data.tmp_id,
      prompt:
        (typeof verification.prompt === "string" && verification.prompt) ||
        "Enter the 6-digit verification code from your authenticator or email.",
    };
  }

  const sid = extractSidFromSetCookie(res.headers);
  if (!sid) {
    throw new FrappeError(
      "Frappe login succeeded but did not return a valid session cookie.",
      502
    );
  }

  return {
    requiresOtp: false,
    sid,
    full_name:
      (typeof data.full_name === "string" && data.full_name) || usr,
    user: usr,
  };
}

export async function frappeVerifyOtp(
  tmp_id: string,
  otp: string
): Promise<{ sid: string; full_name: string }> {
  const body = new URLSearchParams({
    cmd: "login",
    tmp_id,
    otp,
  });

  const res = await fetch(`${FRAPPE_SITE_URL}/api/method/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Accept: "application/json",
    },
    body: body.toString(),
    cache: "no-store",
  });

  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;

  if (!res.ok) {
    const msg =
      (typeof data.message === "string" && data.message) ||
      "Invalid or expired OTP code.";
    throw new FrappeError(msg, res.status);
  }

  const sid = extractSidFromSetCookie(res.headers);
  if (!sid) {
    throw new FrappeError("Verification failed: missing session cookie.", 401);
  }

  return {
    sid,
    full_name:
      (typeof data.full_name === "string" && data.full_name) || "Livro Member",
  };
}

export async function frappeGetLoggedUser(sid: string): Promise<string> {
  const res = await fetch(
    `${FRAPPE_SITE_URL}/api/method/frappe.auth.get_logged_user`,
    {
      method: "GET",
      headers: {
        Cookie: `sid=${encodeURIComponent(sid)}`,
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

export async function frappeLogout(sid: string): Promise<void> {
  try {
    await fetch(`${FRAPPE_SITE_URL}/api/method/logout`, {
      method: "POST",
      headers: {
        Cookie: `sid=${encodeURIComponent(sid)}`,
        Accept: "application/json",
      },
      cache: "no-store",
    });
  } catch {
    // Best-effort remote logout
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
  sid: string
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
        Cookie: `sid=${encodeURIComponent(sid)}`,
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
