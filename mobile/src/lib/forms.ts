/**
 * Builds the multipart body for the website's forms. Same format as a browser form:
 * text fields as strings, ticked boxes as "y", unticked boxes left out, images as files.
 */
import type { ImagePickerAsset } from "expo-image-picker";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import { Platform } from "react-native";

import { api, ApiError } from "./api";

export type PickedImage = { uri: string; name: string; type: string; file?: File | null };
export type FieldErrors = Record<string, string[]>;

const MAX_SIDE = 2000;

/**
 * Shrinks a photo before the upload: phone cameras make 5–15 MB files, which are slow on mobile
 * data and can exceed the server's limit. Also turns iPhone HEIC photos into JPEG.
 */
export async function prepareImage(a: ImagePickerAsset): Promise<PickedImage> {
  const context = ImageManipulator.manipulate(a.uri);
  if (Math.max(a.width, a.height) > MAX_SIDE) context.resize(a.width >= a.height ? { width: MAX_SIDE } : { height: MAX_SIDE });
  const image = await context.renderAsync();
  // PNG stays PNG: a logo with a transparent background would turn black as JPEG.
  const png = a.mimeType === "image/png";
  const saved = await image.saveAsync({ compress: png ? 1 : 0.85, format: png ? SaveFormat.PNG : SaveFormat.JPEG });
  return { uri: saved.uri, name: png ? "bild.png" : "bild.jpg", type: png ? "image/png" : "image/jpeg" };
}

type Value = string | number | boolean | null | undefined;

export async function buildForm(fields: Record<string, Value>, images: Record<string, PickedImage | null> = {}): Promise<FormData> {
  const form = new FormData();
  for (const [key, value] of Object.entries(fields)) {
    if (value === true) form.append(key, "y");
    else if (value === false || value === null || value === undefined) continue;
    else form.append(key, String(value));
  }
  for (const [key, img] of Object.entries(images)) {
    if (!img) continue;
    if (Platform.OS === "web") {
      const blob = img.file ?? (await (await fetch(img.uri)).blob());
      form.append(key, blob, img.name);
    } else {
      // React Native's FormData sends {uri, name, type} as a real file upload.
      form.append(key, { uri: img.uri, name: img.name, type: img.type } as unknown as Blob);
    }
  }
  return form;
}

/** Sends a form; on failure returns the German messages (overall + per field) instead of throwing. */
export async function submitForm<T>(path: string, method: "POST" | "PUT", fields: Record<string, Value>, images?: Record<string, PickedImage | null>):
  Promise<{ ok: true; data: T } | { ok: false; error: string; fields: FieldErrors; code?: string }> {
  try {
    const data = await api<T>(path, { method, body: await buildForm(fields, images) });
    return { ok: true, data };
  } catch (e) {
    if (e instanceof ApiError) return { ok: false, error: e.message, fields: e.fields, code: e.code };
    throw e;
  }
}
