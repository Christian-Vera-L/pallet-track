import type { ReactNode } from "react";

// Piezas de formulario compartidas. Botones y campos grandes para usar con una mano en el celular.

export const claseInput =
  "w-full rounded-md border border-stone-300 bg-white px-3 py-2.5 text-base font-normal aria-invalid:border-red-500";

export function Campo({
  etiqueta,
  nombre,
  errores,
  children,
}: {
  etiqueta: string;
  nombre: string;
  errores?: Record<string, string[] | undefined>;
  children: ReactNode;
}) {
  const error = errores?.[nombre]?.[0];
  return (
    <label className="flex flex-col gap-1 text-sm font-medium">
      {etiqueta}
      {children}
      {error && (
        <span id={`${nombre}-error`} className="font-normal text-red-700">
          {error}
        </span>
      )}
    </label>
  );
}

export function Mensaje({ ok, children }: { ok: boolean; children: ReactNode }) {
  return (
    <p
      role={ok ? "status" : "alert"}
      className={`rounded-md px-3 py-2 text-sm ${ok ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"}`}
    >
      {children}
    </p>
  );
}

export function Boton({
  children,
  pendiente,
  variante = "primario",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { pendiente?: boolean; variante?: "primario" | "secundario" | "peligro" }) {
  const estilos = {
    primario: "bg-emerald-700 text-white hover:bg-emerald-800",
    secundario: "border border-stone-300 bg-white text-stone-800 hover:bg-stone-100",
    peligro: "bg-red-700 text-white hover:bg-red-800",
  }[variante];
  return (
    <button
      type="submit"
      disabled={pendiente || props.disabled}
      className={`rounded-md px-4 py-3 font-medium disabled:opacity-60 ${estilos}`}
      {...props}
    >
      {pendiente ? "Guardando…" : children}
    </button>
  );
}

export function Tarjeta({ titulo, children }: { titulo?: string; children: ReactNode }) {
  return (
    <section className="rounded-lg border border-stone-200 bg-white p-4">
      {titulo && <h2 className="mb-3 text-lg font-medium">{titulo}</h2>}
      {children}
    </section>
  );
}
