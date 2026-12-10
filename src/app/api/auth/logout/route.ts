import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  frappeGetLoggedUser,
  frappeLogout,
  SESSION_COOKIE_NAME,
} from "@/lib/frappe";
import { clearCachedWrapped } from "@/lib/wrapped-cache";

export async function POST() {
  const cookieStore = await cookies();
  const sid = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (sid) {
    try {
      const user = await frappeGetLoggedUser(sid);
      clearCachedWrapped(user);
    } catch {
      // ignore if already expired
    }
    await frappeLogout(sid);
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.delete(SESSION_COOKIE_NAME);
  return response;
}
