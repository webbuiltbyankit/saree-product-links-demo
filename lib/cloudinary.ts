import "server-only";
import { v2 as cloudinary } from "cloudinary";
import type { UploadApiResponse } from "cloudinary";
import { allowedImageTypes, maxImageBytes } from "@/lib/product-form";

const productImageFolder = "saree-house/products";
const allowedFormats = "jpg,png,webp";

function getCloudinaryConfig() {
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;
  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
    throw new Error(
      "CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET must be configured.",
    );
  }
  cloudinary.config({
    cloud_name: CLOUDINARY_CLOUD_NAME,
    api_key: CLOUDINARY_API_KEY,
    api_secret: CLOUDINARY_API_SECRET,
    secure: true,
  });
  return {
    cloudName: CLOUDINARY_CLOUD_NAME,
    apiKey: CLOUDINARY_API_KEY,
    apiSecret: CLOUDINARY_API_SECRET,
  };
}

export function createProductImageUploadSignature(): {
  cloudName: string;
  apiKey: string;
  assetFolder: string;
  allowedFormats: string;
  timestamp: number;
  signature: string;
} {
  const config = getCloudinaryConfig();
  const timestamp = Math.floor(Date.now() / 1000);
  const params = {
    asset_folder: productImageFolder,
    use_asset_folder_as_public_id_prefix: true,
    allowed_formats: allowedFormats,
    timestamp,
  };
  return {
    cloudName: config.cloudName,
    apiKey: config.apiKey,
    assetFolder: productImageFolder,
    allowedFormats,
    timestamp,
    signature: cloudinary.utils.api_sign_request(params, config.apiSecret),
  };
}

function hasProductCloudinaryImageShape(image: string, publicId: string): boolean {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  if (!cloudName || !isProductImagePublicId(publicId)) return false;

  try {
    const url = new URL(image);
    if (url.protocol !== "https:" || url.hostname !== "res.cloudinary.com") return false;
    if (!url.pathname.startsWith(`/${cloudName}/image/upload/`)) return false;
    return [".jpg", ".jpeg", ".png", ".webp"].some((extension) =>
      url.pathname.endsWith(`/${publicId}${extension}`),
    );
  } catch {
    return false;
  }
}

function isProductImagePublicId(publicId: string): boolean {
  return (
    publicId.startsWith(`${productImageFolder}/`) &&
    /^[A-Za-z0-9_-]+(?:\/[A-Za-z0-9_-]+)*$/.test(publicId)
  );
}

export async function verifyProductCloudinaryImage(
  image: string,
  publicId: string,
): Promise<boolean> {
  if (!hasProductCloudinaryImageShape(image, publicId)) return false;
  getCloudinaryConfig();
  const resource: {
    public_id?: string;
    secure_url?: string;
    bytes?: number;
    format?: string;
  } = await cloudinary.api.resource(publicId, { resource_type: "image" });
  return (
    resource.public_id === publicId &&
    resource.secure_url === image &&
    typeof resource.bytes === "number" &&
    resource.bytes > 0 &&
    resource.bytes <= maxImageBytes &&
    ["jpg", "jpeg", "png", "webp"].includes(resource.format ?? "")
  );
}

export async function uploadProductImage(file: File): Promise<UploadApiResponse> {
  if (!allowedImageTypes[file.type] || file.size === 0 || file.size > maxImageBytes) {
    throw new Error("Upload a JPG, PNG, or WebP image no larger than 5 MB.");
  }
  getCloudinaryConfig();
  const buffer = Buffer.from(await file.arrayBuffer());
  return new Promise<UploadApiResponse>((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        asset_folder: productImageFolder,
        use_asset_folder_as_public_id_prefix: true,
        resource_type: "image",
        allowed_formats: allowedFormats.split(","),
      },
      (error, result) => {
        if (error) {
          reject(error);
          return;
        }
        if (!result) {
          reject(new Error("Cloudinary did not return an image result."));
          return;
        }
        resolve(result);
      },
    );
    stream.end(buffer);
  });
}

export async function deleteProductImage(publicId: string): Promise<void> {
  if (!isProductImagePublicId(publicId)) {
    throw new Error("The Cloudinary public ID is outside the product image folder.");
  }
  getCloudinaryConfig();
  const result = await cloudinary.uploader.destroy(publicId, { resource_type: "image" });
  if (result.result !== "ok" && result.result !== "not found") {
    throw new Error(`Cloudinary image deletion failed: ${result.result}`);
  }
}
