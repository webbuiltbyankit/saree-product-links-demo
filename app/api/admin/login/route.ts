import { createHmac } from "node:crypto";
import { NextResponse } from "next/server";
import {
  adminSessionCookie,
  createSessionToken,
  isLoginAllowed,
  recordLoginAttempt,
  verifyCredentials,
} from "@/lib/auth";

export async function POST(request: Request) {
  const sessionSecret = process.env.SESSION_SECRET;
  if (!sessionSecret || sessionSecret.length < 32) {
    return NextResponse.json({ error: "Admin sign-in is not configured." }, { status: 503 });
  }
  const sourceAddress =
    request.headers.get("x-real-ip") ??
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "unknown";
  const identifierHash = createHmac("sha256", sessionSecret).update(sourceAddress).digest("hex");
  if (!isLoginAllowed(identifierHash)) {
    return NextResponse.json(
      { error: "Too many sign-in attempts. Try again in 15 minutes." },
      { status: 429, headers: { "Retry-After": "900" } },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    recordLoginAttempt(identifierHash, false);
    return NextResponse.json({ error: "Enter a valid email and password." }, { status: 400 });
  }

  const credentials =
    typeof body === "object" && body !== null
      ? (body as { email?: unknown; password?: unknown })
      : {};

  let validCredentials: boolean;
  try {
    validCredentials = verifyCredentials(credentials.email, credentials.password);
  } catch (error) {
    console.error("Admin sign-in configuration is invalid.", error);
    return NextResponse.json({ error: "Admin sign-in is not configured." }, { status: 503 });
  }

  if (!validCredentials) {
    recordLoginAttempt(identifierHash, false);
    return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
  }

  recordLoginAttempt(identifierHash, true);

  const response = NextResponse.json({ success: true });
  response.cookies.set(adminSessionCookie.name, createSessionToken(), adminSessionCookie.options);
  return response;
}
