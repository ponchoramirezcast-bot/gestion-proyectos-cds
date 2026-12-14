import { isNotNull } from "drizzle-orm";
import Link from "next/link";
import { Suspense } from "react";
import { BotonSalir } from "@/components/boton-salir";
import { db, schema } from "@/db";
import { ETIQUETA_ROL } from "@/lib/permisos";
import { requerirUsuario } from "@/lib/sesion";

type Usuario = Awaited<ReturnType<typeof requerirUsuario>>;

/** Parte del encabezado que depende de quién entró. */
function Encabezado({ usuario, solicitudes }: { usuario: Usuario; solicitudes: number }) {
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
            {e.href === "/usuarios" && solicitudes > 0 && (
              <span
                className="ml-1 rounded-full bg-amber-400 px-1.5 text-xs font-semibold text-slate-900"
                title="Solicitudes de recuperación de contraseña"
              >
                {solicitudes}
              </span>
            )}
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
  const solicitudes =
    usuario.rol === "admin" ? await db.$count(schema.user, isNotNull(schema.user.recuperacionSolicitadaAt)) : 0;
  return (
    <div className="min-h-screen">
      <header className="bg-slate-900 text-white">
        <div className="mx-auto flex max-w-7xl items-center gap-6 px-4 py-3">
          <span className="font-semibold">Proyectos | CDS</span>
          <Encabezado usuario={usuario} solicitudes={solicitudes} />
        </div>
      </header>
      <main className="mx-auto max-w-7xl p-4">
        <Suspense fallback={<p className="text-sm text-slate-500">Cargando…</p>}>{children}</Suspense>
      </main>
    </div>
  );
}
