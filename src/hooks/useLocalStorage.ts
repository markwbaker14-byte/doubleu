import { useEffect, useState } from "react";

export function useLocalStorage(key: string, fallback = ""): [string, (v: string) => void] {
  const [value, setValue] = useState<string>(() => localStorage.getItem(key) ?? fallback);
  useEffect(() => {
    localStorage.setItem(key, value);
  }, [key, value]);
  return [value, setValue];
}
