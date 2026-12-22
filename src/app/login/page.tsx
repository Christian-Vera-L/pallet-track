import { redirect } from "next/navigation";
import { FormularioLogin } from "@/components/FormularioLogin";
import { inicioPara, rutaSegura } from "@/lib/permisos";
import { usuarioActual } from "@/lib/sesion";

// Usuarios del seed. Son datos inventados y existen solo en el demo.
const USUARIOS_DEMO = [
  { rol: "Administrador", email: "admin@pallettrack.demo" },
  { rol: "Supervisor", email: "supervisor@pallettrack.demo" },
  { rol: "Trabajador", email: "trabajador@pallettrack.demo" },
];
const PASSWORD_DEMO = "demo1234";

export default async function PaginaLogin({ searchParams }: PageProps<"/login">) {
  const { callbackUrl } = await searchParams;
  const destino = rutaSegura(typeof callbackUrl === "string" ? callbackUrl : null);

  const usuario = await usuarioActual();
  if (usuario) redirect(destino ?? inicioPara(usuario.rol));

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-8 px-4 py-10">
      <div>
        <p className="text-sm font-medium text-emerald-700">Frutícola Los Aromos</p>
        <h1 className="text-3xl font-semibold tracking-tight">PalletTrack</h1>
        <p className="mt-1 text-stone-600">Control de producción del packing.</p>
      </div>

      <FormularioLogin destino={destino} />

      <section className="rounded-lg border border-stone-200 bg-white p-4 text-sm">
        <h2 className="font-medium">Usuarios de prueba</h2>
        <p className="mt-1 text-stone-600">
          Contraseña para todos: <code className="font-mono">{PASSWORD_DEMO}</code>
        </p>
        <ul className="mt-3 space-y-1">
          {USUARIOS_DEMO.map((u) => (
            <li key={u.email} className="flex justify-between gap-2">
              <span className="text-stone-600">{u.rol}</span>
              <code className="font-mono">{u.email}</code>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
