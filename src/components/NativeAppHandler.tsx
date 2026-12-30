"use client";

import { useEffect, useRef } from "react";
import { useRouter, usePathname } from "next/navigation";
import { Capacitor } from "@capacitor/core";
import { App as CapApp } from "@capacitor/app";

const MODAL_CLOSE_SELECTOR =
  "[data-modal-close], .fixed button[title='Close'], .fixed button[aria-label='Close'], .fixed button[aria-label='Close modal']";

function getEffectiveZIndex(el: Element): number {
  let maxZ = 0;
  let current: HTMLElement | null = el as HTMLElement;
  while (current && current !== document.body) {
    const z = Number.parseInt(window.getComputedStyle(current).zIndex, 10);
    if (Number.isFinite(z) && z > maxZ) {
      maxZ = z;
    }
    current = current.parentElement;
  }
  return maxZ;
}

function getVisibleModalCloseButtons(): HTMLButtonElement[] {
  const candidates = Array.from(
    document.querySelectorAll<HTMLButtonElement>(MODAL_CLOSE_SELECTOR)
  );
  return candidates.filter((btn) => {
    const style = window.getComputedStyle(btn);
    if (style.display === "none" || style.visibility === "hidden" || style.opacity === "0") {
      return false;
    }
    return btn.offsetParent !== null || btn.getClientRects().length > 0;
  });
}

function closeTopmostModal(): boolean {
  const buttons = getVisibleModalCloseButtons();
  if (buttons.length === 0) return false;

  // Pick the topmost modal by effective z-index (breaking ties by last in DOM)
  let topBtn = buttons[0];
  let topZ = getEffectiveZIndex(topBtn);

  for (let i = 1; i < buttons.length; i += 1) {
    const z = getEffectiveZIndex(buttons[i]);
    if (z >= topZ) {
      topZ = z;
      topBtn = buttons[i];
    }
  }

  topBtn.click();
  return true;
}

export default function NativeAppHandler() {
  const router = useRouter();
  const pathname = usePathname();
  const pushedDepthRef = useRef(0);

  // Reset tracked modal history depth whenever route changes
  useEffect(() => {
    pushedDepthRef.current = 0;
  }, [pathname]);

  // Web, PWA & Android Gesture-Back handling via History API + MutationObserver
  useEffect(() => {
    if (typeof window === "undefined") return;

    const syncHistoryWithModals = () => {
      const openCount = getVisibleModalCloseButtons().length;
      if (openCount > pushedDepthRef.current) {
        while (pushedDepthRef.current < openCount) {
          pushedDepthRef.current += 1;
          window.history.pushState(
            {
              ...(typeof window.history.state === "object" && window.history.state !== null
                ? window.history.state
                : {}),
              mwModal: true,
              mwDepth: pushedDepthRef.current,
            },
            ""
          );
        }
      } else if (openCount < pushedDepthRef.current) {
        // Keep count synced downward without calling history.back(), so in-modal Link navigations are never cancelled
        pushedDepthRef.current = openCount;
      }
    };

    const observer = new MutationObserver(() => {
      syncHistoryWithModals();
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
    });

    const handlePopState = () => {
      if (closeTopmostModal()) {
        pushedDepthRef.current = Math.max(0, pushedDepthRef.current - 1);
      } else {
        pushedDepthRef.current = 0;
      }
    };

    window.addEventListener("popstate", handlePopState);
    syncHistoryWithModals();

    return () => {
      observer.disconnect();
      window.removeEventListener("popstate", handlePopState);
    };
  }, []);

  // Native Capacitor Android hardware back button
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    const backButtonListener = CapApp.addListener("backButton", ({ canGoBack }) => {
      // 1. Always close the topmost open modal/popup first
      if (closeTopmostModal()) {
        pushedDepthRef.current = Math.max(0, pushedDepthRef.current - 1);
        return;
      }

      // 2. Fallback: trigger Escape for any modal without an explicit close button
      const hasOpenOverlay = document.querySelector(".fixed.inset-0");
      if (hasOpenOverlay) {
        window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
        return;
      }

      // 3. Only minimize app on root/homepage when no modal is open
      if (pathname === "/" || !canGoBack) {
        CapApp.minimizeApp();
      } else {
        router.back();
      }
    });

    return () => {
      backButtonListener.then((listener) => listener.remove());
    };
  }, [pathname, router]);

  return null;
}
