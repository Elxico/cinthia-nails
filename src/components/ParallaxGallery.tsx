"use client";

import { useRef } from "react";
import Image from "next/image";
import { gsap } from "gsap";
import { useGSAP } from "@gsap/react";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const GALLERY_IMAGES = [
  {
    src: "/trabajos/unas-1.jpeg",
    alt: "Esmaltado permanente full en manos",
    speed: -10,
    offset: "lg:translate-y-12",
    title: "Esmaltado Full",
  },
  {
    src: "/trabajos/unas-2.jpeg",
    alt: "Esmaltado con nivelación y francesa",
    speed: 15,
    offset: "lg:translate-y-24",
    title: "Esmaltado Nivelación",
  },
  {
    src: "/trabajos/unas-3.jpeg",
    alt: "Esmaltado permanente en pies",
    speed: -5,
    offset: "lg:-translate-y-6",
    title: "Pies Permanente",
  },
];

export default function ParallaxGallery() {
  const containerRef = useRef<HTMLDivElement>(null);
  const imageRefs = useRef<(HTMLImageElement | null)[]>([]);
  const blockRefs = useRef<(HTMLDivElement | null)[]>([]);

  useGSAP(
    () => {
      // Aplicar parallax independiente a cada imagen basado en su velocidad asignada
      blockRefs.current.forEach((block, idx) => {
        const img = imageRefs.current[idx];
        const speed = GALLERY_IMAGES[idx].speed;
        
        if (img && block) {
          gsap.fromTo(
            img,
            { yPercent: speed },
            {
              yPercent: -speed,
              ease: "none",
              scrollTrigger: {
                trigger: block,
                start: "top bottom",
                end: "bottom top",
                scrub: true,
              },
            }
          );
        }
      });

      // Animación de aparición de textos superiores
      gsap.from(".gallery-header", {
        scrollTrigger: {
          trigger: containerRef.current,
          start: "top 85%",
          toggleActions: "play none none none",
        },
        opacity: 0,
        y: 40,
        duration: 1.2,
        ease: "power3.out",
      });
    },
    { scope: containerRef }
  );

  return (
    <section
      id="galeria"
      ref={containerRef}
      className="py-32 md:py-48 px-6 md:px-12 bg-[#F9F6F0] relative z-20 overflow-hidden"
    >
      <div className="max-w-7xl mx-auto">
        
        {/* Cabecera de Galería */}
        <div className="gallery-header mb-16 md:mb-24 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <span className="text-xs uppercase tracking-[0.3em] text-[#C5A880] font-semibold block mb-4">
              GALERÍA VISUAL
            </span>
            <h2 className="text-4xl md:text-5xl font-light font-serif text-[#1C1B19]">
              Detalles de mi <span className="italic text-[#C5A880]">Trabajo</span>
            </h2>
          </div>
          <p className="text-[#7C766E] font-light max-w-sm text-sm md:text-base leading-relaxed">
            Una mirada íntima al esmaltado de uñas, cuidado de pies y la dedicación personalizada orientada a tu desconexión total.
          </p>
        </div>

        {/* Grid de Imágenes con Parallax */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-12 items-start">
          {GALLERY_IMAGES.map((img, idx) => (
            <div
              key={idx}
              ref={(el) => { blockRefs.current[idx] = el; }}
              className={`relative flex flex-col group ${img.offset}`}
            >
              {/* Contenedor con overflow-hidden para recortar la imagen animada */}
              <div className="relative w-full aspect-[3/4] overflow-hidden rounded-xl bg-[#EAE5DB] shadow-lg">
                <Image
                  ref={(el) => { imageRefs.current[idx] = el; }}
                  src={img.src}
                  alt={img.alt}
                  fill
                  sizes="(max-w-768px) 100vw, 33vw"
                  className="object-cover scale-150"
                  priority={false}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#1C1B19]/30 via-transparent to-transparent pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-700" />
              </div>
              
              {/* Etiqueta inferior */}
              <div className="mt-4 flex items-center justify-between text-xs tracking-wider uppercase text-[#1C1B19] font-medium px-1">
                <span>{img.title}</span>
                <span className="font-serif italic text-[#C5A880]">{`0${idx + 1}`}</span>
              </div>
            </div>
          ))}
        </div>

      </div>
    </section>
  );
}
