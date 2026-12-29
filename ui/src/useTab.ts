import { useEffect, useState } from "react";

/** The tabs of the page, in order. */
export const TABS = ["Daily Totals", "Timeline", "Categories", "Settings"] as const;

/** One tab of the page. */
export type Tab = (typeof TABS)[number];

function toHash(tab: Tab): string {
  return `#${tab.toLowerCase().replaceAll(" ", "-")}`;
}

function readTab(): Tab {
  return TABS.find((tab) => toHash(tab) === window.location.hash) ?? TABS[0];
}

/** Remembers the open tab in the address, so reloading and going back work. */
export function useTab(): [Tab, (tab: Tab) => void] {
  const [tab, setTab] = useState(readTab);
  useEffect(() => {
    const onChange = () => {
      setTab(readTab());
    };
    window.addEventListener("hashchange", onChange);
    return () => {
      window.removeEventListener("hashchange", onChange);
    };
  }, []);
  const open = (next: Tab) => {
    window.location.hash = toHash(next);
    setTab(next);
  };
  return [tab, open];
}
