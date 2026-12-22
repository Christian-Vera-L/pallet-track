"use client";

import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

export function FormularioLogin({ destino }: { destino: string | null }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function entrar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setEnviando(true);
    setError(null);

    const datos = new FormData(evento.currentTarget);
    const respuesta = await signIn("credentials", {
      email: datos.get("email"),
      password: datos.get("password"),
      redirect: false,
    });

    if (!respuesta?.ok) {
      // El mismo mensaje para cualquier rechazo: no se dice si falló el email o la contraseña.
      setError("Email o contraseña incorrectos");
      setEnviando(false);
      return;
    }

    // Sin destino, la página de inicio manda a cada rol a su pantalla.
    router.replace(destino ?? "/");
    router.refresh();
  }

  return (
    <form onSubmit={entrar} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1 text-sm font-medium">
        Email
        <input
          name="email"
          type="email"
          autoComplete="email"
          required
          className="rounded-md border border-stone-300 bg-white px-3 py-2.5 text-base font-normal"
        />
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium">
        Contraseña
        <input
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className="rounded-md border border-stone-300 bg-white px-3 py-2.5 text-base font-normal"
        />
      </label>

      {error && (
        <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={enviando}
        className="rounded-md bg-emerald-700 px-4 py-3 font-medium text-white hover:bg-emerald-800 disabled:opacity-60"
      >
        {enviando ? "Entrando…" : "Entrar"}
      </button>
    </form>
  );
}
