import type { Metadata } from "next";
import { Cormorant_Garamond, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import SmoothScroll from "@/components/SmoothScroll";

const cormorantGaramond = Cormorant_Garamond({
  variable: "--font-serif",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  style: ["normal", "italic"],
});

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
});

export const metadata: Metadata = {
  title: "Manicura & Mirada | Estética & Manicura Premium",
  description:
    "Estudio especializado de esmaltado profesional y manicura de alta gama. Belleza, cosmética y cuidado de pies y manos en Quilpué, Valparaíso.",
  keywords: ["manicura y mirada", "manicura quilpue", "esmaltado permanente", "nivelacion uñas", "pedicura valparaiso", "pies permanente", "chile nails", "lujo calmado"],
  openGraph: {
    title: "Manicura & Mirada | Estética & Manicura Premium",
    description: "Esmaltado profesional y manicura de alta gama en Quilpué, Valparaíso.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es"
      className={`${cormorantGaramond.variable} ${plusJakartaSans.variable} h-full antialiased selection:bg-[#C5A880]/30 selection:text-[#1C1B19]`}
    >
      <body className="min-h-full bg-[#F9F6F0] text-[#1C1B19] font-sans antialiased overflow-x-hidden">
        <SmoothScroll>
          {children}
        </SmoothScroll>
      </body>
    </html>
  );
}
