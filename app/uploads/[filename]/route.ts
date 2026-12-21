import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ filename: string }> };

export async function GET(_request: Request, { params }: RouteContext) {
  if (process.env.NODE_ENV === "production") {
    return new NextResponse("Not found", { status: 404 });
  }
  const { filename } = await params;
  if (!/^([a-f0-9-]{36})\.(jpg|png|webp)$/i.test(filename)) {
    return new NextResponse("Not found", { status: 404 });
  }
  let contents: Buffer;
  try {
    contents = await readFile(path.join(process.cwd(), "public", "uploads", filename));
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") {
      return new NextResponse("Not found", { status: 404 });
    }
    throw error;
  }
  const extension = path.extname(filename).toLowerCase();
  const contentType =
    extension === ".jpg" ? "image/jpeg" : extension === ".png" ? "image/png" : "image/webp";
  return new NextResponse(new Uint8Array(contents), {
    headers: {
      "Content-Type": contentType,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
