"use client";

import { signOut } from "next-auth/react";

export function BotonSalir() {
  return (
    <button
      type="button"
      onClick={() => signOut({ callbackUrl: "/login" })}
      className="rounded-md px-3 py-1.5 text-sm text-stone-600 hover:bg-stone-100"
    >
      Salir
    </button>
  );
}
