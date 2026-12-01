// The browser's bar takes the page's own ground (a phone's address and status bars), and follows it as the theme and the room
// change: #0a0a0b in dark; #f4f4f0 on the front page and #f4f3ef in the cockpit in light. It reads the color the page has drawn,
// so it can't disagree with the sheets. Nothing is stored. index.html carries the dark value for the first paint.
const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]') ?? document.head.appendChild(Object.assign(document.createElement("meta"), { name: "theme-color" }));
const paint = () => { meta.content = getComputedStyle(document.documentElement).backgroundColor; };
requestAnimationFrame(paint);
new MutationObserver(() => requestAnimationFrame(paint)).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "data-room"] });
