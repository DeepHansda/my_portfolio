import * as React from "react";

/**
 * Defensive cleanup for Radix UI Dialog/AlertDialog when exit animations or
 * route transitions interrupt react-remove-scroll / DismissableLayer cleanup.
 */
export function useResetBodyScrollLock(open?: boolean) {
  React.useEffect(() => {
    const scheduleReset = () =>
      window.setTimeout(() => {
        const hasOpenDialog = document.querySelector(
          '[data-state="open"][role="dialog"], [data-state="open"][role="alertdialog"]',
        );
        if (!hasOpenDialog) {
          document.body.style.pointerEvents = "";
          document.body.style.overflow = "";
          document.body.removeAttribute("data-scroll-locked");
        }
      }, 150);

    if (!open) {
      const timer = scheduleReset();
      return () => window.clearTimeout(timer);
    }

    return () => {
      scheduleReset();
    };
  }, [open]);
}
