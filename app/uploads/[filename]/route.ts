import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const contentTypes: Record<string, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

type RouteContext = { params: Promise<{ filename: string }> };

export async function GET(_request: Request, { params }: RouteContext) {
  const { filename } = await params;
  const match = /^([a-f0-9-]{36})\.(jpg|png|webp)$/i.exec(filename);
  if (!match) return new NextResponse("Not found", { status: 404 });

  let contents: Buffer;
  try {
    contents = await readFile(path.join(process.cwd(), "public", "uploads", filename));
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") {
      return new NextResponse("Not found", { status: 404 });
    }
    throw error;
  }

  return new NextResponse(new Uint8Array(contents), {
    headers: {
      "Content-Type": contentTypes[match[2].toLowerCase()],
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
