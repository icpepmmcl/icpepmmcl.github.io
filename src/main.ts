import "./style.css";

/* --------------------------------------------------------------
   LOADING SCREEN
-------------------------------------------------------------- */

const loadingScreen = document.querySelector<HTMLElement>(
  "#loading-screen"
);

const wait = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

const startSite = async () => {
  const hasLoaded = sessionStorage.getItem("icpep-mmcl-loaded");

  const prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  // No loading element or reduced motion → skip straight to content.
  if (!loadingScreen || prefersReducedMotion) {
    loadingScreen?.remove();
    document.body.classList.add("site-animate");
    sessionStorage.setItem("icpep-mmcl-loaded", "true");
    return;
  }

  if (!hasLoaded) {
    // ---------- FIRST VISIT ----------
    // 1. Logo fades from 0% → 100% over 2s (driven by CSS once
    //    .site-loaded is added).
    document.body.classList.add("site-loaded");

    await wait(2000);

    // 2. Fade the black loading screen out.
    loadingScreen.classList.add("loaded");
    await wait(700);

    // 3. Remove the loader, then run the staggered content reveal.
    loadingScreen.remove();
    document.body.classList.add("site-animate");

    sessionStorage.setItem("icpep-mmcl-loaded", "true");
  } else {
    // ---------- RELOAD / RETURNING VISIT ----------
    // Show a consistent loading screen (black bg + logo) briefly,
    // then fade out and reveal content.
    document.body.classList.add("site-loaded");
    loadingScreen.classList.add("loaded");

    await wait(500);

    loadingScreen.remove();
    document.body.classList.add("site-animate");
  }
};

if (document.readyState === "complete") {
  startSite();
} else {
  window.addEventListener("load", startSite, { once: true });
}

/* --------------------------------------------------------------
   COLLAGE PLAYBACK CONTROL
-------------------------------------------------------------- */

const collageElement = document.querySelector<HTMLDivElement>(
  "#collage"
);

// The gallery section is commented out in the HTML right now,
// so bail out gracefully instead of throwing.
if (collageElement) {
  const collage = collageElement;
  let collageIsVisible = true;

  const updateCollagePlayback = () => {
    collage.classList.toggle(
      "collage--paused",
      !collageIsVisible || document.hidden
    );
  };

  document.addEventListener(
    "visibilitychange",
    updateCollagePlayback
  );

  if ("IntersectionObserver" in window) {
    const animationObserver = new IntersectionObserver(
      ([entry]) => {
        collageIsVisible = entry.isIntersecting;
        updateCollagePlayback();
      },
      { rootMargin: "100px 0px" }
    );

    animationObserver.observe(collage);
  }
}

/* --------------------------------------------------------------
   HERO GRADIENT PLAYBACK CONTROL
-------------------------------------------------------------- */

const hero = document.querySelector<HTMLElement>(".hero");

const heroGradient = hero?.querySelector<HTMLIFrameElement>(
  ".hero-gradient"
);

if (hero && heroGradient) {
  const gradientUrl = heroGradient.src;

  let heroIsVisible = true;
  let gradientIsActive = true;

  heroGradient.addEventListener("load", () => {
    if (
      gradientIsActive &&
      heroGradient.src === gradientUrl
    ) {
      heroGradient.style.visibility = "";
    }
  });

  const updateGradient = () => {
    const shouldBeActive = heroIsVisible && !document.hidden;

    if (shouldBeActive === gradientIsActive) {
      return;
    }

    gradientIsActive = shouldBeActive;

    if (shouldBeActive) {
      heroGradient.src = gradientUrl;
    } else {
      heroGradient.style.visibility = "hidden";
      heroGradient.src = "about:blank";
    }
  };

  if ("IntersectionObserver" in window) {
    const gradientObserver = new IntersectionObserver(
      ([entry]) => {
        heroIsVisible = entry.isIntersecting;
        updateGradient();
      },
      { rootMargin: "200px 0px" }
    );

    gradientObserver.observe(hero);
  }

  document.addEventListener(
    "visibilitychange",
    updateGradient
  );
}

/* --------------------------------------------------------------
   GALLERY IMAGE COLLECTION
-------------------------------------------------------------- */

const galleryImages = Object.values(
  import.meta.glob<string>(
    "./assets/gallery/*.{avif,gif,jpeg,jpg,png,webp}",
    {
      eager: true,
      import: "default",
      query: "?url"
    }
  )
);

/* --------------------------------------------------------------
   COLLAGE ROW LAYOUTS
-------------------------------------------------------------- */

const rowLayouts = [
  [3, 3, 2, 4],
  [2, 4, 3, 3],
  [4, 2, 3, 3],
  [3, 2, 4, 3],
  [4, 3, 2, 3],
  [2, 3, 4, 3]
];

const shuffledImages = shuffle([...galleryImages]);

/* --------------------------------------------------------------
   GENERATE COLLAGE
-------------------------------------------------------------- */

if (collageElement) {
  rowLayouts.forEach((layout, rowIndex) => {
    const row = document.createElement("div");
    row.className = "marquee-row";

    const track = document.createElement("div");
    track.className = "marquee-track";

    track.style.setProperty(
      "--marquee-duration",
      `${32 + rowIndex * 5}s`
    );

    const group = document.createElement("div");
    group.className = "marquee-group";

    layout.forEach((span, tileIndex) => {
      const tile = document.createElement("div");
      tile.className = "tile";

      tile.style.setProperty(
        "--tile-span",
        String(span)
      );

      const imageIndex =
        rowIndex * layout.length + tileIndex;

      const imageUrl = shuffledImages.length
        ? shuffledImages[
            imageIndex % shuffledImages.length
          ]
        : undefined;

      if (imageUrl) {
        const image = document.createElement("img");

        image.src = imageUrl;
        image.alt = "";
        image.loading = "lazy";
        image.decoding = "async";
        image.fetchPriority = "low";

        tile.append(image);
      } else {
        tile.classList.add("tile--empty");
      }

      group.append(tile);
    });

    track.append(group, group.cloneNode(true));
    row.append(track);
    collageElement.append(row);
  });
}

/* --------------------------------------------------------------
   IMAGE SHUFFLE
-------------------------------------------------------------- */

function shuffle<T>(items: T[]): T[] {
  for (
    let index = items.length - 1;
    index > 0;
    index -= 1
  ) {
    const randomIndex = Math.floor(
      Math.random() * (index + 1)
    );

    [items[index], items[randomIndex]] = [
      items[randomIndex],
      items[index]
    ];
  }

  return items;
}