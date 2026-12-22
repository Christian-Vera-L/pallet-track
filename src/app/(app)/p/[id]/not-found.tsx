import Link from "next/link";

export default function PalletNoEncontrado() {
  return (
    <section className="mx-auto flex max-w-md flex-col gap-3 py-10 text-center">
      <h1 className="text-2xl font-semibold">Pallet no encontrado</h1>
      <p className="text-stone-600">El código no corresponde a ningún pallet registrado.</p>
      <Link href="/" className="text-emerald-700 underline">
        Volver al inicio
      </Link>
    </section>
  );
}
