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
  const text = `Hi Jay, I'm ${$("name").value.trim()}. I'd like to see The Ritz, Sector 85.\n\n${form.how.value}: ${when}, ${form.time.value.toLowerCase()}`;
  location.href = `https://wa.me/${JAY}?text=${encodeURIComponent(text)}`;
});

// Share with family: the phone's own share sheet, or copy the link
$("share").addEventListener("click", async () => {
  const label = $("share").querySelector("span"), old = "Send this page to family";
  const url = location.href.split("#")[0];
  try {
    if (navigator.share) return await navigator.share({ title: "The Ritz, Sector 85", url });
    await navigator.clipboard.writeText(url);
    label.textContent = "Link copied";
  } catch (err) {
    if (err.name === "AbortError") return;
    label.textContent = "Copy it from the address bar";
  }
  setTimeout(() => { label.textContent = old; }, 3000);
});

// Gallery: swipe on phones, names and arrows on laptops
const track = $("track"), slides = [...track.children];
const still = matchMedia("(prefers-reduced-motion: reduce)");
let at = 0;
const show = i => track.scrollTo({ left: slides[i].offsetLeft, behavior: still.matches ? "auto" : "smooth" });

const names = slides.map((s, i) => {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = s.dataset.name;
  b.onclick = () => show(i);
  $("rail").append(b);
  return b;
});

function mark(i) {
  at = i;
  slides.forEach((s, n) => s.classList.toggle("on", n === i));
  names.forEach((b, n) => n === i ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current"));
  $("count").textContent = `${i + 1} of ${slides.length}`;
  $("prev").disabled = i === 0;
  $("next").disabled = i === slides.length - 1;
}
const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) mark(slides.indexOf(e.target)); }), { root: track, threshold: .6 });
slides.forEach(s => seen.observe(s));
$("prev").onclick = () => show(Math.max(0, at - 1));
$("next").onclick = () => show(Math.min(slides.length - 1, at + 1));
addEventListener("resize", () => track.scrollTo({ left: slides[at].offsetLeft, behavior: "auto" }));

// Pictures: on a weak signal a download can fail, and browsers do not try again by themselves. Retry up to 4 times.
function retry(img) {
  const n = +(img.dataset.tries || 0) + 1;
  if (n > 4) return;
  img.dataset.tries = n;
  setTimeout(() => {
    const again = u => u.split("?")[0] + "?try=" + n;
    img.closest("picture")?.querySelectorAll("source").forEach(x => { x.srcset = again(x.getAttribute("srcset")); });
    img.src = again(img.getAttribute("src"));
  }, n * 1200);
}
for (const img of document.images) {
  img.addEventListener("error", () => retry(img));
  if (img.complete && img.currentSrc && !img.naturalWidth) retry(img);
}
// Fetch the gallery in the background once the page itself is ready, so swiping never waits
const early = () => slides.forEach(s => { s.querySelector("img").loading = "eager"; });
if (document.readyState === "complete") early(); else addEventListener("load", early);

// Header: highlight the section on screen
const links = [...document.querySelectorAll(".top nav a")];
const spy = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) links.forEach(a => a.hash === "#" + e.target.id ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current"));
}), { rootMargin: "-50% 0px -50% 0px" });
document.querySelectorAll(".screen").forEach(s => spy.observe(s));

// Walkthrough: plays by itself while its screen is in view, and stops when you leave.
// Stays still if the visitor pressed pause, asked for less motion, or is saving data.
const walk = $("walk"), walkBtn = $("walkbtn");
let byHand = still.matches || (navigator.connection && navigator.connection.saveData);
const label = () => {
  walkBtn.classList.toggle("playing", !walk.paused);
  walkBtn.setAttribute("aria-label", walk.paused ? "Play video" : "Pause video");
};
const play = () => walk.play().catch(() => {}); // a phone in low power mode may refuse: the play button stays
walk.addEventListener("play", label);
walk.addEventListener("pause", label);
walkBtn.addEventListener("click", () => {
  byHand = !walk.paused;
  if (walk.paused) play(); else walk.pause();
});
new IntersectionObserver(([e]) => {
  if (e.intersectionRatio < .5) walk.pause(); else if (!byHand) play();
}, { threshold: .5 }).observe($("video"));

// Floor walk: the 3D code loads only when the visitor gets close, then walks from room to room while in view
const plan = $("plan");
let floorWalk = null, planSeen = false;

function roomButtons(names, go) {
  const set = names.map((n, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = n;
    b.onclick = () => go(i);
    $("rooms").append(b);
    return b;
  });
  return (i, playing) => {
    const [name, line] = FloorWalk.lines[i];
    $("roomname").textContent = name;
    $("roomline").textContent = line;
    set.forEach((b, n) => n === i ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current"));
    $("wplay").classList.toggle("playing", playing);
    $("wplay").setAttribute("aria-label", playing ? "Pause the walk" : "Play the walk");
  };
}

function startWalk() {
  const show = roomButtons(FloorWalk.lines.map(l => l[0]), i => floorWalk.go(i, true));
  try {
    floorWalk = FloorWalk.start($("model"), { show });
    $("wprev").onclick = floorWalk.prev;
    $("wnext").onclick = floorWalk.next;
    $("wplay").onclick = floorWalk.toggle;
    floorWalk.visible(planSeen);
  } catch (err) { // no 3D on this device: show the flat plan instead
    $("flat").innerHTML = `<div style="height:100%;background:var(--cream);padding:10px">${FloorWalk.flatPlan()}</div>`;
    $("flat").hidden = false;
    for (const id of ["model", "rooms", "walksteps", "zoom"]) $(id).hidden = true;
  }
}

let asked = false;
function loadWalk() {
  if (asked) return;
  asked = true;
  const s = document.createElement("script");
  s.src = "plan.js";
  s.onload = startWalk;
  document.body.append(s);
}
new IntersectionObserver(([e], o) => { if (e.isIntersecting) { loadWalk(); o.disconnect(); } }, { rootMargin: "120% 0px" }).observe(plan);
new IntersectionObserver(([e]) => {
  planSeen = e.intersectionRatio >= .4;
  if (floorWalk) floorWalk.visible(planSeen);
}, { threshold: .4 }).observe(plan);

$("zoom").addEventListener("click", () => {
  if (!window.FloorWalk) return;
  $("big").querySelector(".scroll").innerHTML = FloorWalk.flatPlan();
  $("big").showModal();
});
