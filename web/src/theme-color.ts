// Keeps <meta name="theme-color"> (a phone's browser bars) matched to the page background as the theme or room changes. It reads
// the computed background, so it can't drift from the stylesheets. index.html carries the dark value for the first paint.
const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]') ?? document.head.appendChild(Object.assign(document.createElement("meta"), { name: "theme-color" }));
const paint = () => { meta.content = getComputedStyle(document.documentElement).backgroundColor; };
requestAnimationFrame(paint);
new MutationObserver(() => requestAnimationFrame(paint)).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "data-room"] });
