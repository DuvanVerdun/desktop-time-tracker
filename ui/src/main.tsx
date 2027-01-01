import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/figtree";
import "@fontsource/instrument-serif";
import { App } from "./App";
import { applyTheme, readTheme } from "./model/theme";
import "./styles.css";
import "./shared/shared.css";
import "./page/page.css";
import "./overview/overview.css";
import "./overview/donut.css";
import "./overview/wave.css";
import "./overview/month.css";
import "./overview/pattern.css";
import "./timeline/cards.css";
import "./timeline/list.css";
import "./timeline/details.css";
import "./settings/settings.css";
import "./search/search.css";

const root = document.getElementById("root");
if (!root) throw new Error("The page has no #root element.");

if (import.meta.env.MODE === "sample") {
  const { startSampleTracker } = await import("./sample/tracker");
  startSampleTracker();
}

applyTheme(readTheme());
createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
