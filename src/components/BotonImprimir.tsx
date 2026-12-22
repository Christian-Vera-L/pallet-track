"use client";

export function BotonImprimir() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="rounded-md bg-emerald-700 px-4 py-3 font-medium text-white hover:bg-emerald-800 print:hidden"
    >
      Imprimir
    </button>
  );
}
