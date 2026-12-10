import { NextResponse } from "next/server";
import {
  FrappeError,
  frappeLogin,
  SESSION_COOKIE_NAME,
} from "@/lib/frappe";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { usr?: string; pwd?: string };
    const usr = body.usr?.trim();
    const pwd = body.pwd;

    if (!usr || !pwd) {
      return NextResponse.json(
        { error: "Email and password are required." },
        { status: 400 }
      );
    }

    const result = await frappeLogin(usr, pwd);

    if (result.requiresOtp) {
      return NextResponse.json({
        requiresOtp: true,
        tmp_id: result.tmp_id,
        prompt: result.prompt,
      });
    }

    const response = NextResponse.json({
      requiresOtp: false,
      user: result.user,
      full_name: result.full_name,
    });

    response.cookies.set(SESSION_COOKIE_NAME, result.sid, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 60 * 12,
    });

    return response;
  } catch (err) {
    if (err instanceof FrappeError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Unable to reach erp.livro.systems." },
      { status: 502 }
    );
  }
}
