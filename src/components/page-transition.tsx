import { useEffect, useState } from "react";
import { useRouterState } from "@tanstack/react-router";
import { LottiePlayer } from "./lottie-player";

const LOADER_SRC =
  "https://lottie.host/c76df115-4478-4107-aaf3-1fc5ad3d6202/bu79GB8OeC.lottie";

export function PageTransition() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [show, setShow] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    if (!mounted) {
      setMounted(true);
      return;
    }
    setShow(true);
    const t = setTimeout(() => setShow(false), 1000);
    return () => clearTimeout(t);
  }, [pathname]);

  if (!show) return null;
  return (
    <div className="fixed inset-0 z-[100] grid place-items-center bg-background/95 backdrop-blur-sm animate-fade-in">
      <LottiePlayer src={LOADER_SRC} className="w-48 h-48" />
    </div>
  );
}