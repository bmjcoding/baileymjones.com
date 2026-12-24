import { createRoot } from "react-dom/client";

// Each room has its own stylesheet, scoped by a [data-room] rule so neither can affect the other. data-room is set here, before
// the first render. Basalt's stylesheet arrives later with the lazily loaded specimen board; layers.css declares the layer order
// first so it always sits below the cockpit's own rules.
import "./cockpit/layers.css";
import "kit/app.css";
import "./site.css";
import "./run.css";
import "./cockpit/deck.css";
import { App } from "./App";
import "./theme-color";

document.documentElement.setAttribute("data-room", /^#(\/|plain$)/.test(location.hash) ? "cockpit" : "sandbox");
document.title = "Bailey M. Jones";
createRoot(document.getElementById("root")!).render(<App />);
