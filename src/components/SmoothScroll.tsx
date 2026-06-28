"use client";

import { useEffect, useRef } from "react";
import Lenis from "lenis";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

// Registrar ScrollTrigger de GSAP
gsap.registerPlugin(ScrollTrigger);

export default function SmoothScroll({ children }: { children: React.ReactNode }) {
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    // Instanciar Lenis con suavizado exponencial
    const lenis = new Lenis({
      duration: 1.4,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: "vertical",
      gestureOrientation: "vertical",
      smoothWheel: true,
      wheelMultiplier: 1.0,
      touchMultiplier: 1.3,
    });

    lenisRef.current = lenis;

    // Sincronizar scroll con ScrollTrigger
    lenis.on("scroll", ScrollTrigger.update);

    // Integrar con el ticker de GSAP
    const updateTicker = (time: number) => {
      lenis.raf(time * 1000);
    };
    
    gsap.ticker.add(updateTicker);

    // Desactivar lagSmoothing para animaciones fluidas
    gsap.ticker.lagSmoothing(0);

    // Ajustar scrollRestoration a manual para evitar saltos al recargar
    if (typeof window !== "undefined") {
      window.history.scrollRestoration = "manual";
    }

    // Refrescar ScrollTrigger cuando todos los elementos estén cargados
    const handleLoad = () => {
      ScrollTrigger.refresh();
    };
    window.addEventListener("load", handleLoad);

    // Temporizador de respaldo para forzar refresh después de renderizado React
    const timeoutId = setTimeout(() => {
      ScrollTrigger.refresh();
    }, 600);

    return () => {
      lenis.destroy();
      gsap.ticker.remove(updateTicker);
      window.removeEventListener("load", handleLoad);
      clearTimeout(timeoutId);
    };
  }, []);

  return <>{children}</>;
}
