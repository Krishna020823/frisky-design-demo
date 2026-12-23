const $ = id => document.getElementById(id);
const still = matchMedia("(prefers-reduced-motion: reduce)");

// Look around: the viewer loads once the visitor gets close
const tour = $("walk");
let home = null, tourSeen = false;
function startTour() {
  if ($("drawing")) $("drawing").innerHTML = HomeWalk.planSvg();
  const buttons = Object.entries(HomeWalk.STOPS).filter(([, s]) => !s.small).map(([id, s]) => {
    const b = document.createElement("button");
    b.type = "button"; b.textContent = s.name; b.onclick = () => home.go(id);
    $("rooms").append(b);
    return [id, b];
  });
  let moves = 0;
  const ui = {
    show(id, s) {
      $("stopname").textContent = s.name; $("stopline").textContent = s.line;
      buttons.forEach(([k, b]) => {
        if (k !== id) return b.removeAttribute("aria-current");
        b.setAttribute("aria-current", "true");
        $("rooms").scrollTo({ left: b.offsetLeft - $("rooms").clientWidth / 2 + b.offsetWidth / 2, behavior: still.matches ? "auto" : "smooth" });
      });
      if (moves++ > 1) $("hint").classList.add("gone");
    },
    touched() { $("hint").textContent = "Tap a gold circle to move."; setTimeout(() => $("hint").classList.add("gone"), 4000); ui.touched = null; },
    fail() { $("hint").textContent = "That room didn't load. Check your connection and tap it again."; $("hint").classList.remove("gone"); },
  };
  try {
    home = HomeWalk.start(tour, ui);
    home.visible(tourSeen);
  } catch (err) {      // no 3D on this device: take the tour out
    tour.remove(); document.querySelectorAll('a[href="#walk"]').forEach(a => a.remove());
  }
}
let asked = false;
new IntersectionObserver(([e], o) => {
  if (!e.isIntersecting || asked) return;
  asked = true; o.disconnect();
  const s = document.createElement("script"); s.src = "walk.js"; s.onload = startTour; document.body.append(s);
}, { rootMargin: "150% 0px" }).observe(tour);
new IntersectionObserver(([e]) => { tourSeen = e.intersectionRatio >= .4; if (home) home.visible(tourSeen); }, { threshold: .4 }).observe(tour);

// Pictures: retry on a weak signal, because browsers do not try again by themselves
for (const img of document.images) {
  const retry = () => { const n = +(img.dataset.tries || 0) + 1; if (n > 4) return; img.dataset.tries = n; setTimeout(() => { img.src = img.getAttribute("src").split("?")[0] + "?try=" + n; }, n * 1200); };
  img.addEventListener("error", retry);
  if (img.complete && img.currentSrc && !img.naturalWidth) retry();
}

// Header: highlight the section on screen
const links = [...document.querySelectorAll(".top nav a")];
const spy = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) links.forEach(a => a.hash === "#" + e.target.id ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current"));
}), { rootMargin: "-50% 0px -50% 0px" });
document.querySelectorAll(".screen").forEach(s => spy.observe(s));
