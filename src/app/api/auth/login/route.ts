import { NextResponse } from "next/server";
import {
  FrappeError,
  frappeGetLoggedUser,
  sanitizeSid,
  SESSION_COOKIE_NAME,
} from "@/lib/frappe";

export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => ({}))) as { sid?: string };
    const sid = sanitizeSid(typeof body.sid === "string" ? body.sid : "");

    if (!sid) {
      return NextResponse.json(
        { error: "Paste a valid ERPNext sid cookie." },
        { status: 400 }
      );
    }

    const user = await frappeGetLoggedUser(sid);

    const response = NextResponse.json({ ok: true, user });
    response.cookies.set(SESSION_COOKIE_NAME, sid, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 60 * 12,
    });

    return response;
  } catch (err) {
    if (err instanceof FrappeError) {
      return NextResponse.json(
        {
          error:
            "Invalid or expired sid cookie. Sign in on erp.livro.systems with Pocket ID and copy a fresh sid.",
        },
        { status: 401 }
      );
    }
    return NextResponse.json(
      { error: "Unable to reach erp.livro.systems." },
      { status: 502 }
    );
  }
}
