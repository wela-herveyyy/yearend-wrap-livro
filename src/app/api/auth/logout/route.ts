import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  frappeGetLoggedUser,
  frappeLogout,
  PKCE_COOKIE_NAME,
  SESSION_COOKIE_NAME,
} from "@/lib/frappe";
import { clearCachedWrapped } from "@/lib/wrapped-cache";

export async function POST() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (token) {
    try {
      const user = await frappeGetLoggedUser(token);
      clearCachedWrapped(user);
    } catch {
      // ignore if already expired
    }
    await frappeLogout(token);
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.delete(SESSION_COOKIE_NAME);
  response.cookies.delete(PKCE_COOKIE_NAME);
  return response;
}
