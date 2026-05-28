import { useState, useLayoutEffect } from "react";

const KEY = "lentera_dark_mode";

export function useDarkMode() {
  const [dark, setDark] = useState(() => localStorage.getItem(KEY) === "1");

  useLayoutEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    localStorage.setItem(KEY, dark ? "1" : "0");
  }, [dark]);

  return { dark, toggleDark: () => setDark((d) => !d) };
}
