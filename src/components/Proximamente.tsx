export function Proximamente({ titulo, semana, descripcion }: { titulo: string; semana: number; descripcion: string }) {
  return (
    <section>
      <h1 className="text-2xl font-semibold">{titulo}</h1>
      <p className="mt-2 text-stone-600">{descripcion}</p>
      <p className="mt-4 inline-block rounded-md bg-amber-50 px-3 py-1.5 text-sm text-amber-800">
        En construcción · semana {semana}
      </p>
    </section>
  );
}
