import { Hero } from "./hero";
import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";

export class IcpepApp {
  private hero: Hero | null = null;

  constructor(private readonly root: HTMLDivElement) {}

  async start(): Promise<void> {
    this.render();
  }

  private render(): void {
    this.root.innerHTML = `
      <header id="site-header"></header>
      <main>
        <div id="hero"></div>
        <div id="site-footer"></div>
      </main>
    `;

    new SiteHeader(this.requireElement("#site-header")).render();
    this.hero = new Hero(this.requireElement("#hero"));
    this.hero.render();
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
  }
}
