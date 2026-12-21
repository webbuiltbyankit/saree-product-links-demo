import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { createProduct } from "@/lib/db";
import { parseProductForm, saveProductImage } from "@/lib/product-form";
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
  if (!parsed.values.imageFile) {
    return NextResponse.json({ error: "Upload an image for the new product." }, { status: 400 });
  }

  const image = await saveProductImage(parsed.values.imageFile);
  const product = createProduct({
    name: parsed.values.name,
    price: parsed.values.price,
    description: parsed.values.description,
    image,
    category: parsed.values.category,
    stockStatus: parsed.values.stockStatus,
    published: parsed.values.published,
  });

  return NextResponse.json({ product, url: getProductUrl(product.slug) }, { status: 201 });
}
