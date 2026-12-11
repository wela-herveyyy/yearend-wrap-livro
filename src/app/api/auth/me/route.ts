import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { frappeGetLoggedUser, SESSION_COOKIE_NAME } from "@/lib/frappe";

export async function GET() {
  const cookieStore = await cookies();
  const sid =
    cookieStore.get(SESSION_COOKIE_NAME)?.value ||
    cookieStore.get("sid")?.value;

  if (!sid) {
    return NextResponse.json({ authenticated: false });
  }

  try {
    const user = await frappeGetLoggedUser(sid);
    return NextResponse.json({ authenticated: true, user });
  } catch {
    return NextResponse.json({ authenticated: false });
  }
}
