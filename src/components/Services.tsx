"use client";

import { useRef, useState, useEffect } from "react";
import { gsap } from "gsap";
import { useGSAP } from "@gsap/react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { getServicesAction } from "@/app/actions/booking";
import { Service } from "@/lib/db";

gsap.registerPlugin(ScrollTrigger);

export default function Services() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);

  // Cargar servicios dinámicamente desde el backend (Supabase / Mock)
  useEffect(() => {
    async function loadServices() {
      const res = await getServicesAction();
      if (res.success && res.services) {
        setServices(res.services);
      }
      setLoading(false);
    }
    loadServices();
  }, []);

  useGSAP(
    () => {
      if (loading || services.length === 0) return;

      // Revelado del encabezado de la sección
      gsap.from(".services-header", {
        scrollTrigger: {
          trigger: ".services-header",
          start: "top 90%",
          toggleActions: "play none none none",
        },
        opacity: 0,
        y: 30,
        duration: 1.2,
        ease: "power3.out",
      });

    },
    { scope: containerRef, dependencies: [loading, services] }
  );

  const formatCLP = (val: any) => {
    if (val === undefined || val === null) return "$0";
    const num = typeof val === "number" ? val : Number(String(val).replace(/[^0-9.-]+/g, ""));
    if (isNaN(num)) return "$0";
    return "$" + num.toLocaleString("es-CL");
  };

  return (
    <section
      id="servicios"
      ref={containerRef}
      className="py-24 md:py-36 px-6 md:px-12 bg-[#F9F6F0] relative z-20 overflow-hidden"
    >
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16">
          
          {/* Columna Izquierda: Encabezado Pegajoso */}
          <div className="lg:col-span-4 lg:sticky lg:top-32 h-fit services-header">
            <span className="text-xs uppercase tracking-[0.3em] text-[#C5A880] font-semibold block mb-4">
              NUESTRA PROPUESTA
            </span>
            <h2 className="text-4xl md:text-5xl font-light font-serif text-[#1C1B19] leading-tight mb-6">
              Servicios <br />
              <span className="italic text-[#C5A880]">Meticulosos</span>
            </h2>
            <p className="text-[#7C766E] font-light text-base md:text-lg leading-relaxed max-w-sm">
              Combinamos técnicas de nivelación y esmaltado meticuloso de uñas y pies para ofrecer acabados perfectos en un ambiente de absoluta serenidad en Quilpué, Valparaíso.
            </p>
            
            <div className="mt-8 hidden lg:block">
              <div className="w-12 h-[1px] bg-[#C5A880]/60 mb-4" />
              <span className="text-xs text-[#7C766E] tracking-[0.1em] italic">
                Adicionales disponibles: Francesa ($3.000), Degradé ($7.000) y Retiro ($5.000).
              </span>
            </div>
          </div>

          {/* Columna Derecha: Lista de Servicios */}
          <div className="lg:col-span-8 services-list">
            {loading ? (
              <div className="flex flex-col gap-6">
                {[1, 2, 3, 4].map((n) => (
                  <div key={n} className="h-24 bg-[#EAE5DB]/40 rounded-lg animate-pulse w-full" />
                ))}
              </div>
            ) : services.length === 0 ? (
              <div className="py-12 text-[#7C766E] font-light text-center">
                No hay servicios configurados actualmente.
              </div>
            ) : (
              <div className="divide-y divide-[#EAE5DB]">
                 {services.map((service, index) => (
                  <div
                    key={service.id}
                    style={{ animationDelay: `${index * 0.08}s` }}
                    className="service-item service-item-animate py-8 md:py-12 flex flex-col md:flex-row md:items-start justify-between gap-4 md:gap-6 group hover:px-4 transition-all duration-500 rounded-lg"
                  >
                    {/* Número e Información Principal */}
                    <div className="flex gap-6 md:gap-10 items-start flex-1 min-w-0">
                      <span className="font-serif text-sm text-[#C5A880] pt-1 shrink-0">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-baseline gap-4 mb-2">
                          <h3 className="text-2xl md:text-3xl font-light text-[#1C1B19] group-hover:text-[#C5A880] transition-colors duration-300">
                            {service.name}
                          </h3>
                          {/* Precio en móvil (inline con el título) */}
                          <span className="font-serif text-lg text-[#1C1B19] md:hidden shrink-0">
                            {formatCLP(service.price)}
                          </span>
                        </div>
                        <p className="text-[#7C766E] font-light leading-relaxed text-sm md:text-base">
                          {service.desc}
                        </p>
                        {/* Duración en móvil (debajo de la descripción) */}
                        <span className="text-xs uppercase tracking-widest text-[#7C766E] md:hidden block mt-1.5">
                          {service.duration} min
                        </span>
                      </div>
                    </div>

                    {/* Duración y Precio en Desktop */}
                    <div className="hidden md:flex md:flex-col md:items-end justify-between items-center pt-1 shrink-0 gap-2">
                      <span className="text-xs uppercase tracking-widest text-[#7C766E]">
                        {service.duration} min
                      </span>
                      <span className="font-serif text-lg text-[#1C1B19] md:mt-2">
                        {formatCLP(service.price)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>
      </div>
    </section>
  );
}
