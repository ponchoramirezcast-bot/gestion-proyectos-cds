import Link from "next/link";
import { Suspense } from "react";
import { BotonSalir } from "@/components/boton-salir";
import { ETIQUETA_ROL } from "@/lib/permisos";
import { requerirUsuario } from "@/lib/sesion";

type Usuario = Awaited<ReturnType<typeof requerirUsuario>>;

/** Parte del encabezado que depende de quién entró. */
function Encabezado({ usuario }: { usuario: Usuario }) {
  const enlaces = [
    { href: "/", texto: "Dashboard" },
    { href: "/proyectos", texto: "Proyectos" },
    ...(usuario.rol === "admin"
      ? [
          { href: "/catalogos", texto: "Catálogos" },
          { href: "/usuarios", texto: "Usuarios" },
        ]
      : []),
  ];
  return (
    <>
      <nav className="flex gap-4 text-sm">
        {enlaces.map((e) => (
          <Link key={e.href} href={e.href} className="text-slate-300 hover:text-white">
            {e.texto}
          </Link>
        ))}
      </nav>
      <div className="ml-auto flex items-center gap-4">
        <span className="text-sm text-slate-300">
          {usuario.name} · {ETIQUETA_ROL[usuario.rol]}
        </span>
        <BotonSalir />
      </div>
    </>
  );
}

export default async function AppLayout({ children }: LayoutProps<"/">) {
  // Sin sesión válida, el servidor redirige al login antes de mostrar nada.
  const usuario = await requerirUsuario();
  return (
    <div className="min-h-screen">
      <header className="bg-slate-900 text-white">
        <div className="mx-auto flex max-w-7xl items-center gap-6 px-4 py-3">
          <span className="font-semibold">Proyectos | CDS</span>
          <Encabezado usuario={usuario} />
        </div>
      </header>
      <main className="mx-auto max-w-7xl p-4">
        <Suspense fallback={<p className="text-sm text-slate-500">Cargando…</p>}>{children}</Suspense>
      </main>
    </div>
  );
}
