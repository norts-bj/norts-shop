"use client";

import { upload } from "@vercel/blob/client";

// Réduit l'image dans le navigateur (1200 px de large maximum) avant l'envoi vers Vercel Blob.
async function shrink(file: File, maxWidth = 1200): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxWidth / bitmap.width);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/jpeg", 0.82));
  if (!blob) throw new Error("Image illisible");
  return blob;
}

export async function uploadPhoto(file: File, folder: "produits" | "categories") {
  const blob = await shrink(file);
  const name = file.name.replace(/\.[^.]+$/, "").replace(/[^a-z0-9-]+/gi, "-").slice(0, 40) || "photo";
  const result = await upload(`${folder}/${name}.jpg`, blob, {
    access: "public",
    handleUploadUrl: "/api/upload",
    contentType: "image/jpeg",
  });
  return result.url;
}
