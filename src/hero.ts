import gradientUrl from "./assets/gradient.webm";

export class Hero {
  private gradientObserver: IntersectionObserver | null = null;
  private readonly listeners = new AbortController();
  private gradient: HTMLVideoElement | null = null;
  private heroIsVisible = true;

  constructor(private readonly root: HTMLElement) {}

  render(): void {
    this.root.innerHTML = `
      <section class="hero">
        <video
          class="hero-gradient"
          src="${gradientUrl}"
          aria-hidden="true"
          tabindex="-1"
          muted
          loop
          playsinline
          preload="auto"
        ></video>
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
    const gradient = hero?.querySelector<HTMLVideoElement>(".hero-gradient");
    if (!hero || !gradient) {
      throw new Error("The hero gradient video is missing.");
    }

    this.gradient = gradient;
    gradient.muted = true;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updateGradient = (): void => {
      if (!this.heroIsVisible || document.hidden || reducedMotion.matches) {
        gradient.pause();
        return;
      }

      void gradient.play().catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        console.error("Unable to play the hero gradient:", error);
      });
    };

    gradient.addEventListener("error", () => {
      console.error("Unable to load the hero gradient video:", gradient.error);
    }, { signal: this.listeners.signal });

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

    document.addEventListener("visibilitychange", updateGradient, { signal: this.listeners.signal });
    reducedMotion.addEventListener("change", updateGradient, { signal: this.listeners.signal });
    updateGradient();
  }

  destroy(): void {
    this.gradientObserver?.disconnect();
    this.listeners.abort();
    this.gradient?.pause();
  }
}
