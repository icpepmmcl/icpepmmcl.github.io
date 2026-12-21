import "./style.css";

const collageElement = document.querySelector<HTMLDivElement>("#collage");

if (!collageElement) {
  throw new Error("The collage container is missing.");
}

const collage = collageElement;
let collageIsVisible = true;

const updateCollagePlayback = () => {
  collage.classList.toggle(
    "collage--paused",
    !collageIsVisible || document.hidden,
  );
};

document.addEventListener("visibilitychange", updateCollagePlayback);

if ("IntersectionObserver" in window) {
  const animationObserver = new IntersectionObserver(
    ([entry]) => {
      collageIsVisible = entry.isIntersecting;
      updateCollagePlayback();
    },
    { rootMargin: "100px 0px" },
  );
  animationObserver.observe(collage);

  const hero = document.querySelector<HTMLElement>(".hero");
  const heroGradient = hero?.querySelector<HTMLIFrameElement>(".hero-gradient");

  if (hero && heroGradient) {
    const gradientUrl = heroGradient.src;
    let heroIsVisible = true;
    let gradientIsActive = true;

    heroGradient.addEventListener("load", () => {
      if (gradientIsActive && heroGradient.src === gradientUrl) {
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

    const gradientObserver = new IntersectionObserver(
      ([entry]) => {
        heroIsVisible = entry.isIntersecting;
        updateGradient();
      },
      { rootMargin: "200px 0px" },
    );

    gradientObserver.observe(hero);
    document.addEventListener("visibilitychange", updateGradient);
  }
}

const galleryImages = Object.values(
  import.meta.glob<string>(
    "./assets/gallery/*.{avif,gif,jpeg,jpg,png,webp}",
    {
      eager: true,
      import: "default",
      query: "?url",
    },
  ),
);

const rowLayouts = [
  [3, 3, 2, 4],
  [2, 4, 3, 3],
  [4, 2, 3, 3],
  [3, 2, 4, 3],
  [4, 3, 2, 3],
  [2, 3, 4, 3],
];
const shuffledImages = shuffle([...galleryImages]);

rowLayouts.forEach((layout, rowIndex) => {
  const row = document.createElement("div");
  row.className = "marquee-row";

  const track = document.createElement("div");
  track.className = "marquee-track";
  track.style.setProperty("--marquee-duration", `${32 + rowIndex * 5}s`);

  const group = document.createElement("div");
  group.className = "marquee-group";

  layout.forEach((span, tileIndex) => {
    const tile = document.createElement("div");
    tile.className = "tile";
    tile.style.setProperty("--tile-span", String(span));

    const imageIndex = rowIndex * layout.length + tileIndex;
    const imageUrl = shuffledImages.length
      ? shuffledImages[imageIndex % shuffledImages.length]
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
  collage.append(row);
});

function shuffle<T>(items: T[]): T[] {
  for (let index = items.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [items[index], items[randomIndex]] = [items[randomIndex], items[index]];
  }

  return items;
}
