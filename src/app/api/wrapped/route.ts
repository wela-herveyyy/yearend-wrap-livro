import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  FrappeError,
  frappeGetLoggedUser,
  SESSION_COOKIE_NAME,
} from "@/lib/frappe";
import { fetchAndBuildWrapped } from "@/lib/wrapped-aggregator";
import { getCachedWrapped, setCachedWrapped } from "@/lib/wrapped-cache";

export async function GET(req: Request) {
  const cookieStore = await cookies();
  const sid =
    cookieStore.get(SESSION_COOKIE_NAME)?.value ||
    cookieStore.get("sid")?.value;

  if (!sid) {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401 }
    );
  }

  const url = new URL(req.url);
  const rawYear = Number(url.searchParams.get("year") || new Date().getFullYear());
  const year =
    Number.isInteger(rawYear) && rawYear >= 2020 && rawYear <= 2030
      ? rawYear
      : new Date().getFullYear();
  const forceRefresh = url.searchParams.get("refresh") === "1";

  try {
    const userEmail = await frappeGetLoggedUser(sid);
    if (!forceRefresh) {
      const cached = getCachedWrapped(userEmail, year);
      if (cached) {
        return NextResponse.json(cached);
      }
    }

    const report = await fetchAndBuildWrapped(sid, userEmail, year);
    setCachedWrapped(userEmail, year, report);
    return NextResponse.json(report);
  } catch (err) {
    if (err instanceof FrappeError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Failed to build Livro Wrapped from erp.livro.systems." },
      { status: 500 }
    );
  }
}
