"use client";

import { useEffect, useState } from "react";

export default function Navbar() {
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <nav
      className={`fixed top-0 left-0 w-full z-50 transition-all duration-700 py-6 md:py-8 ${
        isScrolled
          ? "bg-[#F9F6F0]/85 backdrop-blur-md border-b border-[#EAE5DB]/40 py-4 md:py-5"
          : "bg-transparent"
      }`}
    >
      <div className="max-w-7xl mx-auto px-6 md:px-12 flex items-center justify-between">
        <a href="#" className="flex flex-col group hover:opacity-90 transition-opacity">
          <span className="font-serif text-lg md:text-2xl tracking-[0.15em] text-[#1C1B19] whitespace-nowrap uppercase">
            Manicura & Mirada
          </span>
          <span className="hidden sm:inline-block text-[8px] md:text-[10px] tracking-[0.2em] uppercase text-[#7C766E] font-semibold leading-none mt-1.5 transition-colors group-hover:text-[#C5A880] whitespace-nowrap">
            Esmaltado Profesional & Manicura de Lujo
          </span>
        </a>
        
        <div className="hidden md:flex items-center gap-12 text-xs uppercase tracking-[0.25em] text-[#7C766E]">
          <a href="#servicios" className="hover:text-[#1C1B19] transition-colors relative group py-2">
            Servicios
            <span className="absolute bottom-0 left-0 w-0 h-[1px] bg-[#C5A880] transition-all duration-300 group-hover:w-full" />
          </a>
          <a href="#nosotros" className="hover:text-[#1C1B19] transition-colors relative group py-2">
            El Templo
            <span className="absolute bottom-0 left-0 w-0 h-[1px] bg-[#C5A880] transition-all duration-300 group-hover:w-full" />
          </a>
          <a href="#galeria" className="hover:text-[#1C1B19] transition-colors relative group py-2">
            Galería
            <span className="absolute bottom-0 left-0 w-0 h-[1px] bg-[#C5A880] transition-all duration-300 group-hover:w-full" />
          </a>
        </div>

        <a
          href="#reservar"
          className="px-6 py-2.5 bg-[#1C1B19] text-[#F9F6F0] rounded-full text-xs uppercase tracking-[0.15em] font-medium hover:bg-[#C5A880] hover:text-[#1C1B19] transition-all duration-500 shadow-sm"
        >
          Reservar Cita
        </a>
      </div>
    </nav>
  );
}
