(() => {
  const year = document.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());
  const gallery = document.getElementById("screenshot-gallery");
  const prev = document.getElementById("gallery-prev");
  const next = document.getElementById("gallery-next");
  if (!gallery || !prev || !next) return;
  const controls = prev.parentElement;
  controls.hidden = false;
  const update = () => {
    prev.disabled = gallery.scrollLeft <= 2;
    next.disabled = gallery.scrollLeft + gallery.clientWidth >= gallery.scrollWidth - 2;
  };
  const scroll = direction => {
    const card = gallery.querySelector("li");
    const gap = Number.parseFloat(getComputedStyle(gallery).columnGap) || 0;
    gallery.scrollBy({left: direction * (card.getBoundingClientRect().width + gap), behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth"});
  };
  prev.addEventListener("click", () => scroll(-1));
  next.addEventListener("click", () => scroll(1));
  gallery.addEventListener("scroll", update, {passive:true});
  window.addEventListener("resize", update);
  update();
})();
