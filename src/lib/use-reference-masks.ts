import * as React from "react";
import { getReferenceMasks } from "./reference-masks.functions";
import type { ReferenceMask } from "./reference-masks.types";

export function useReferenceMasks() {
  const [rows, setRows] =
    React.useState<ReferenceMask[] | null>(null);

  const [error, setError] = React.useState(false);

  React.useEffect(() => {
    let disposed = false;
    let busy = false;

    const refresh = async () => {
      if (busy || disposed) return;
      busy = true;

      try {
        const result = await getReferenceMasks();

        if (!disposed) {
          setRows(result);
          setError(false);
        }
      } catch {
        if (!disposed) setError(true);
      } finally {
        busy = false;
      }
    };

    void refresh();

    const timer = window.setInterval(refresh, 30000);

    window.addEventListener("focus", refresh);

    return () => {
      disposed = true;
      window.clearInterval(timer);
      window.removeEventListener("focus", refresh);
    };
  }, []);

  return { rows, error };
}
