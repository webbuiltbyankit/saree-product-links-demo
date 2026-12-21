import { NextResponse } from "next/server";
import { createProductImageUploadSignature } from "@/lib/cloudinary";
import { isAdminAuthenticated } from "@/lib/auth";

export const runtime = "nodejs";

export async function POST() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  try {
    return NextResponse.json(createProductImageUploadSignature());
  } catch (error) {
    console.error("Could not create a Cloudinary upload signature.", error);
    return NextResponse.json(
      { error: "Image storage is not configured. Contact the site administrator." },
      { status: 503 },
    );
  }
}
