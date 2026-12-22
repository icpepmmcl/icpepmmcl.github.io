import { GALLERY_ROW_LAYOUTS, shuffle } from "./gallery-utils";

export class Gallery {
  private galleryObserver: IntersectionObserver | null = null;
  private isVisible = true;

  constructor(private readonly root: HTMLElement) {}

  render(): void {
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

    this.root.innerHTML = `
      <section class="gallery-section" aria-label="Photo gallery">
        <div class="collage" id="collage" aria-hidden="true"></div>
      </section>
    `;

    const collage = this.root.querySelector<HTMLDivElement>("#collage");
    if (!collage) {
      return;
    }

    const shuffledImages = shuffle(galleryImages);
    GALLERY_ROW_LAYOUTS.forEach((layout, rowIndex) => {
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

    this.bindPlayback(collage);
  }

  private bindPlayback(collage: HTMLElement): void {
    const updatePlayback = (): void => {
      collage.classList.toggle(
        "collage--paused",
        !this.isVisible || document.hidden,
      );
    };

    document.addEventListener("visibilitychange", updatePlayback);
    if ("IntersectionObserver" in window) {
      this.galleryObserver = new IntersectionObserver(
        ([entry]) => {
          this.isVisible = entry.isIntersecting;
          updatePlayback();
        },
        { rootMargin: "100px 0px" },
      );
      this.galleryObserver.observe(collage);
    }
  }

  destroy(): void {
    this.galleryObserver?.disconnect();
  }
}
