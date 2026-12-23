import { Hero } from "./hero";
import { Gallery } from "./gallery";
import { FacebookFeed } from "./facebook-feed";
import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";

export class IcpepApp {
  private hero: Hero | null = null;
  private gallery: Gallery | null = null;
  private facebookFeed: FacebookFeed | null = null;

  constructor(private readonly root: HTMLDivElement) {}

  async start(): Promise<void> {
    this.render();
  }

  private render(): void {
    this.root.innerHTML = `
      <header id="site-header"></header>
      <main>
        <div id="hero"></div>
        <div id="gallery"></div>
        <div id="facebook-feed"></div>
        <div id="site-footer"></div>
      </main>
    `;

    new SiteHeader(this.requireElement("#site-header")).render();
    this.hero = new Hero(this.requireElement("#hero"));
    this.hero.render();
    this.gallery = new Gallery(this.requireElement("#gallery"));
    this.gallery.render();
    this.facebookFeed = new FacebookFeed(this.requireElement("#facebook-feed"));
    this.facebookFeed.render();
    new SiteFooter(this.requireElement("#site-footer")).render();
  }

  private requireElement(selector: string): HTMLElement {
    const element = this.root.querySelector<HTMLElement>(selector);
    if (!element) {
      throw new Error(`The required app element "${selector}" is missing.`);
    }
    return element;
  }

  destroy(): void {
    this.hero?.destroy();
    this.gallery?.destroy();
    this.facebookFeed?.destroy();
  }
}
