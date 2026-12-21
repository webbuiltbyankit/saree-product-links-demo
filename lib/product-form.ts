import type { StockStatus } from "@/lib/products";

export const maxImageBytes = 5 * 1024 * 1024;
export const allowedImageTypes: Record<string, string> = {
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
  imageUrl?: string;
  imagePublicId?: string;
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
  const imageFields = [form.get("image"), form.get("cameraImage")];
  const imageUrl = form.get("imageUrl");
  const imagePublicId = form.get("imagePublicId");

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
    !Number.isFinite(Number(priceValue)) ||
    Number(priceValue) <= 0 ||
    Number(priceValue) > 9_999_999_999.99 ||
    (stockStatus !== "in_stock" && stockStatus !== "out_of_stock") ||
    (published !== "true" && published !== "false")
  ) {
    return { error: "Check the product details and try again." };
  }

  for (const imageField of imageFields) {
    if (imageField === null) continue;
    if (!(imageField instanceof File)) {
      return { error: "Invalid image upload." };
    }
    if (imageField.size > 0) {
      return { error: "Upload the selected image to Cloudinary before saving." };
    }
  }
  if (
    (imageUrl !== null && (typeof imageUrl !== "string" || imageUrl.length > 2048)) ||
    (imagePublicId !== null &&
      (typeof imagePublicId !== "string" || imagePublicId.length > 255)) ||
    ((imageUrl === null) !== (imagePublicId === null)) ||
    (typeof imageUrl === "string" && !imageUrl.trim()) ||
    (typeof imagePublicId === "string" && !imagePublicId.trim())
  ) {
    return { error: "The uploaded product image reference is invalid." };
  }

  return {
    values: {
      name: name.trim(),
      price: Number(priceValue),
      description: description.trim(),
      category: category.trim(),
      stockStatus,
      published: published === "true",
      imageUrl: typeof imageUrl === "string" ? imageUrl : undefined,
      imagePublicId: typeof imagePublicId === "string" ? imagePublicId : undefined,
    },
  };
}
