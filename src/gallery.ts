import { GALLERY_ROW_LAYOUTS, shuffle } from "./gallery-utils";

export class Gallery {
  private galleryObserver: IntersectionObserver | null = null;
  private isVisible = true;
  private readonly handleVisibilityChange = (): void => {
    this.updatePlayback();
  };
  private collage: HTMLElement | null = null;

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
      <section class="gallery-section" aria-labelledby="gallery-heading">
        <div class="collage" id="collage" aria-hidden="true"></div>
        <div class="gallery-content">
          <h2 id="gallery-heading">Our purpose</h2>
          <ul class="gallery-purpose">
            <li>To involve members in activities that will enrich their academic experience in MMCL.</li>
            <li>To provide members and other stakeholders information on latest advances in Computer Technology.</li>
            <li>To inculcate a sense of excellence and virtue in its members.</li>
          </ul>
        </div>
      </section>
    `;

    const collage = this.root.querySelector<HTMLDivElement>("#collage");
    if (!collage) {
      return;
    }
    this.collage = collage;

    const tileCount = GALLERY_ROW_LAYOUTS.reduce(
      (count, layout) => count + layout.length,
      0,
    );
    const shuffledImages = shuffle(galleryImages).slice(0, tileCount);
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
    document.addEventListener("visibilitychange", this.handleVisibilityChange);
    if ("IntersectionObserver" in window) {
      this.galleryObserver = new IntersectionObserver(
        ([entry]) => {
          this.isVisible = entry.isIntersecting;
          this.updatePlayback();
        },
        { rootMargin: "100px 0px" },
      );
      this.galleryObserver.observe(collage);
    }
  }

  private updatePlayback(): void {
    this.collage?.classList.toggle(
      "collage--paused",
      !this.isVisible || document.hidden,
    );
  }

  destroy(): void {
    this.galleryObserver?.disconnect();
    document.removeEventListener(
      "visibilitychange",
      this.handleVisibilityChange,
    );
  }
}
