import { NextResponse } from "next/server";
import { adminSessionCookie, createSessionToken, verifyCredentials } from "@/lib/auth";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Enter a valid email and password." }, { status: 400 });
  }

  const credentials =
    typeof body === "object" && body !== null
      ? (body as { email?: unknown; password?: unknown })
      : {};

  if (!verifyCredentials(credentials.email, credentials.password)) {
    return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
  }

  const response = NextResponse.json({ success: true });
  response.cookies.set(adminSessionCookie.name, createSessionToken(), adminSessionCookie.options);
  return response;
}
