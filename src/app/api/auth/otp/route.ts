import { NextResponse } from "next/server";
import {
  FrappeError,
  frappeGetLoggedUser,
  frappeVerifyOtp,
  SESSION_COOKIE_NAME,
} from "@/lib/frappe";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { tmp_id?: string; otp?: string };
    const tmp_id = body.tmp_id?.trim();
    const otp = body.otp?.trim();

    if (!tmp_id || !otp) {
      return NextResponse.json(
        { error: "Verification token and OTP code are required." },
        { status: 400 }
      );
    }

    const result = await frappeVerifyOtp(tmp_id, otp);
    const user = await frappeGetLoggedUser(result.sid);

    const response = NextResponse.json({
      ok: true,
      user,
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
      { error: "OTP verification failed." },
      { status: 502 }
    );
  }
}
