import Link from "next/link";
import { redirect } from "next/navigation";
import { BotonSalir } from "@/components/BotonSalir";
import { menuPara, NOMBRE_ROL } from "@/lib/permisos";
import { usuarioActual } from "@/lib/sesion";

// Marco de todas las pantallas con sesión. El menú sale de la matriz de permisos,
// pero cada página igual valida su rol en el servidor.
export default async function LayoutApp({ children }: LayoutProps<"/">) {
  const usuario = await usuarioActual();
  if (!usuario) redirect("/login");

  return (
    <>
      <header className="border-b border-stone-200 bg-white print:hidden">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-3">
          <Link href="/" className="font-semibold">
            PalletTrack
          </Link>
          <div className="flex items-center gap-3 text-sm">
            <span className="text-stone-600">
              {usuario.nombre} · {NOMBRE_ROL[usuario.rol]}
            </span>
            <BotonSalir />
          </div>
        </div>
        <nav aria-label="Menú principal" className="mx-auto max-w-5xl overflow-x-auto px-4">
          <ul className="flex gap-1 pb-2 text-sm">
            {menuPara(usuario.rol).map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="block whitespace-nowrap rounded-md px-3 py-1.5 hover:bg-stone-100">
                  {item.etiqueta}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 print:p-0">{children}</main>
    </>
  );
}
