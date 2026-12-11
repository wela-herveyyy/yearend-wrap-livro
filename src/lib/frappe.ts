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

export function sanitizeSid(raw: string): string | null {
  let value = raw.trim();
  if (/^sid=/i.test(value)) {
    value = value.slice(4);
  }
  const semiIndex = value.indexOf(";");
  if (semiIndex !== -1) {
    value = value.slice(0, semiIndex);
  }
  value = value.trim();
  if (!value || value.toLowerCase() === "guest") {
    return null;
  }
  return value;
}

export function frappeCookieHeader(sid: string): Record<string, string> {
  return {
    Cookie: `sid=${encodeURIComponent(sid)}`,
  };
}

export async function frappeGetLoggedUser(sid: string): Promise<string> {
  const res = await fetch(
    `${FRAPPE_SITE_URL}/api/method/frappe.auth.get_logged_user`,
    {
      method: "GET",
      headers: {
        ...frappeCookieHeader(sid),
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
        ...frappeCookieHeader(sid),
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
