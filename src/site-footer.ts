export class SiteFooter {
  constructor(private readonly root: HTMLElement) {}

  render(): void {
    this.root.innerHTML = `
      <footer class="site-footer">
        <div class="site-footer__tools">
          <p class="site-footer__heading" id="officer-tools-heading">Officer tools</p>
          <span class="site-footer__divider" aria-hidden="true">|</span>
          <p class="site-footer__note">Sign-in required</p>
        </div>
        <span class="site-footer__rule" aria-hidden="true"></span>
        <nav class="site-footer__links" aria-labelledby="officer-tools-heading">
          <ul>
            <li>
              <a href="/ledger/" class="site-footer__ledger-link" aria-label="Ledger">Ledger</a>
            </li>
          </ul>
        </nav>
      </footer>
    `;
  }
}
