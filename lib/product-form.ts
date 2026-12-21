import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import type { StockStatus } from "@/lib/products";

const maxImageBytes = 5 * 1024 * 1024;
const allowedImageTypes: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

export type ProductFormValues = {
  name: string;
  price: number;
  description: string;
  category: string;
  stockStatus: StockStatus;
  published: boolean;
  imageFile?: File;
};

export function parseProductForm(
  form: FormData,
): { values: ProductFormValues } | { error: string } {
  const name = form.get("name");
  const priceValue = form.get("price");
  const description = form.get("description");
  const category = form.get("category");
  const stockStatus = form.get("stockStatus");
  const published = form.get("published");
  const imageField = form.get("image");

  if (
    typeof name !== "string" ||
    name.trim().length < 1 ||
    name.trim().length > 120 ||
    typeof description !== "string" ||
    description.trim().length < 1 ||
    description.trim().length > 2000 ||
    typeof category !== "string" ||
    category.trim().length < 1 ||
    category.trim().length > 80 ||
    typeof priceValue !== "string" ||
    !/^\d+(\.\d{1,2})?$/.test(priceValue) ||
    Number(priceValue) <= 0 ||
    (stockStatus !== "in_stock" && stockStatus !== "out_of_stock") ||
    (published !== "true" && published !== "false")
  ) {
    return { error: "Check the product details and try again." };
  }

  let imageFile: File | undefined;
  if (imageField instanceof File && imageField.size > 0) {
    if (!allowedImageTypes[imageField.type]) {
      return { error: "Upload a JPG, PNG, or WebP image." };
    }
    if (imageField.size > maxImageBytes) {
      return { error: "Images must be 5 MB or smaller." };
    }
    imageFile = imageField;
  } else if (imageField !== null && !(imageField instanceof File)) {
    return { error: "Invalid image upload." };
  }

  return {
    values: {
      name: name.trim(),
      price: Number(priceValue),
      description: description.trim(),
      category: category.trim(),
      stockStatus,
      published: published === "true",
      imageFile,
    },
  };
}

export async function saveProductImage(file: File): Promise<string> {
  const extension = allowedImageTypes[file.type];
  if (!extension || file.size > maxImageBytes) {
    throw new Error("The product image is invalid or exceeds the 5 MB limit.");
  }

  const filename = `${randomUUID()}${extension}`;
  const uploadsDirectory = path.join(process.cwd(), "public", "uploads");
  await fs.mkdir(uploadsDirectory, { recursive: true });
  await fs.writeFile(
    path.join(uploadsDirectory, filename),
    Buffer.from(await file.arrayBuffer()),
    { flag: "wx" },
  );
  return `/uploads/${filename}`;
}
