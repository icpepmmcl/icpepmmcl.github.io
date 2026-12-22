import { logoMonoUrl, renderSocialLinks } from "./shared-ui";

export class SiteHeader {
  constructor(private readonly root: HTMLElement) {}

  render(): void {
    this.root.innerHTML = `
      <header class="site-header">
        <nav class="site-nav" aria-label="Main navigation">
          <a class="site-nav__home" href="/" aria-label="Home">
            <img src="${logoMonoUrl}" alt="" />
          </a>
          ${renderSocialLinks("site-nav__links")}
        </nav>
      </header>
    `;
  }
}
