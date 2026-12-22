import { GRADIENT_URL } from "./shared-ui";

export class Hero {
  private gradientObserver: IntersectionObserver | null = null;
  private heroIsVisible = true;
  private gradientIsActive = true;

  constructor(private readonly root: HTMLElement) {}

  render(): void {
    this.root.innerHTML = `
      <section class="hero">
        <iframe
          class="hero-gradient"
          src="${GRADIENT_URL}"
          title="Decorative gradient background"
          aria-hidden="true"
          tabindex="-1"
          loading="lazy"
          allow="fullscreen"
        ></iframe>
        <div class="hero-copy">
          <div class="hero-copy__content">
            <p class="hero-copy__institute">
              Institute of Computer Engineers of the Philippines
            </p>
            <h1 class="hero-copy__college">Mapúa Malayan Colleges Laguna</h1>
          </div>
        </div>
      </section>
    `;

    this.bindGradientPlayback();
  }

  private bindGradientPlayback(): void {
    const hero = this.root.querySelector<HTMLElement>(".hero");
    const gradient = hero?.querySelector<HTMLIFrameElement>(".hero-gradient");
    if (!hero || !gradient) {
      return;
    }

    const gradientUrl = gradient.src;
    const updateGradient = (): void => {
      const shouldBeActive = this.heroIsVisible && !document.hidden;
      if (shouldBeActive === this.gradientIsActive) {
        return;
      }

      this.gradientIsActive = shouldBeActive;
      if (shouldBeActive) {
        gradient.src = gradientUrl;
      } else {
        gradient.style.visibility = "hidden";
        gradient.src = "about:blank";
      }
    };

    gradient.addEventListener("load", () => {
      if (this.gradientIsActive && gradient.src === gradientUrl) {
        gradient.style.visibility = "";
      }
    });

    if ("IntersectionObserver" in window) {
      this.gradientObserver = new IntersectionObserver(
        ([entry]) => {
          this.heroIsVisible = entry.isIntersecting;
          updateGradient();
        },
        { rootMargin: "200px 0px" },
      );
      this.gradientObserver.observe(hero);
    }

    document.addEventListener("visibilitychange", updateGradient);
  }

  destroy(): void {
    this.gradientObserver?.disconnect();
  }
}
