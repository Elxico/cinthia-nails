"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Mail, Lock, LogIn, ChevronLeft } from "lucide-react";
import { loginAction } from "../actions/auth";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    const res = await loginAction(email, password);

    if (res.success) {
      router.push("/admin");
      router.refresh();
    } else {
      setError(res.error || "Credenciales incorrectas");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F9F6F0] flex flex-col justify-between py-12 px-6 relative overflow-hidden">
      {/* Círculo difuminado decorativo */}
      <div className="absolute -top-40 -left-40 w-96 h-96 bg-[#C5A880]/10 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-[#C5A880]/10 rounded-full blur-[100px] pointer-events-none" />

      {/* Botón de volver */}
      <div className="max-w-7xl mx-auto w-full">
        <Link
          href="/"
          className="text-xs uppercase tracking-wider text-[#7C766E] hover:text-[#1C1B19] flex items-center gap-1 transition-colors w-fit"
        >
          <ChevronLeft size={14} /> Volver al Inicio
        </Link>
      </div>

      {/* Contenedor del Login */}
      <div className="sm:mx-auto sm:w-full sm:max-w-md my-auto relative z-10">
        <div className="bg-white py-10 px-8 sm:px-10 rounded-xl border border-[#EAE5DB] shadow-lg shadow-[#1C1B19]/5">
          {/* Header */}
          <div className="text-center mb-8">
            <span className="text-[10px] uppercase tracking-[0.3em] text-[#C5A880] font-semibold block mb-2">
              ACCESO INTERNO
            </span>
            <h2 className="font-serif text-3xl font-light text-[#1C1B19] tracking-wider uppercase">
              Manicura & Mirada
            </h2>
            <div className="w-10 h-[1px] bg-[#C5A880]/60 mx-auto mt-4" />
          </div>

          {error && (
            <div className="mb-6 p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg">
              {error}
            </div>
          )}

          <form onSubmit={handleLoginSubmit} className="space-y-5">
            <div>
              <label className="text-[10px] uppercase tracking-widest text-[#7C766E] block mb-1.5 font-semibold">
                Correo Electrónico
              </label>
              <div className="relative">
                <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#7C766E]" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ejemplo@correo.com"
                  className="w-full pl-10 pr-4 py-3 bg-[#F9F6F0]/40 border border-[#EAE5DB] rounded-lg text-sm focus:border-[#C5A880] focus:ring-1 focus:ring-[#C5A880] outline-none transition-all duration-300"
                />
              </div>
            </div>

            <div>
              <label className="text-[10px] uppercase tracking-widest text-[#7C766E] block mb-1.5 font-semibold">
                Contraseña
              </label>
              <div className="relative">
                <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#7C766E]" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-3 bg-[#F9F6F0]/40 border border-[#EAE5DB] rounded-lg text-sm focus:border-[#C5A880] focus:ring-1 focus:ring-[#C5A880] outline-none transition-all duration-300"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-4 py-3.5 bg-[#1C1B19] text-[#F9F6F0] hover:bg-[#C5A880] hover:text-[#1C1B19] disabled:bg-[#EAE5DB] disabled:text-[#7C766E] rounded-full text-xs uppercase tracking-widest font-semibold flex items-center justify-center gap-2 transition-all duration-500 shadow-md cursor-pointer"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin" />
                  Verificando...
                </>
              ) : (
                <>
                  Iniciar Sesión <LogIn size={16} />
                </>
              )}
            </button>
          </form>
          
          <div className="mt-6 text-center">
            <span className="text-[9px] text-[#7C766E] tracking-widest uppercase block">
              Si es modo demo usa: admin@auratemplo.com / AuraTemplo2026Admin!
            </span>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="text-center text-[10px] tracking-widest text-[#7C766E] uppercase">
        &copy; {new Date().getFullYear()} MANICURA & MIRADA. RESERVADO PARA ADMINISTRACIÓN.
      </div>
    </div>
  );
}
