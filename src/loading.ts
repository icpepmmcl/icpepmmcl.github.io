const LOADER_KEY = "icpep-mmcl-loaded";

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function reveal(): void {
  void document.body.offsetHeight;
  document.body.classList.add("site-animate");
  window.setTimeout(() => {
    document.documentElement.classList.remove("is-loading");
  }, 1900);
}

async function hideLoader(loader: HTMLElement, fadeMs = 700): Promise<void> {
  loader.style.transitionDuration = `${fadeMs}ms`;
  loader.classList.add("loaded");
  await wait(fadeMs);
  loader.remove();
  reveal();
}

export async function startSite(initApp: () => Promise<void>): Promise<void> {
  const loader = document.getElementById("loading-screen");
  const isRefresh = performance
    .getEntriesByType("navigation")
    .some((entry) => (entry as PerformanceNavigationTiming).type === "reload");
  const firstVisit = !isRefresh && sessionStorage.getItem(LOADER_KEY) === null;
  sessionStorage.setItem(LOADER_KEY, "true");

  const pageReady = initApp().catch((error: unknown) => {
    console.error(error);
  });

  if (!loader || prefersReducedMotion()) {
    loader?.remove();
    await pageReady;
    reveal();
    return;
  }

  if (!firstVisit) {
    loader.querySelector("img")?.style.setProperty("transition", "none");
  }
  void loader.offsetWidth;
  document.body.classList.add("site-loaded");

  await Promise.all([pageReady, wait(firstVisit ? 2000 : 150)]);
  await hideLoader(loader, firstVisit ? 700 : 250);
}
