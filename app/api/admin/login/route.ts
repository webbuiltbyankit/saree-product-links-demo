import { createHmac } from "node:crypto";
import { NextResponse } from "next/server";
import { adminSessionCookie, createSessionToken, verifyCredentials } from "@/lib/auth";
import { isLoginAllowed, recordLoginAttempt } from "@/lib/db";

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
  try {
    if (!(await isLoginAllowed(identifierHash))) {
      return NextResponse.json(
        { error: "Too many sign-in attempts. Try again in 15 minutes." },
        { status: 429, headers: { "Retry-After": "900" } },
      );
    }
  } catch (error) {
    console.error("Could not check the admin sign-in rate limit.", error);
    return NextResponse.json({ error: "Admin sign-in is temporarily unavailable." }, { status: 503 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    try {
      await recordLoginAttempt(identifierHash, false);
    } catch (error) {
      console.error("Could not record an invalid admin sign-in attempt.", error);
      return NextResponse.json({ error: "Admin sign-in is temporarily unavailable." }, { status: 503 });
    }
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
    try {
      await recordLoginAttempt(identifierHash, false);
    } catch (error) {
      console.error("Could not record an invalid admin sign-in attempt.", error);
      return NextResponse.json({ error: "Admin sign-in is temporarily unavailable." }, { status: 503 });
    }
    return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
  }

  try {
    await recordLoginAttempt(identifierHash, true);
  } catch (error) {
    console.error("Could not clear the admin sign-in rate limit.", error);
    return NextResponse.json({ error: "Admin sign-in is temporarily unavailable." }, { status: 503 });
  }

  const response = NextResponse.json({ success: true });
  response.cookies.set(adminSessionCookie.name, createSessionToken(), adminSessionCookie.options);
  return response;
}
