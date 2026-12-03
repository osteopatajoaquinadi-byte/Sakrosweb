"use client";
import { createClient, SupabaseClient } from "@supabase/supabase-js";

// Sesión de Sakros (la de sakros.cl/comunidad y Sakros Go, guardada en este navegador).
// Con ella la reserva aplica el precio de miembro de la Comunidad. getSession() renueva
// el token si venció.
let cliente: SupabaseClient | null = null;

export async function tokenSesionSakros(): Promise<string> {
  try {
    if (!localStorage.getItem("sakros-go-auth")) return "";
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !anon) return "";
    cliente ??= createClient(url, anon, {
      auth: { persistSession: true, autoRefreshToken: false, detectSessionInUrl: false, storageKey: "sakros-go-auth" },
    });
    const { data } = await cliente.auth.getSession();
    return data.session?.access_token ?? "";
  } catch {
    return "";
  }
}
