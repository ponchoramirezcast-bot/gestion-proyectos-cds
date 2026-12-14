import Link from "next/link";
import { IconoMas } from "@/components/iconos";
import { ESTILO_SEMAFORO, FilaSemaforo } from "@/components/semaforo";
import { hoyMx, type Semaforo } from "@/lib/riesgo";
import { requerirUsuario } from "@/lib/sesion";
import { proyectosConSemaforo } from "@/lib/tablero";

const FILTROS: [Semaforo | null, string][] = [
  [null, "Todos"],
  ["riesgo", "En riesgo"],
  ["atencion", "Atención"],
  ["a-tiempo", "En tiempo"],
  ["cerrado", "Cerrados"],
];

export default async function ProyectosPage({ searchParams }: PageProps<"/proyectos">) {
  const usuario = await requerirUsuario();
  const { ver } = await searchParams;
  const filtro = FILTROS.find(([k]) => k === ver)?.[0] ?? null;
  const hoy = hoyMx();
  const todos = await proyectosConSemaforo(hoy);
  const filas = filtro ? todos.filter((p) => p.semaforo === filtro) : todos;

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Cartera de proyectos</p>
          <h1 className="titulo mt-1">Proyectos</h1>
        </div>
        {usuario.rol !== "consulta" && (
          <Link href="/proyectos/nuevo" className="boton"><IconoMas size={18} />Nuevo proyecto</Link>
        )}
      </header>

      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label="Filtrar por semáforo">
        {FILTROS.map(([k, t]) => {
          const n = k ? todos.filter((p) => p.semaforo === k).length : todos.length;
          return (
            <Link key={t} href={k ? `/proyectos?ver=${k}` : "/proyectos"} className={`chip gap-2 ${filtro === k ? "chip-activo" : ""}`}>
              {k && <span aria-hidden="true" className={`size-2.5 rounded-full ${ESTILO_SEMAFORO[k].punto.split(" ")[0]}`} />}
              {t} <span className="opacity-70">{n}</span>
            </Link>
          );
        })}
      </div>

      <section className="tarjeta px-3 py-2 sm:px-4">
        {filas.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500">
            {todos.length === 0 ? "Aún no hay proyectos." : "No hay proyectos con este filtro."}
          </p>
        ) : (
          <ul>{filas.map((p) => <FilaSemaforo key={p.id} p={p} hoy={hoy} />)}</ul>
        )}
      </section>
    </div>
  );
}
