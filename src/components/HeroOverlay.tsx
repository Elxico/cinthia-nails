"use client";

import { useRef } from "react";
import { gsap } from "gsap";
import { useGSAP } from "@gsap/react";

export default function HeroOverlay() {
  const containerRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const tl = gsap.timeline();

      // Animación de revelado de palabras del título
      tl.to(".hero-word", {
        y: 0,
        duration: 1.5,
        ease: "power4.out",
        stagger: 0.08,
      });

      // Animación de desvanecimiento para el subtítulo y el botón
      tl.to(
        ".hero-fade",
        {
          opacity: 1,
          y: 0,
          duration: 1.2,
          ease: "power3.out",
          stagger: 0.1,
        },
        "-=0.8" // Traslapar con la animación del título
      );
    },
    { scope: containerRef }
  );

  // Utilidad para separar palabras y envolverlas en divs de ocultación
  const splitText = (text: string, italicizeWords: string[] = []) => {
    return text.split(" ").map((word, idx) => {
      const isItalic = italicizeWords.some(
        (w) => w.toLowerCase() === word.replace(/[.,\/#!$%\^&\*;:{}=\-_`~()]/g, "").toLowerCase()
      );
      
      return (
        <span key={idx} className="inline-block overflow-hidden mr-[0.25em] py-1">
          <span
            className={`inline-block translate-y-[110%] hero-word ${
              isItalic ? "font-serif italic font-semibold capitalize tracking-normal text-[#1C1B19]" : ""
            }`}
          >
            {word}
          </span>
        </span>
      );
    });
  };

  return (
    <div
      ref={containerRef}
      className="relative w-full min-h-screen flex flex-col justify-end pt-28 pb-24 md:pb-32 px-6 md:px-12 max-w-7xl mx-auto z-10 pointer-events-none"
    >
      <div className="max-w-4xl text-[#1C1B19]">
        {/* Etiqueta superior */}
        <div className="hero-fade opacity-0 translate-y-4 mb-6 text-xs uppercase tracking-[0.2em] text-[#6E4D25] font-semibold">
          ESTUDIO DE BELLEZA • ESMALTADO & MANICURA DE ALTA GAMA
        </div>

        {/* Título editorial gigante */}
        <h1 className="text-4xl sm:text-6xl md:text-8xl tracking-[0.02em] leading-[1.05] font-light mb-8 select-none">
          <div className="flex flex-wrap">
            {splitText("EL ARTE DE DISEÑAR")}
          </div>
          <div className="flex flex-wrap">
            {splitText("Tus Uñas & Manos", ["Uñas", "Manos"])}
          </div>
          <div className="flex flex-wrap">
            {splitText("CON PERFECCIÓN")}
          </div>
        </h1>

        {/* Subtítulo y CTA */}
        <div className="max-w-md mt-6">
          <p className="hero-fade opacity-0 translate-y-6 text-[#2C2A29] text-base md:text-lg leading-relaxed font-normal mb-8">
            Servicio profesional especializado en el esmaltado y manicura meticulosa de alta gama en Quilpué, Valparaíso, concebido para realzar tu esencia natural.
          </p>
          
          <div className="hero-fade opacity-0 translate-y-6 flex items-center gap-6 pointer-events-auto">
            <a
              href="#reservar"
              className="px-8 py-4 bg-[#1C1B19] text-[#F9F6F0] rounded-full text-xs uppercase tracking-[0.2em] hover:bg-[#C5A880] hover:text-[#1C1B19] transition-all duration-500 shadow-md font-medium"
            >
              Reserva tu Experiencia
            </a>
            
            <a
              href="#servicios"
              className="group flex items-center gap-3 text-xs uppercase tracking-[0.2em] font-medium text-[#1C1B19] hover:opacity-85 transition-opacity"
            >
              Ver Servicios
              <svg
                width="16"
                height="16"
                viewBox="0 0 16 16"
                fill="none"
                className="transform group-hover:translate-x-1 transition-transform duration-300"
              >
                <path
                  d="M1 8H15M15 8L8 1M15 8L8 15"
                  stroke="currentColor"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
