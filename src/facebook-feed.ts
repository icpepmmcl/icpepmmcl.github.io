import gradientUrl from "./assets/gradient.webm";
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
  private readonly reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  private readonly gradients = new Map<HTMLVideoElement, boolean>();
  private readonly gradientObserver = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      this.gradients.set(entry.target as HTMLVideoElement, entry.isIntersecting);
    }
    this.updateGradients();
  });

  constructor(private readonly root: HTMLElement) {}

  render(): void {
    this.reducedMotion.addEventListener("change", this.updateGradients);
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
    this.reducedMotion.removeEventListener("change", this.updateGradients);
    this.gradientObserver.disconnect();
    this.gradients.forEach((_, video) => video.pause());
    this.gradients.clear();
  }

  // Play a gradient only while its card is on screen.
  private readonly updateGradients = (): void => {
    this.gradients.forEach((visible, video) => {
      if (!visible || this.reducedMotion.matches) {
        video.pause();
        return;
      }
      void video.play().catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        console.error("Unable to play a Facebook card gradient:", error);
      });
    });
  };

  private addGradient(card: HTMLElement): void {
    card.classList.add("facebook-card--no-image");
    const video = document.createElement("video");
    video.src = gradientUrl;
    video.muted = true;
    video.loop = true;
    video.playsInline = true;
    video.preload = "metadata";
    video.tabIndex = -1;
    video.setAttribute("aria-hidden", "true");
    video.addEventListener("error", () => {
      this.gradientObserver.unobserve(video);
      this.gradients.delete(video);
      video.remove();
    }, { once: true });
    card.prepend(video);
    this.gradients.set(video, false);
    this.gradientObserver.observe(video);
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

    if (post.imageUrl) {
      const image = document.createElement("img");
      image.src = post.imageUrl;
      image.alt = "";
      image.loading = "lazy";
      image.decoding = "async";
      image.addEventListener("error", () => {
        image.remove();
        this.addGradient(card);
      }, { once: true });
      card.append(image);
    } else {
      this.addGradient(card);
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
