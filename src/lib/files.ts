import "server-only";
import { serviceClient } from "./supabase/server.ts";

export const BUCKET = "private-files";
const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
export const MAX_UPLOAD = 8 * 1024 * 1024;

/** Stores a photo in the private bucket. Returns its path, or null if the file is not acceptable. */
export async function storePhoto(file: unknown, folder: string): Promise<string | null> {
  if (!(file instanceof File) || file.size === 0 || file.size > MAX_UPLOAD) return null;
  const ext = TYPES[file.type];
  if (!ext) return null;
  const path = `${folder}/${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
  const { error } = await serviceClient().storage.from(BUCKET).upload(path, file, { contentType: file.type, upsert: false });
  if (error) {
    console.error("storePhoto:", error.message);
    return null;
  }
  return path;
}

/** Short-lived links to private photos, in the same order as the paths. */
export async function signedUrls(paths: string[], seconds = 3600): Promise<(string | null)[]> {
  if (paths.length === 0) return [];
  const { data, error } = await serviceClient().storage.from(BUCKET).createSignedUrls(paths, seconds);
  if (error) console.error("signedUrls:", error.message);
  return paths.map((p) => data?.find((d) => d.path === p)?.signedUrl ?? null);
}
