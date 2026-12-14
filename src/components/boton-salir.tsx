"use client";

import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { IconoSalir } from "./iconos";

export function BotonSalir({ className = "" }: { className?: string }) {
  const router = useRouter();
  return (
    <button
      type="button"
      aria-label="Cerrar sesión"
      title="Cerrar sesión"
      className={`inline-flex size-11 items-center justify-center rounded-xl border transition-colors ${className}`}
      onClick={async () => {
        await authClient.signOut();
        router.push("/login");
        router.refresh();
      }}
    >
      <IconoSalir />
    </button>
  );
}
