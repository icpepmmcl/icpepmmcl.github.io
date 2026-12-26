/** Draws the page scrollbar over the content, so it never shifts the layout. */
export function startPageScrollbar(): void {
  const root = document.documentElement;
  const bar = document.createElement("div");
  bar.className = "page-scrollbar";
  bar.setAttribute("aria-hidden", "true");
  bar.hidden = true;
  const thumb = document.createElement("div");
  thumb.className = "page-scrollbar__thumb";
  bar.append(thumb);
  document.body.append(bar);

  let frame = 0;
  const update = (): void => {
    frame = 0;
    const view = root.clientHeight;
    const overflow = root.scrollHeight - view;
    bar.hidden = overflow <= 1;
    if (bar.hidden) return;
    const size = Math.max(40, (view * view) / root.scrollHeight);
    thumb.style.height = `${size}px`;
    thumb.style.transform = `translateY(${(root.scrollTop / overflow) * (view - size)}px)`;
  };
  const schedule = (): void => {
    frame ||= requestAnimationFrame(update);
  };
  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule);
  new ResizeObserver(schedule).observe(document.body);

  let drag: { pointer: number; y: number; scroll: number } | null = null;
  thumb.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    event.preventDefault();
    drag = { pointer: event.pointerId, y: event.clientY, scroll: root.scrollTop };
    thumb.setPointerCapture(event.pointerId);
  });
  thumb.addEventListener("pointermove", (event) => {
    if (drag?.pointer !== event.pointerId) return;
    const ratio =
      (root.scrollHeight - root.clientHeight) / (root.clientHeight - thumb.offsetHeight);
    window.scrollTo({ top: drag.scroll + (event.clientY - drag.y) * ratio, behavior: "instant" });
  });
  const stop = (): void => {
    drag = null;
  };
  thumb.addEventListener("pointerup", stop);
  thumb.addEventListener("pointercancel", stop);
  schedule();
}
