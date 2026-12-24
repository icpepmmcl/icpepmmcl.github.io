export class SiteFooter {
  constructor(private readonly root: HTMLElement) {}

  render(): void {
    this.root.innerHTML = `
      <footer class="site-footer">
        <div class="site-footer__tools">
          <p class="site-footer__heading" id="officer-tools-heading">SERVICES</p>
          <span class="site-footer__divider" aria-hidden="true">|</span>
          <p class="site-footer__note">Built by students, for students.</p>
        </div>
        <span class="site-footer__rule" aria-hidden="true"></span>
        <nav class="site-footer__links" aria-labelledby="officer-tools-heading">
          <ul>
            <li>
              <a href="/privacy/" class="site-footer__ledger-link" aria-label="Privacy">Privacy Policy</a>
              <a href="/ledger/" class="site-footer__ledger-link" aria-label="Ledger">Ledger</a>
            </li>
          </ul>
        </nav>
      </footer>
    `;
  }
}
