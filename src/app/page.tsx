import Navbar from "@/components/Navbar";
import WebGLHero from "@/components/WebGLHero";
import HeroOverlay from "@/components/HeroOverlay";
import Services from "@/components/Services";
import About from "@/components/About";
import ParallaxGallery from "@/components/ParallaxGallery";
import Footer from "@/components/Footer";

export default function Home() {
  return (
    <main className="flex-1 flex flex-col relative w-full">
      {/* Barra de navegación flotante */}
      <Navbar />

      {/* Sección Hero con WebGL y UI superpuesta */}
      <section className="relative w-full min-h-screen flex items-end overflow-hidden bg-[#1C1B19]">
        <WebGLHero />
        <HeroOverlay />
      </section>

      {/* Listado de Servicios */}
      <Services />

      {/* Sobre el Templo (Nosotros) */}
      <About />

      {/* Galería Asimétrica con Parallax */}
      <ParallaxGallery />

      {/* Pie de página con CTA de Reserva */}
      <Footer />
    </main>
  );
}
