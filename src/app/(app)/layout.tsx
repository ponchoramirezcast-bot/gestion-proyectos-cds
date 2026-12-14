import { isNotNull } from "drizzle-orm";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { BotonSalir } from "@/components/boton-salir";
import { MenuInferior, MenuLateral, type Enlace } from "@/components/menu";
import { BotonTema } from "@/components/tema";
import { db, schema } from "@/db";
import { ETIQUETA_ROL } from "@/lib/permisos";
import { requerirUsuario } from "@/lib/sesion";

type Usuario = Awaited<ReturnType<typeof requerirUsuario>>;

function enlacesPara(usuario: Usuario, solicitudes: number): Enlace[] {
  return [
    { href: "/", texto: "Dashboard", icono: "dashboard" },
    { href: "/proyectos", texto: "Proyectos", icono: "proyectos" },
    ...(usuario.rol === "admin"
      ? ([
          { href: "/catalogos", texto: "Catálogos", icono: "catalogos" },
          { href: "/usuarios", texto: "Usuarios", icono: "usuarios", aviso: solicitudes },
        ] satisfies Enlace[])
      : []),
  ];
}

function Marca({ compacta = false }: { compacta?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-3 rounded-2xl bg-white px-3 py-2.5">
      <Image src="/marca/proyectos-icono.png" alt="" width={compacta ? 32 : 40} height={compacta ? 32 : 40} priority />
      <span className="leading-tight">
        <span className="block text-base font-extrabold text-[#3a1d9f]">Proyectos</span>
        <span className="block text-xs font-semibold text-[#625e87]">Cadena de Suministro</span>
      </span>
    </Link>
  );
}

const CATEGORIAS = [
  ["C1", "Crecimiento e innovación"],
  ["C2", "Productividad"],
  ["C3", "Calidad y normatividad"],
  ["C4", "Mtto. mayor y seguridad"],
] as const;

export default async function AppLayout({ children }: LayoutProps<"/">) {
  // Sin sesión válida, el servidor redirige al login antes de mostrar nada.
  const usuario = await requerirUsuario();
  // Solicitudes de "Olvidé mi contraseña" pendientes (solo las ve el admin).
  const solicitudes =
    usuario.rol === "admin" ? await db.$count(schema.user, isNotNull(schema.user.recuperacionSolicitadaAt)) : 0;
  const enlaces = enlacesPara(usuario, solicitudes);
  const botonOscuro = "border-white/20 text-white hover:bg-white/10";

  return (
    <div className="min-h-screen lg:flex">
      {/* Computadora: menú lateral */}
      <aside className="sticky top-0 hidden h-screen w-68 shrink-0 flex-col gap-7 overflow-y-auto bg-menu px-4 py-6 text-white lg:flex dark:border-r dark:border-slate-200">
        <Marca />
        <MenuLateral enlaces={enlaces} />
        <div className="flex flex-col gap-1">
          <p className="px-3.5 text-[11px] font-bold tracking-[0.12em] text-[#c9beff] uppercase">Categorías</p>
          {CATEGORIAS.map(([c, t]) => (
            <Link key={c} href={`/?cat=${c}`} className="rounded-lg px-3.5 py-2 text-[13px] text-[#e4dfff] hover:bg-white/10">
              <span className="font-bold">{c}</span> · {t}
            </Link>
          ))}
        </div>
        <div className="mt-auto flex items-center gap-3 border-t border-white/15 pt-5">
          <Image src="/marca/lala.png" alt="Lala" width={36} height={30} className="rounded-lg bg-white p-1" />
          <div className="min-w-0 flex-1 text-xs leading-snug">
            <p className="truncate font-bold">{usuario.name}</p>
            <p className="text-[#c9beff]">{ETIQUETA_ROL[usuario.rol]}</p>
          </div>
          <BotonTema className={botonOscuro} />
          <BotonSalir className={botonOscuro} />
        </div>
      </aside>

      {/* Celular: barra superior */}
      <header className="sticky top-0 z-30 flex items-center gap-3 bg-menu px-4 py-3 text-white lg:hidden">
        <Image src="/marca/proyectos-icono.png" alt="" width={36} height={36} className="rounded-xl bg-white p-0.5" />
        <div className="min-w-0 flex-1 leading-tight">
          <p className="font-extrabold">Proyectos CDS</p>
          <p className="truncate text-xs text-[#c9beff]">{usuario.name} · {ETIQUETA_ROL[usuario.rol]}</p>
        </div>
        <BotonTema className={botonOscuro} />
        <BotonSalir className={botonOscuro} />
      </header>

      <main className="min-w-0 flex-1 px-4 pt-5 pb-24 sm:px-6 lg:px-9 lg:pt-8 lg:pb-12">
        <div className="mx-auto max-w-7xl">
          <Suspense fallback={<p className="text-sm text-slate-500">Cargando…</p>}>{children}</Suspense>
        </div>
      </main>
      <MenuInferior enlaces={enlaces} />
    </div>
  );
}
