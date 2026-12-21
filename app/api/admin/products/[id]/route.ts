import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { deleteProduct, getProductById, updateProduct } from "@/lib/db";
import { parseProductForm, saveProductImage } from "@/lib/product-form";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ id: string }> };

export async function PUT(request: Request, { params }: RouteContext) {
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

  const { id } = await params;
  const currentProduct = getProductById(id);
  if (!currentProduct) {
    return NextResponse.json({ error: "Product not found." }, { status: 404 });
  }
  const currentImage = form.get("currentImage");
  if (typeof currentImage !== "string" || currentImage !== currentProduct.image) {
    return NextResponse.json({ error: "Product image reference is invalid. Reload and try again." }, { status: 400 });
  }

  const image = parsed.values.imageFile
    ? await saveProductImage(parsed.values.imageFile)
    : currentProduct.image;

  const product = updateProduct(id, {
    name: parsed.values.name,
    price: parsed.values.price,
    description: parsed.values.description,
    image,
    category: parsed.values.category,
    stockStatus: parsed.values.stockStatus,
    published: parsed.values.published,
  });

  if (!product) {
    return NextResponse.json({ error: "Product not found." }, { status: 404 });
  }

  return NextResponse.json({ product });
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const { id } = await params;
  const product = deleteProduct(id);
  if (!product) {
    return NextResponse.json({ error: "Product not found." }, { status: 404 });
  }

  return NextResponse.json({ success: true, product });
}
