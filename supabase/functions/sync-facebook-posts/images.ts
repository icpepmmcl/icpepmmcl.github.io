import type { FacebookPost } from "./posts.ts";

export const imageBucket = "facebook-images";

const maxBytes = 5 * 1024 * 1024;
const batchSize = 6;
const extensions: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

interface ImageStore {
  upload(
    path: string,
    body: ArrayBuffer,
    options: { contentType: string; cacheControl: string; upsert: boolean },
  ): Promise<{ error: unknown }>;
  getPublicUrl(path: string): { data: { publicUrl: string } };
}

function isFacebookImage(value: string): boolean {
  const { protocol, hostname } = new URL(value);
  return protocol === "https:" && hostname.endsWith(".fbcdn.net");
}

/** Keeps a saved image (or the last known link) when a post is collected again. */
export function mergePost(
  cached: FacebookPost | undefined,
  post: FacebookPost,
): FacebookPost {
  if (!cached?.imageUrl) return post;

  const keepCached = !post.imageUrl || !isFacebookImage(cached.imageUrl);
  return keepCached ? { ...post, imageUrl: cached.imageUrl } : post;
}

async function saveImage(
  post: FacebookPost,
  store: ImageStore,
): Promise<FacebookPost> {
  if (!post.imageUrl || !isFacebookImage(post.imageUrl)) return post;

  try {
    if (!/^[a-zA-Z0-9_-]+$/.test(post.id)) {
      throw new Error("The post ID cannot be used as a file name.");
    }

    const response = await fetch(post.imageUrl, {
      redirect: "error",
      signal: AbortSignal.timeout(10_000),
    });

    if (!response.ok) {
      await response.body?.cancel();
      throw new Error(`Image download failed (${response.status}).`);
    }

    const contentType = (response.headers.get("content-type") ?? "")
      .split(";")[0].trim().toLowerCase();
    const extension = extensions[contentType];

    if (
      !extension || Number(response.headers.get("content-length")) > maxBytes
    ) {
      await response.body?.cancel();
      throw new Error("The image type or size is not allowed.");
    }

    const body = await response.arrayBuffer();

    if (body.byteLength === 0 || body.byteLength > maxBytes) {
      throw new Error("The image size is not allowed.");
    }

    const path = `${post.id}.${extension}`;
    const { error } = await store.upload(path, body, {
      contentType,
      cacheControl: "31536000",
      upsert: true,
    });

    if (error) throw error;

    return { ...post, imageUrl: store.getPublicUrl(path).data.publicUrl };
  } catch (error) {
    // Keep the original link. The next sync tries this image again.
    console.warn(`Could not save the image for post ${post.id}:`, error);
    return post;
  }
}

/** Copies Facebook images to storage. A failed image never fails the sync. */
export async function saveImages(
  posts: FacebookPost[],
  store: ImageStore,
): Promise<FacebookPost[]> {
  const saved: FacebookPost[] = [];

  for (let start = 0; start < posts.length; start += batchSize) {
    const batch = posts.slice(start, start + batchSize);
    saved.push(
      ...await Promise.all(batch.map((post) => saveImage(post, store))),
    );
  }

  return saved;
}
