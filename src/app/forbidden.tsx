import Link from "next/link";

export default function Prohibido() {
  return (
    <main className="mx-auto flex max-w-md flex-1 flex-col justify-center gap-3 px-4 py-10 text-center">
      <p className="text-sm font-medium text-red-700">Error 403</p>
      <h1 className="text-2xl font-semibold">No tienes permiso para ver esta página</h1>
      <Link href="/" className="text-emerald-700 underline">
        Volver al inicio
      </Link>
    </main>
  );
}
