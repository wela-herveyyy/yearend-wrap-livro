import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  FRAPPE_SITE_URL,
  frappeCookieHeader,
  SESSION_COOKIE_NAME,
} from "@/lib/frappe";

export async function GET(req: Request) {
  const cookieStore = await cookies();
  const sid =
    cookieStore.get(SESSION_COOKIE_NAME)?.value ||
    cookieStore.get("sid")?.value;

  if (!sid) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  const url = new URL(req.url);
  const rawPath = url.searchParams.get("path")?.trim() || "";

  // Restrict to safe Frappe file paths only
  if (
    (!rawPath.startsWith("/files/") && !rawPath.startsWith("/private/files/")) ||
    rawPath.includes("..") ||
    rawPath.includes("://")
  ) {
    return new NextResponse("Invalid path", { status: 400 });
  }

  const encodedPath = rawPath
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/");

  const fetchHeaders = {
    ...frappeCookieHeader(sid),
    Accept: "image/*,*/*;q=0.8",
  };

  try {
    let upstream = await fetch(`${FRAPPE_SITE_URL}${encodedPath}`, {
      headers: fetchHeaders,
      cache: "no-store",
    });

    if (!upstream.ok && rawPath.startsWith("/private/files/")) {
      upstream = await fetch(
        `${FRAPPE_SITE_URL}/api/method/frappe.core.doctype.file.file.download_file?file_url=${encodeURIComponent(rawPath)}`,
        {
          headers: fetchHeaders,
          cache: "no-store",
        }
      );
    }

    if (!upstream.ok) {
      return new NextResponse("Not found", {
        status: 404,
        headers: {
          "Cache-Control": "private, max-age=300",
        },
      });
    }

    const contentType =
      upstream.headers.get("content-type") || "image/jpeg";
    if (!contentType.startsWith("image/")) {
      return new NextResponse("Unsupported media", { status: 415 });
    }

    const bytes = await upstream.arrayBuffer();
    return new NextResponse(bytes, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch {
    return new NextResponse("Error fetching avatar", { status: 502 });
  }
}
