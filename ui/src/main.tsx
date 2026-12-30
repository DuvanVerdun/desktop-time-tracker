import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/figtree";
import "@fontsource/instrument-serif";
import { App } from "./App";
import "./styles.css";
import { applyTheme, readTheme } from "./theme";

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
