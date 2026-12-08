"use client";

import { useEffect, useState } from "react";
import type { Locale } from "@/lib/config";
import { getDictionary } from "@/lib/i18n";
import { InstallIcon } from "./icons";

type BeforeInstallPromptEvent = Event & { prompt: () => Promise<void> };

const KEY = "install-dismissed";

function readDismissed() {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

/** Android/desktop: native install button. iPhone: "Share → Add to Home Screen" hint. */
export function InstallPrompt({ locale }: { locale: Locale }) {
  const d = getDictionary(locale);
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [ios, setIos] = useState(false);
  const [hidden, setHidden] = useState(true);

  useEffect(() => {
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true;
    if (standalone || readDismissed()) return;

    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
      setHidden(false);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);

    const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
    // Defer to avoid a synchronous setState inside the effect body.
    const t = isIos
      ? setTimeout(() => {
          setIos(true);
          setHidden(false);
        }, 0)
      : undefined;

    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      clearTimeout(t);
    };
  }, []);

  if (hidden) return null;

  const dismiss = () => {
    setHidden(true);
    try {
      localStorage.setItem(KEY, "1");
    } catch {}
  };

  return (
    <div className="card flex items-center gap-3 p-3 text-sm">
      <InstallIcon className="size-6 shrink-0 text-accent" />
      <p className="flex-1">{ios ? d.installIos : d.install}</p>
      {!ios && deferred && (
        <button
          className="btn-primary"
          onClick={async () => {
            await deferred.prompt();
            setDeferred(null);
            setHidden(true);
          }}
        >
          {d.install}
        </button>
      )}
      <button className="text-muted hover:text-text" onClick={dismiss}>
        {d.dismiss}
      </button>
    </div>
  );
}
