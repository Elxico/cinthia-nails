"use server";

import { cookies } from "next/headers";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";
import { validateMockLogin } from "@/lib/db";

/**
 * Server Action: Iniciar sesión de administrador
 */
export async function loginAction(email: string, password: string) {
  try {
    if (!email || !password) {
      return { success: false, error: "Email y contraseña requeridos" };
    }

    const cookieStore = await cookies();

    // --- MODO SUPABASE ---
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error || !data.session) {
        console.error("Error iniciando sesión en Supabase:", error);
        return { success: false, error: error?.message || "Credenciales incorrectas en Supabase" };
      }

      // Guardar token en cookie para el middleware
      cookieStore.set("admin-session", data.session.access_token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        maxAge: 60 * 60 * 24, // 1 día
        path: "/",
        sameSite: "lax",
      });

      return { success: true };
    }

    // --- MODO MOCK / DEMO ---
    const isValid = await validateMockLogin(email, password);
    if (!isValid) {
      return { success: false, error: "Credenciales de demostración incorrectas" };
    }

    // Guardar token mock en cookie
    cookieStore.set("admin-session", "mock-admin-session-token-2026", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 60 * 24, // 1 día
      path: "/",
      sameSite: "lax",
    });

    return { success: true };
  } catch (error: any) {
    console.error("Error en loginAction:", error);
    return { success: false, error: error.message || "Error al iniciar sesión" };
  }
}

/**
 * Server Action: Cerrar sesión de administrador
 */
export async function logoutAction() {
  try {
    const cookieStore = await cookies();
    cookieStore.delete("admin-session");

    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    }

    return { success: true };
  } catch (error: any) {
    console.error("Error en logoutAction:", error);
    return { success: false, error: error.message || "Error al cerrar sesión" };
  }
}
