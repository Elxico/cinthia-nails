"use client";

import { useRef } from "react";
import { gsap } from "gsap";
import { useGSAP } from "@gsap/react";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

export default function Footer() {
  const footerRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      gsap.from(".footer-fade", {
        scrollTrigger: {
          trigger: footerRef.current,
          start: "top 85%",
          toggleActions: "play none none none",
        },
        opacity: 0,
        y: 30,
        duration: 1.2,
        stagger: 0.15,
        ease: "power3.out",
      });
    },
    { scope: footerRef }
  );

  return (
    <footer
      id="reservar"
      ref={footerRef}
      className="bg-[#1C1B19] text-[#F9F6F0] py-24 md:py-36 px-6 md:px-12 relative z-20 overflow-hidden"
    >
      {/* Círculo decorativo difuso sutil de fondo */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-[#C5A880]/5 rounded-full blur-[120px] pointer-events-none" />

      <div className="max-w-7xl mx-auto relative z-10">
        
        {/* Banner CTA Superior */}
        <div className="border-b border-[#EAE5DB]/10 pb-16 md:pb-24 mb-16 md:mb-20 text-center">
          <span className="footer-fade block text-xs uppercase tracking-[0.35em] text-[#C5A880] mb-6 font-semibold">
            COMIENZA TU CAMINO
          </span>
          <h2 className="footer-fade text-4xl sm:text-6xl md:text-7xl font-light font-serif leading-tight mb-10 max-w-4xl mx-auto">
            ¿Listo para redefinir <br />
            tu <span className="italic text-[#C5A880]">manicura & pedicura</span>?
          </h2>
          
          <div className="footer-fade flex flex-col sm:flex-row items-center justify-center gap-4">
            {/* Botón de reserva enlazado a la página de reservas (Parte 2) */}
            <a
              href="/reservar"
              className="px-10 py-5 bg-[#C5A880] text-[#1C1B19] rounded-full text-sm uppercase tracking-[0.2em] hover:bg-[#F9F6F0] hover:text-[#1C1B19] transition-all duration-500 font-semibold shadow-md inline-block"
            >
              Reservar Cita Online
            </a>
            <a
              href="tel:+56912345678"
              className="px-8 py-5 border border-[#F9F6F0]/20 rounded-full text-xs uppercase tracking-[0.2em] hover:bg-[#F9F6F0]/5 hover:border-[#F9F6F0]/50 transition-all duration-500 font-medium"
            >
              Llamar a Cinthia
            </a>
          </div>
        </div>

        {/* Detalles de Información Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 lg:gap-8 mb-16">
          
          {/* Columna 1: Branding y Concepto */}
          <div className="footer-fade">
            <span className="font-serif text-2xl tracking-[0.2em] block mb-6 text-[#F9F6F0] whitespace-nowrap">
              Manicura & Mirada
            </span>
            <p className="text-[#7C766E] font-light text-sm leading-relaxed max-w-xs">
              Servicio exclusivo de esmaltado profesional y manicura meticulosa de alta gama. Un espacio concebido para realzar tu belleza natural en Quilpué, Valparaíso.
            </p>
          </div>

          {/* Columna 2: Horarios */}
          <div className="footer-fade">
            <span className="text-xs uppercase tracking-[0.2em] text-[#C5A880] block mb-6 font-semibold">
              HORARIO
            </span>
            <ul className="text-sm font-light text-[#7C766E] space-y-3">
              <li className="flex justify-between max-w-xs">
                <span>Lunes a Viernes</span>
                <span className="text-[#F9F6F0]">10:00 - 20:00</span>
              </li>
              <li className="flex justify-between max-w-xs">
                <span>Sábados</span>
                <span className="text-[#F9F6F0]">10:00 - 14:00</span>
              </li>
              <li className="flex justify-between max-w-xs">
                <span>Domingos</span>
                <span className="text-[#C5A880] italic">Cerrado</span>
              </li>
            </ul>
          </div>

          {/* Columna 3: Dirección */}
          <div className="footer-fade">
            <span className="text-xs uppercase tracking-[0.2em] text-[#C5A880] block mb-6 font-semibold">
              DIRECCIÓN
            </span>
            <p className="text-sm font-light text-[#7C766E] leading-relaxed max-w-xs">
              Ramón Freire 2412<br />
              Quilpué, Valparaíso<br />
              Local Palumbo, Chile
            </p>
          </div>

          {/* Columna 4: Contacto */}
          <div className="footer-fade">
            <span className="text-xs uppercase tracking-[0.2em] text-[#C5A880] block mb-6 font-semibold">
              CONTACTO
            </span>
            <ul className="text-sm font-light text-[#7C766E] space-y-2">
              <li>
                <a href="tel:+56912345678" className="hover:text-[#C5A880] transition-colors">
                  +56 9 1234 5678
                </a>
              </li>
              <li>
                <a href="mailto:hola@cinthianails.cl" className="hover:text-[#C5A880] transition-colors">
                  hola@cinthianails.cl
                </a>
              </li>
              <li>
                <a href="#" className="hover:text-[#C5A880] transition-colors block mt-4">
                  Instagram @cinthianails.cl
                </a>
              </li>
            </ul>
          </div>

        </div>

        {/* Línea inferior y Copyright */}
        <div className="border-t border-[#EAE5DB]/10 pt-8 flex flex-col md:flex-row items-center justify-between text-xs tracking-widest text-[#7C766E] gap-4">
          <div className="footer-fade">
            &copy; {new Date().getFullYear()} MANICURA & MIRADA. TODOS LOS DERECHOS RESERVADOS.
          </div>
          
          <div className="footer-fade flex gap-8">
            <a href="#" className="hover:text-[#F9F6F0] transition-colors">
              POLÍTICA DE PRIVACIDAD
            </a>
            <a href="#" className="hover:text-[#F9F6F0] transition-colors">
              TÉRMINOS DE USO
            </a>
          </div>
        </div>

      </div>
    </footer>
  );
}
