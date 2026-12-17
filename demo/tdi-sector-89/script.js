const JAY = "918800104480";
const $ = id => document.getElementById(id);

// Site visit: check the form, then open WhatsApp with the request typed in. The visitor presses Send.
const form = $("form"), day = $("day");
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
day.min = iso(new Date());

function check(input, ok) {
  $(input.id + "-err").hidden = ok;
  input.setAttribute("aria-invalid", !ok);
  return ok;
}
const nameOk = () => check($("name"), $("name").value.trim() !== "");
const dayOk = () => check(day, day.value >= iso(new Date()));

$("name").addEventListener("input", () => { if (!$("name-err").hidden) nameOk(); });
day.addEventListener("change", dayOk);

form.addEventListener("submit", e => {
  e.preventDefault();
  const a = nameOk(), b = dayOk();
  if (!a) return $("name").focus();
  if (!b) return day.focus();
  const when = new Date(day.value + "T12:00").toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" });
  const text = `Hi Jay, I'm ${$("name").value.trim()}. I'd like to see the 4 BHK floor in TDI, Sector 89.\n\n${form.how.value}: ${when}, ${form.time.value.toLowerCase()}`;
  location.href = `https://wa.me/${JAY}?text=${encodeURIComponent(text)}`;
});

// Share with family: the phone's own share sheet, or copy the link
$("share").addEventListener("click", async () => {
  const label = $("share").querySelector("span"), old = "Send this page to family";
  const url = location.href.split("#")[0];
  try {
    if (navigator.share) return await navigator.share({ title: "4 BHK floor in TDI, Sector 89", url });
    await navigator.clipboard.writeText(url);
    label.textContent = "Link copied";
  } catch (err) {
    if (err.name === "AbortError") return;
    label.textContent = "Copy it from the address bar";
  }
  setTimeout(() => { label.textContent = old; }, 3000);
});

// Videos: each plays by itself while its screen is in view, and stays paused if the visitor pressed pause
const still = matchMedia("(prefers-reduced-motion: reduce)");
document.querySelectorAll(".playbtn").forEach(btn => {
  const film = $(btn.dataset.for);
  let byHand = still.matches || (navigator.connection && navigator.connection.saveData);
  const label = () => { btn.classList.toggle("playing", !film.paused); btn.setAttribute("aria-label", film.paused ? "Play video" : "Pause video"); };
  const play = () => film.play().catch(() => {});       // a phone in low power mode may refuse: the play button stays
  film.addEventListener("play", label); film.addEventListener("pause", label);
  btn.addEventListener("click", () => { byHand = !film.paused; if (film.paused) play(); else film.pause(); });
  new IntersectionObserver(([e]) => { if (e.intersectionRatio < .5) film.pause(); else if (!byHand) play(); }, { threshold: .5 }).observe(film.closest("section"));
});

// Look around and floor plan: the viewer loads once the visitor gets close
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
  } catch (err) {      // no 3D on this device: take the tour out, the film and the plan still show everything
    tour.remove(); document.querySelectorAll('a[href="#walk"]').forEach(a => { a.href = $("plan") ? "#plan" : "#details"; a.textContent = $("plan") ? "See the floor plan" : "See the details"; });
  }
}
let asked = false;
new IntersectionObserver(([e], o) => {
  if (!e.isIntersecting || asked) return;
  asked = true; o.disconnect();
  const s = document.createElement("script"); s.src = "walk.js"; s.onload = startTour; document.body.append(s);
}, { rootMargin: "150% 0px" }).observe(tour);
new IntersectionObserver(([e]) => { tourSeen = e.intersectionRatio >= .4; if (home) home.visible(tourSeen); }, { threshold: .4 }).observe(tour);

if ($("zoom")) $("zoom").addEventListener("click", () => {
  if (!window.HomeWalk) return;
  $("big").querySelector(".scroll").innerHTML = HomeWalk.planSvg();
  $("big").showModal();
});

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
