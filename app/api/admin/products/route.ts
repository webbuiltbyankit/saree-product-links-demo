import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { deleteProductImage, verifyProductCloudinaryImage } from "@/lib/cloudinary";
import { createProduct } from "@/lib/db";
import { parseProductForm } from "@/lib/product-form";
import { getProductUrl } from "@/lib/site";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid product form data." }, { status: 400 });
  }

  const parsed = parseProductForm(form);
  if ("error" in parsed) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }
  if (!parsed.values.imageUrl || !parsed.values.imagePublicId) {
    return NextResponse.json({ error: "Upload an image for the new product." }, { status: 400 });
  }
  let validImage: boolean;
  try {
    validImage = await verifyProductCloudinaryImage(
      parsed.values.imageUrl,
      parsed.values.imagePublicId,
    );
  } catch (error) {
    console.error("Could not verify the uploaded Cloudinary image.", error);
    return NextResponse.json(
      { error: "Could not verify the uploaded image. Check Cloudinary configuration and try again." },
      { status: 502 },
    );
  }
  if (!validImage) {
    try {
      await deleteProductImage(parsed.values.imagePublicId);
    } catch (error) {
      console.error("Could not remove an invalid Cloudinary image upload.", error);
    }
    return NextResponse.json({ error: "The uploaded image reference is invalid." }, { status: 400 });
  }

  try {
    const product = await createProduct({
      name: parsed.values.name,
      price: parsed.values.price,
      description: parsed.values.description,
      image: parsed.values.imageUrl,
      imagePublicId: parsed.values.imagePublicId,
      category: parsed.values.category,
      stockStatus: parsed.values.stockStatus,
      published: parsed.values.published,
    });
    return NextResponse.json({ product, url: getProductUrl(product.slug) }, { status: 201 });
  } catch (error) {
    try {
      await deleteProductImage(parsed.values.imagePublicId);
    } catch (cleanupError) {
      console.error("Could not remove the unused Cloudinary image after product creation failed.", cleanupError);
    }
    console.error("Could not create product.", error);
    return NextResponse.json(
      { error: "Could not save the product. Check the database configuration and try again." },
      { status: 500 },
    );
  }
}
