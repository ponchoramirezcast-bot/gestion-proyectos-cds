"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { IconoCatalogos, IconoDashboard, IconoProyectos, IconoUsuarios } from "./iconos";

const ICONOS = { dashboard: IconoDashboard, proyectos: IconoProyectos, catalogos: IconoCatalogos, usuarios: IconoUsuarios };
export type Enlace = { href: string; texto: string; icono: keyof typeof ICONOS; aviso?: number };

const activo = (ruta: string, href: string) => (href === "/" ? ruta === "/" : ruta.startsWith(href));

/** Menú lateral (computadora). */
export function MenuLateral({ enlaces }: { enlaces: Enlace[] }) {
  const ruta = usePathname();
  return (
    <nav aria-label="Menú principal" className="flex flex-col gap-1 text-sm font-semibold">
      {enlaces.map((e) => {
        const Icono = ICONOS[e.icono];
        const on = activo(ruta, e.href);
        return (
          <Link
            key={e.href}
            href={e.href}
            aria-current={on ? "page" : undefined}
            className={`flex min-h-11 items-center gap-3 rounded-xl px-3.5 transition-colors ${
              on ? "bg-menu-activo text-[#2a1577] dark:text-white" : "text-[#e4dfff] hover:bg-white/10"
            }`}
          >
            <Icono size={18} />
            <span className="flex-1">{e.texto}</span>
            {!!e.aviso && <span className="rounded-full bg-amber-500 px-2 text-xs font-bold text-[#2a1577]">{e.aviso}</span>}
          </Link>
        );
      })}
    </nav>
  );
}

/** Barra inferior (celular). */
export function MenuInferior({ enlaces }: { enlaces: Enlace[] }) {
  const ruta = usePathname();
  return (
    <nav
      aria-label="Menú principal"
      className="fixed inset-x-0 bottom-0 z-30 grid border-t border-slate-200 bg-superficie pb-[env(safe-area-inset-bottom)] lg:hidden"
      style={{ gridTemplateColumns: `repeat(${enlaces.length}, minmax(0, 1fr))` }}
    >
      {enlaces.map((e) => {
        const Icono = ICONOS[e.icono];
        const on = activo(ruta, e.href);
        return (
          <Link
            key={e.href}
            href={e.href}
            aria-current={on ? "page" : undefined}
            className={`relative flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${on ? "text-sky-700" : "text-slate-500"}`}
          >
            <Icono size={22} />
            {e.texto}
            {!!e.aviso && <span className="absolute top-1.5 right-[calc(50%-20px)] size-2.5 rounded-full bg-amber-500" />}
          </Link>
        );
      })}
    </nav>
  );
}
