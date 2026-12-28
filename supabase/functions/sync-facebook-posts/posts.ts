export interface FacebookPost {
  id: string;
  caption: string;
  url: string;
  imageUrl: string | null;
  publishedAt: string;
}

// August 8, 2026 at midnight in Philippine time.
const cutoff = Date.parse("2026-08-07T16:00:00Z");

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function facebookUrl(value: unknown): string {
  if (typeof value !== "string") {
    throw new Error("Post URL is missing.");
  }

  const url = new URL(value);
  const allowedHosts = ["facebook.com", "www.facebook.com", "m.facebook.com"];

  if (url.protocol !== "https:" || !allowedHosts.includes(url.hostname)) {
    throw new Error("Post URL is not a Facebook URL.");
  }

  return url.href;
}

function imageUrl(value: unknown): string | null {
  if (typeof value !== "string" || !value) return null;

  const url = new URL(value);

  if (url.protocol !== "https:") {
    throw new Error("Post image URL is not HTTPS.");
  }

  return url.href;
}

export function normalizePosts(
  payload: unknown,
  now = Date.now(),
): FacebookPost[] {
  if (!Array.isArray(payload)) {
    throw new Error("Bright Data returned a non-array snapshot.");
  }

  const posts = new Map<string, FacebookPost>();
  let errorCount = 0;

  for (const record of payload) {
    // One failed record should not discard the posts that were collected.
    if (!isRecord(record) || record.error || record.error_code) {
      errorCount += 1;
      console.warn("Skipped a Bright Data error record:", record);
      continue;
    }

    if (
      typeof record.post_id !== "string" ||
      typeof record.date_posted !== "string"
    ) {
      throw new Error("Bright Data returned a post without an ID or date.");
    }

    const date = Date.parse(record.date_posted);

    if (!Number.isFinite(date)) {
      throw new Error("Bright Data returned an invalid post date.");
    }

    if (date < cutoff || date > now) continue;

    const attachments = Array.isArray(record.attachments)
      ? record.attachments
      : [];

    const thumbnail = attachments.find(
      (item) => isRecord(item) && typeof item.thumbnail_url === "string",
    );

    const image =
      record.post_image ??
      (isRecord(thumbnail) ? thumbnail.thumbnail_url : null);

    posts.set(record.post_id, {
      id: record.post_id,
      caption: typeof record.content === "string" ? record.content : "",
      url: facebookUrl(record.url),
      imageUrl: imageUrl(image),
      publishedAt: new Date(date).toISOString(),
    });
  }

  if (errorCount > 0 && errorCount === payload.length) {
    throw new Error("Bright Data returned only error records.");
  }

  return [...posts.values()]
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
    .slice(0, 24);
}

export function readCachedPosts(value: unknown): FacebookPost[] {
  if (!Array.isArray(value)) {
    throw new Error("Cached posts are not an array.");
  }

  return value.map((post) => {
    if (
      !isRecord(post) ||
      typeof post.id !== "string" ||
      typeof post.caption !== "string" ||
      typeof post.url !== "string" ||
      (typeof post.imageUrl !== "string" && post.imageUrl !== null) ||
      typeof post.publishedAt !== "string"
    ) {
      throw new Error("A cached post is invalid.");
    }

    const date = Date.parse(post.publishedAt);

    if (!Number.isFinite(date) || date > Date.now()) {
      throw new Error("A cached post has an invalid date.");
    }

    return {
      id: post.id,
      caption: post.caption,
      url: post.url,
      imageUrl: post.imageUrl,
      publishedAt: new Date(date).toISOString(),
    };
  });
}

export function getStartDate(posts: FacebookPost[]): string {
  const latest = posts.reduce(
    (date, post) => Math.max(date, Date.parse(post.publishedAt)),
    cutoff,
  );

  // Overlap by two days, but never start before August 8.
  const start = Math.max(
    cutoff,
    latest - 2 * 24 * 60 * 60 * 1000,
  );

  return new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Manila",
    month: "2-digit",
    day: "2-digit",
    year: "numeric",
  })
    .format(new Date(start))
    .replaceAll("/", "-");
}
