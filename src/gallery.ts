import { GALLERY_ROW_LAYOUTS, getCollageSize, shuffle } from "./gallery-utils";

export class Gallery {
  private resizeObserver: ResizeObserver | null = null;
  private readonly handleResize = (): void => {
    if (!this.section || !this.collage) return;
    const { width, height } = this.section.getBoundingClientRect();
    this.collage.style.setProperty(
      "--collage-size",
      `${getCollageSize(width, height)}px`,
    );
  };
  private section: HTMLElement | null = null;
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

    const section = this.root.querySelector<HTMLElement>(".gallery-section");
    const collage = this.root.querySelector<HTMLDivElement>("#collage");
    if (!section || !collage) throw new Error("The gallery elements are missing.");
    this.section = section;
    this.collage = collage;

    const tileCount = GALLERY_ROW_LAYOUTS.reduce(
      (count, layout) => count + layout.length,
      0,
    );
    const shuffledImages = shuffle(galleryImages).slice(0, tileCount);
    let imageIndex = 0;
    GALLERY_ROW_LAYOUTS.forEach((layout) => {
      const row = document.createElement("div");
      row.className = "collage-row";

      layout.forEach((span) => {
        const tile = document.createElement("div");
        tile.className = "tile";
        tile.style.setProperty("--tile-span", String(span));

        const imageUrl = shuffledImages.length
          ? shuffledImages[imageIndex % shuffledImages.length]
          : undefined;
        imageIndex += 1;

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
        row.append(tile);
      });

      collage.append(row);
    });

    this.handleResize();
    if (typeof ResizeObserver !== "undefined") {
      this.resizeObserver = new ResizeObserver(this.handleResize);
      this.resizeObserver.observe(section);
    } else {
      window.addEventListener("resize", this.handleResize);
    }
  }

  destroy(): void {
    this.resizeObserver?.disconnect();
    window.removeEventListener("resize", this.handleResize);
  }
}
