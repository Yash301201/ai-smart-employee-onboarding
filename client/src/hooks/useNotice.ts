import { useCallback, useEffect, useState } from "react";

export function useNotice(durationMs = 3500) {
  const [notice, setNotice] = useState("");
  const showNotice = useCallback((message: string) => setNotice(message), []);
  useEffect(() => {
    if (!notice) return;
    const timeout = window.setTimeout(() => setNotice(""), durationMs);
    return () => window.clearTimeout(timeout);
  }, [notice, durationMs]);
  return { notice, showNotice };
}
