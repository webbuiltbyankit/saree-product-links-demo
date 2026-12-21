import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import {
  deleteProductImage,
  verifyProductCloudinaryImage,
} from "@/lib/cloudinary";
import { deleteProduct, getProductById, updateProduct } from "@/lib/db";
import { parseProductForm } from "@/lib/product-form";
import type { Product } from "@/lib/products";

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
  let currentProduct: Product | undefined;
  try {
    currentProduct = await getProductById(id);
  } catch (error) {
    console.error("Could not load product for update.", error);
    return NextResponse.json(
      { error: "Could not load the product. Check the database configuration and try again." },
      { status: 500 },
    );
  }
  if (!currentProduct) {
    return NextResponse.json({ error: "Product not found." }, { status: 404 });
  }
  const currentImage = form.get("currentImage");
  const currentImagePublicId = form.get("currentImagePublicId");
  if (typeof currentImage !== "string" || currentImage !== currentProduct.image) {
    return NextResponse.json({ error: "Product image reference is invalid. Reload and try again." }, { status: 400 });
  }
  if (
    typeof currentImagePublicId !== "string" ||
    currentImagePublicId !== (currentProduct.imagePublicId ?? "")
  ) {
    return NextResponse.json({ error: "Product image reference is invalid. Reload and try again." }, { status: 400 });
  }

  const image = parsed.values.imageUrl ?? currentProduct.image;
  const imagePublicId = parsed.values.imagePublicId ?? currentProduct.imagePublicId ?? null;
  if (parsed.values.imageUrl && parsed.values.imagePublicId) {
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
  }

  try {
    const product = await updateProduct(id, {
      name: parsed.values.name,
      price: parsed.values.price,
      description: parsed.values.description,
      image,
      imagePublicId,
      category: parsed.values.category,
      stockStatus: parsed.values.stockStatus,
      published: parsed.values.published,
    });

    if (!product) {
      if (parsed.values.imagePublicId) {
        try {
          await deleteProductImage(parsed.values.imagePublicId);
        } catch (error) {
          console.error("Could not remove an unused Cloudinary image for a missing product.", error);
        }
      }
      return NextResponse.json({ error: "Product not found." }, { status: 404 });
    }
    let warning: string | undefined;
    if (
      currentProduct.imagePublicId &&
      currentProduct.imagePublicId !== product.imagePublicId
    ) {
      try {
        await deleteProductImage(currentProduct.imagePublicId);
      } catch (error) {
        console.error("Product updated, but the previous Cloudinary image could not be removed.", error);
        warning = "Product updated, but its previous image could not be removed from Cloudinary.";
      }
    }
    return NextResponse.json({ product, warning });
  } catch (error) {
    if (parsed.values.imagePublicId) {
      try {
        await deleteProductImage(parsed.values.imagePublicId);
      } catch (cleanupError) {
        console.error("Could not remove an unused Cloudinary image after the product update failed.", cleanupError);
      }
    }
    console.error("Could not update product.", error);
    return NextResponse.json(
      { error: "Could not update the product. Check the database configuration and try again." },
      { status: 500 },
    );
  }
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const { id } = await params;
  let product;
  try {
    product = await deleteProduct(id);
  } catch (error) {
    console.error("Could not delete product.", error);
    return NextResponse.json(
      { error: "Could not delete the product. Check the database configuration and try again." },
      { status: 500 },
    );
  }
  if (!product) {
    return NextResponse.json({ error: "Product not found." }, { status: 404 });
  }

  if (product.imagePublicId) {
    try {
      await deleteProductImage(product.imagePublicId);
    } catch (error) {
      console.error("Product deleted, but its Cloudinary image could not be removed.", error);
      return NextResponse.json({
        success: true,
        product,
        warning: "The product was deleted, but its stored image could not be removed.",
      });
    }
  }
  return NextResponse.json({ success: true, product });
}
