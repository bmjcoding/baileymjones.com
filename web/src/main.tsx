import { createRoot } from "react-dom/client";

// Two rooms, two sheets. The sandbox is p9-run's own sheet and nothing else; the cockpit is its own sheet too. Basalt's stylesheet
// comes with the specimen board inside the cockpit, which loads lazily (layers.css declares its layer first, so it sits below the
// cockpit's resets whenever it arrives). Each sheet is wrapped in one rule keyed on the room the visitor is in, so neither can touch
// the other; the room is set here, before anything is drawn.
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
