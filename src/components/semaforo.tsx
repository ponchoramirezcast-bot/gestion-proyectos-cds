import Link from "next/link";
import { fecha } from "@/lib/formato";
import { diasEntre, type Semaforo } from "@/lib/riesgo";
import { IconoFlecha } from "./iconos";

export const ESTILO_SEMAFORO: Record<Semaforo, { punto: string; chip: string; texto: string }> = {
  riesgo: { punto: "bg-red-500 ring-red-100", chip: "bg-red-50 text-red-700", texto: "En riesgo" },
  atencion: { punto: "bg-amber-500 ring-amber-100", chip: "bg-amber-50 text-amber-700", texto: "Atención" },
  "a-tiempo": { punto: "bg-green-500 ring-green-100", chip: "bg-green-50 text-green-700", texto: "En tiempo" },
  cerrado: { punto: "bg-slate-300 ring-slate-100", chip: "bg-slate-100 text-slate-600", texto: "Cerrado" },
};

export function PuntoSemaforo({ s }: { s: Semaforo }) {
  return <span aria-hidden="true" className={`size-3 shrink-0 rounded-full ring-4 ${ESTILO_SEMAFORO[s].punto}`} />;
}

/** Texto corto de la fecha compromiso según el semáforo. */
export function cuandoVence(s: Semaforo, fechaCompromiso: string, hoy: string, estatus: string) {
  if (s === "cerrado") return estatus;
  const d = diasEntre(hoy, fechaCompromiso);
  if (d < 0) return `Venció hace ${-d} día${d === -1 ? "" : "s"}`;
  if (d === 0) return "Vence hoy";
  if (d <= 15) return `Vence en ${d} día${d === 1 ? "" : "s"}`;
  return `Compromiso ${fecha(fechaCompromiso)}`;
}

export type FilaProyecto = {
  id: number;
  nombre: string;
  folio: string;
  categoria: string;
  estatus: string;
  fechaCompromiso: string;
  planta: string | null;
  codigo: string | null;
  avance: number | null;
  semaforo: Semaforo;
};

/** Renglón tocable de la lista con semáforo: lleva a la ficha del proyecto. */
export function FilaSemaforo({ p, hoy }: { p: FilaProyecto; hoy: string }) {
  const e = ESTILO_SEMAFORO[p.semaforo];
  const lugar = p.planta ? (p.codigo ? `${p.codigo} · ${p.planta}` : p.planta) : "Planta por definir";
  return (
    <li className="border-t border-slate-100 first:border-t-0">
      <Link
        href={`/proyectos/${p.id}`}
        className="group flex min-h-16 items-center gap-3 rounded-xl px-2 py-3 transition-colors hover:bg-slate-50 sm:gap-4"
      >
        <PuntoSemaforo s={p.semaforo} />
        <span className="min-w-0 flex-1">
          <span className="block font-bold leading-snug text-slate-900 group-hover:text-sky-700">{p.nombre}</span>
          <span className="block text-xs text-slate-500">
            {p.categoria} · {lugar} · {cuandoVence(p.semaforo, p.fechaCompromiso, hoy, p.estatus)}
          </span>
        </span>
        {p.avance != null && (
          <span className="hidden w-28 items-center gap-2 sm:flex">
            <span className="h-1.5 flex-1 rounded-full bg-slate-100">
              <span className="block h-1.5 rounded-full bg-sky-600" style={{ width: `${Math.min(p.avance, 100)}%` }} />
            </span>
            <span className="w-9 text-right text-xs font-bold">{p.avance.toFixed(0)}%</span>
          </span>
        )}
        <span className={`hidden rounded-full px-3 py-1 text-xs font-bold whitespace-nowrap md:inline ${e.chip}`}>{e.texto}</span>
        <span className="sr-only">{e.texto}</span>
        <IconoFlecha size={18} className="shrink-0 text-slate-400" />
      </Link>
    </li>
  );
}

export function LeyendaSemaforo() {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-semibold text-slate-500">
      <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-green-500" />En tiempo</span>
      <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-amber-500" />Atención (vence en 15 días o menos)</span>
      <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-red-500" />En riesgo (fecha vencida)</span>
    </div>
  );
}
