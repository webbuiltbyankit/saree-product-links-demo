import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const cookieName = "saree_admin_session";
const sessionDurationSeconds = 60 * 60 * 12;
const loginWindowMilliseconds = 15 * 60 * 1000;
const loginAttemptLimit = 10;
const loginAttempts = new Map<string, { failures: number; windowStartedAt: number; lockedUntil: number }>();

function secret(): string {
  const configured = process.env.SESSION_SECRET;
  if (!configured || configured.length < 32) {
    throw new Error("SESSION_SECRET must be configured with at least 32 characters.");
  }
  return configured;
}

function sign(value: string): string {
  return createHmac("sha256", secret()).update(value).digest("base64url");
}

function safeEqual(left: string, right: string): boolean {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);
  return leftBuffer.length === rightBuffer.length && timingSafeEqual(leftBuffer, rightBuffer);
}

export function verifyCredentials(email: unknown, password: unknown): boolean {
  const expectedEmail = process.env.ADMIN_EMAIL;
  const expectedPassword = process.env.ADMIN_PASSWORD;
  if (!expectedEmail || !expectedPassword || expectedPassword.length < 12) {
    throw new Error("ADMIN_EMAIL and a 12-character-or-longer ADMIN_PASSWORD must be configured.");
  }
  return (
    typeof email === "string" &&
    typeof password === "string" &&
    safeEqual(email, expectedEmail) &&
    safeEqual(password, expectedPassword)
  );
}

export function isLoginAllowed(identifier: string): boolean {
  const attempt = loginAttempts.get(identifier);
  if (!attempt) return true;
  if (Date.now() - attempt.windowStartedAt >= loginWindowMilliseconds) {
    loginAttempts.delete(identifier);
    return true;
  }
  return attempt.lockedUntil <= Date.now();
}

export function recordLoginAttempt(identifier: string, successful: boolean): void {
  if (successful) {
    loginAttempts.delete(identifier);
    return;
  }
  const now = Date.now();
  const current = loginAttempts.get(identifier);
  const expired = !current || now - current.windowStartedAt >= loginWindowMilliseconds;
  const failures = expired ? 1 : current.failures + 1;
  loginAttempts.set(identifier, {
    failures,
    windowStartedAt: expired ? now : current.windowStartedAt,
    lockedUntil: failures >= loginAttemptLimit ? now + loginWindowMilliseconds : 0,
  });
}

export function createSessionToken(): string {
  const expiresAt = Math.floor(Date.now() / 1000) + sessionDurationSeconds;
  const payload = String(expiresAt);
  return `${payload}.${sign(payload)}`;
}

export function isValidSessionToken(token: string | undefined): boolean {
  if (!token) return false;
  const [expiresAt, signature, ...rest] = token.split(".");
  if (!expiresAt || !signature || rest.length > 0) return false;
  if (!/^\d+$/.test(expiresAt) || Number(expiresAt) <= Math.floor(Date.now() / 1000)) {
    return false;
  }
  return safeEqual(signature, sign(expiresAt));
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const cookieStore = await cookies();
  return isValidSessionToken(cookieStore.get(cookieName)?.value);
}

export const adminSessionCookie = {
  name: cookieName,
  options: {
    httpOnly: true,
    sameSite: "strict" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: sessionDurationSeconds,
  },
};
