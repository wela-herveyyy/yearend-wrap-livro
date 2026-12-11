import crypto from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  buildPkceAuthorizeUrl,
  createPkcePair,
  FrappeError,
  frappeExchangePkceCode,
  frappeGetLoggedUser,
  parseOAuthCallbackInput,
  PKCE_COOKIE_NAME,
  SESSION_COOKIE_NAME,
} from "@/lib/frappe";

export async function GET() {
  const { state, codeVerifier, codeChallenge } = createPkcePair();
  const authorizeUrl = buildPkceAuthorizeUrl(state, codeChallenge);

  const response = NextResponse.json(
    { authorizeUrl },
    { headers: { "Cache-Control": "no-store" } }
  );

  response.cookies.set(PKCE_COOKIE_NAME, `${state}.${codeVerifier}`, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: 900,
  });

  return response;
}

export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => ({}))) as {
      callbackUrl?: string;
    };

    const cookieStore = await cookies();
    const pkceCookie = cookieStore.get(PKCE_COOKIE_NAME)?.value;
    const [expectedState, codeVerifier] = pkceCookie
      ? pkceCookie.split(".")
      : [];

    if (!expectedState || !codeVerifier) {
      return NextResponse.json(
        { error: "Sign-in link expired. Refresh the link and try again." },
        { status: 400 }
      );
    }

    const parsed = parseOAuthCallbackInput(
      typeof body.callbackUrl === "string" ? body.callbackUrl : ""
    );

    if (!parsed || !parsed.code || !parsed.state) {
      return NextResponse.json(
        {
          error:
            "Paste the full URL from your browser's address bar (containing code= and state=).",
        },
        { status: 400 }
      );
    }

    const stateBuf = Buffer.from(parsed.state);
    const expectedBuf = Buffer.from(expectedState);
    if (
      stateBuf.length !== expectedBuf.length ||
      !crypto.timingSafeEqual(stateBuf, expectedBuf)
    ) {
      return NextResponse.json(
        {
          error:
            "That URL doesn't match this sign-in session. Tap step 1 again and paste the new URL.",
        },
        { status: 400 }
      );
    }

    const { access_token, expires_in } = await frappeExchangePkceCode(
      parsed.code,
      codeVerifier
    );
    const user = await frappeGetLoggedUser(access_token);

    const response = NextResponse.json({ ok: true, user });
    response.cookies.set(SESSION_COOKIE_NAME, access_token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      secure: process.env.NODE_ENV === "production",
      maxAge: Math.min(Math.max(expires_in, 300), 60 * 60 * 12),
    });
    response.cookies.delete(PKCE_COOKIE_NAME);
    return response;
  } catch (err) {
    if (err instanceof FrappeError) {
      const status = err.status >= 400 && err.status < 600 ? err.status : 400;
      return NextResponse.json({ error: err.message }, { status });
    }
    return NextResponse.json(
      { error: "Unable to reach erp.livro.systems." },
      { status: 502 }
    );
  }
}
