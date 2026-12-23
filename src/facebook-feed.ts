import { FACEBOOK_URL } from "./shared-ui";

interface FacebookPost {
  id: string;
  caption: string;
  url: string;
  imageUrl: string | null;
}

function isFacebookPost(value: unknown): value is FacebookPost {
  if (typeof value !== "object" || value === null) return false;
  const post = value as Record<string, unknown>;
  if (
    typeof post.id !== "string" ||
    typeof post.caption !== "string" ||
    typeof post.url !== "string" ||
    (typeof post.imageUrl !== "string" && post.imageUrl !== null)
  ) return false;

  try {
    const url = new URL(post.url);
    if (url.protocol !== "https:" || !["facebook.com", "www.facebook.com", "m.facebook.com"].includes(url.hostname)) return false;
    return post.imageUrl === null || new URL(post.imageUrl).protocol === "https:";
  } catch {
    return false;
  }
}

export class FacebookFeed {
  private observer: IntersectionObserver | null = null;

  constructor(private readonly root: HTMLElement) {}

  render(): void {
    this.root.innerHTML = `
      <section class="facebook-section" aria-label="Recent Facebook posts">
        <div class="facebook-collage" aria-live="polite">
          <p class="facebook-feed__status">Loading posts...</p>
        </div>
        <div class="facebook-feed__more">
          <a href="${FACEBOOK_URL}" target="_blank" rel="noopener noreferrer">
            Find out more on our Facebook page
          </a>
        </div>
      </section>
    `;

    const collage = this.root.querySelector<HTMLElement>(".facebook-collage");
    if (!collage) throw new Error("The Facebook collage container is missing.");

    if ("IntersectionObserver" in window) {
      this.observer = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) return;
        this.observer?.disconnect();
        this.observer = null;
        void this.loadPosts(collage);
      }, { rootMargin: "600px 0px" });
      this.observer.observe(collage);
    } else {
      void this.loadPosts(collage);
    }
  }

  destroy(): void {
    this.observer?.disconnect();
    this.observer = null;
  }

  private async loadPosts(collage: HTMLElement): Promise<void> {
    try {
      const baseUrl = import.meta.env.VITE_SUPABASE_URL;
      const publicKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
      if (!baseUrl || !publicKey) {
        throw new Error("Facebook feed is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY.");
      }

      const url = new URL("/rest/v1/facebook_feed?select=posts&id=eq.true", baseUrl);
      const response = await fetch(url, { headers: { apikey: publicKey } });
      if (!response.ok) throw new Error(`Facebook feed request failed (${response.status}).`);
      const data: unknown = await response.json();
      if (!Array.isArray(data) || data.length !== 1 || !Array.isArray(data[0]?.posts) || !data[0].posts.every(isFacebookPost)) {
        throw new Error("Facebook feed returned invalid data.");
      }

      const posts: FacebookPost[] = data[0].posts;
      collage.replaceChildren();
      if (posts.length === 0) {
        collage.textContent = "No recent posts are available yet.";
        collage.classList.add("facebook-feed__status");
        return;
      }
      collage.classList.add("facebook-collage--has-posts");
      posts.forEach((post) => collage.append(this.createCard(post)));
    } catch (error) {
      console.error("Unable to load Facebook posts:", error);
      collage.textContent = "Facebook posts are currently unavailable.";
      collage.classList.add("facebook-feed__status");
    }
  }

  private createCard(post: FacebookPost): HTMLElement {
    const card = document.createElement("a");
    card.className = "facebook-card";
    card.href = post.url;
    card.target = "_blank";
    card.rel = "noopener noreferrer";
    card.setAttribute(
      "aria-label",
      `${post.caption.slice(0, 120) || "View post"} on Facebook (opens in a new tab)`,
    );

    const addEmbed = (): void => {
      const iframe = document.createElement("iframe");
      const embedUrl = new URL("https://www.facebook.com/plugins/post.php");
      card.classList.add("facebook-card--embed-loading");
      iframe.addEventListener("load", () => {
        card.classList.remove("facebook-card--embed-loading");
      }, { once: true });
      embedUrl.searchParams.set("href", post.url);
      embedUrl.searchParams.set("show_text", "false");
      iframe.src = embedUrl.toString();
      iframe.title = "Facebook post preview";
      iframe.loading = "lazy";
      iframe.tabIndex = -1;
      card.prepend(iframe);
    };

    if (post.imageUrl) {
      const image = document.createElement("img");
      image.src = post.imageUrl;
      image.alt = "";
      image.loading = "lazy";
      image.decoding = "async";
      image.addEventListener("error", () => {
        image.remove();
        addEmbed();
      }, { once: true });
      card.append(image);
    } else {
      addEmbed();
    }

    const overlay = document.createElement("span");
    overlay.className = "facebook-card__overlay";
    const caption = document.createElement("span");
    caption.className = "facebook-card__caption";
    caption.textContent = post.caption || "View post on Facebook";
    const arrow = document.createElement("span");
    arrow.className = "facebook-card__arrow";
    arrow.setAttribute("aria-hidden", "true");
    arrow.textContent = "↗";
    overlay.append(caption, arrow);
    card.append(overlay);
    return card;
  }
}
