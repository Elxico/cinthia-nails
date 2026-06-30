"use client";

import { useRef } from "react";
import Image from "next/image";
import { gsap } from "gsap";
import { useGSAP } from "@gsap/react";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

export default function About() {
  const containerRef = useRef<HTMLDivElement>(null);
  const imageContainerRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);

  useGSAP(
    () => {
      // Efecto Parallax en la Imagen
      if (imageRef.current && imageContainerRef.current) {
        gsap.fromTo(
          imageRef.current,
          { yPercent: -15 },
          {
            yPercent: 15,
            ease: "none",
            scrollTrigger: {
              trigger: imageContainerRef.current,
              start: "top bottom",
              end: "bottom top",
              scrub: true,
            },
          }
        );
      }

      // Animación de aparición de textos
      gsap.from(".about-animate", {
        scrollTrigger: {
          trigger: containerRef.current,
          start: "top 80%",
          toggleActions: "play none none none",
        },
        opacity: 0,
        y: 40,
        duration: 1.4,
        stagger: 0.2,
        ease: "power3.out",
      });
    },
    { scope: containerRef }
  );

  return (
    <section
      id="nosotros"
      ref={containerRef}
      className="py-32 md:py-48 px-6 md:px-12 bg-[#F5EFE4] relative z-20 overflow-hidden"
    >
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-24 items-center">
          
          {/* Columna Izquierda: Imagen con Parallax */}
          <div className="lg:col-span-6 order-2 lg:order-1">
            <div
              ref={imageContainerRef}
              className="relative w-full aspect-[4/5] rounded-xl overflow-hidden shadow-2xl bg-[#EAE5DB]"
            >
              <Image
                ref={imageRef}
                src="/trabajos/unas-4.jpeg"
                alt="Resultado de esmaltado profesional y manicura en Manicura & Mirada"
                fill
                sizes="(max-w-768px) 100vw, 50vw"
                className="object-cover scale-125"
                priority={false}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#F5EFE4]/40 via-transparent to-transparent pointer-events-none" />
            </div>
            
            {/* Detalle flotante editorial */}
            <div className="about-animate mt-6 flex justify-between items-center text-[#7C766E] text-xs uppercase tracking-[0.2em] px-2">
              <span>ESTABLECIDO EN 2026</span>
              <span>QUILPUÉ, CHILE</span>
            </div>
          </div>

          {/* Columna Derecha: Contenido de Texto */}
          <div className="lg:col-span-6 order-1 lg:order-2">
            <span className="about-animate text-xs uppercase tracking-[0.3em] text-[#C5A880] font-semibold block mb-4">
              NUESTRA FILOSOFÍA
            </span>
            <h2 className="about-animate text-4xl md:text-5xl lg:text-6xl font-light font-serif text-[#1C1B19] leading-tight mb-8">
              Un santuario de <br />
              <span className="italic text-[#C5A880]">lujo calmado</span> y precisión
            </h2>
            
            <div className="space-y-6 text-[#7C766E] font-light text-base md:text-lg leading-relaxed">
              <p className="about-animate">
                En Manicura & Mirada, entiendo el cuidado de manos y pies no como una simple rutina estética, sino como un ritual de bienestar y precisión. Me dedico de forma personalizada al esmaltado profesional de alta precisión, garantizando que cada detalle refleje elegancia y serenidad.
              </p>
              <p className="about-animate">
                Combino técnicas avanzadas de nivelación de uña natural con productos seleccionados de máxima calidad para potenciar la salud y estética de tus manos y pies, en un ambiente libre de prisa y con atención exclusiva.
              </p>
            </div>

            <div className="about-animate mt-10 pt-10 border-t border-[#EAE5DB] flex gap-12">
              <div>
                <span className="block text-3xl font-serif text-[#1C1B19] mb-1">100%</span>
                <span className="text-xs uppercase tracking-widest text-[#7C766E]">Personalizado</span>
              </div>
              <div>
                <span className="block text-3xl font-serif text-[#1C1B19] mb-1">Cuida.</span>
                <span className="text-xs uppercase tracking-widest text-[#7C766E]">Salud de Uña</span>
              </div>
              <div>
                <span className="block text-3xl font-serif text-[#1C1B19] mb-1">Spa.</span>
                <span className="text-xs uppercase tracking-widest text-[#7C766E]">Exfoliación & Crema</span>
              </div>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
}
