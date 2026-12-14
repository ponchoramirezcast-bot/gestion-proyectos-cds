import Link from "next/link";
import { IconoMas } from "@/components/iconos";
import { FilaSemaforo, LeyendaSemaforo } from "@/components/semaforo";
import { CATEGORIAS, ESTATUS } from "@/lib/constantes";
import { diaMes, mxnCorto } from "@/lib/formato";
import { diasEntre, hoyMx } from "@/lib/riesgo";
import { requerirUsuario } from "@/lib/sesion";
import { proyectosConSemaforo } from "@/lib/tablero";

const NOMBRE_CATEGORIA: Record<string, string> = {
  C1: "Crecimiento e innovación",
  C2: "Productividad",
  C3: "Calidad y normatividad",
  C4: "Mtto. mayor y seguridad",
  NA: "No aplica",
};

export default async function DashboardPage({ searchParams }: PageProps<"/">) {
  const usuario = await requerirUsuario();
  const sp = await searchParams;
  const planta = typeof sp.planta === "string" ? sp.planta : null;
  const cat = typeof sp.cat === "string" && (CATEGORIAS as readonly string[]).includes(sp.cat) ? sp.cat : null;
  const hoy = hoyMx();

  const todos = await proyectosConSemaforo(hoy);
  // Plantas con al menos un proyecto: salen solas al cargar proyectos o plantas nuevas.
  // Se muestra el código corto (Catálogos) si existe; si no, el nombre.
  const plantas = [...new Map(todos.map((p) => [p.ubicacionId === null ? "sin" : String(p.ubicacionId), p.codigo ?? p.planta ?? "Sin planta"])).entries()]
    .sort(([a, x], [b, y]) => (a === "sin" ? 1 : b === "sin" ? -1 : x.localeCompare(y, "es")));
  const coincidePlanta = (p: { ubicacionId: number | null }) =>
    !planta || (planta === "sin" ? p.ubicacionId === null : String(p.ubicacionId) === planta);
  const proyectos = todos.filter(
    (p) => coincidePlanta(p) && (!cat || p.categoria === cat) && p.estatus !== "Cancelado",
  );

  const presupuesto = proyectos.reduce((s, p) => s + p.presupuestoMxn, 0);
  const ejercido = proyectos.reduce((s, p) => s + p.ejercidoMxn, 0);
  const pctEjercido = presupuesto > 0 ? (ejercido / presupuesto) * 100 : 0;
  const conAvance = proyectos.filter((p) => p.avance != null);
  const avanceProm = conAvance.length ? conAvance.reduce((s, p) => s + (p.avance ?? 0), 0) / conAvance.length : 0;
  const enRiesgo = proyectos.filter((p) => p.semaforo === "riesgo").length;
  const enAtencion = proyectos.filter((p) => p.semaforo === "atencion").length;
  const activos = proyectos.filter((p) => p.semaforo !== "cerrado");
  const proximas = activos.filter((p) => p.fechaCompromiso >= hoy).sort((a, b) => a.fechaCompromiso.localeCompare(b.fechaCompromiso)).slice(0, 4);
  const porCategoria = CATEGORIAS.map((c) => {
    const ps = proyectos.filter((p) => p.categoria === c);
    return { c, n: ps.length, presupuesto: ps.reduce((s, p) => s + p.presupuestoMxn, 0), ejercido: ps.reduce((s, p) => s + p.ejercidoMxn, 0) };
  }).filter((x) => (!cat || x.c === cat) && (x.c !== "NA" || x.n > 0));

  const url = (cambios: Record<string, string | null>) => {
    const q = new URLSearchParams();
    const v = { planta, cat, ...cambios };
    for (const [k, val] of Object.entries(v)) if (val) q.set(k, val);
    const s = q.toString();
    return s ? `/?${s}` : "/";
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Dashboard ejecutivo · Proyectos</p>
          <h1 className="titulo mt-1">Resumen de proyectos</h1>
        </div>
        {usuario.rol !== "consulta" && (
          <Link href="/proyectos/nuevo" className="boton"><IconoMas size={18} />Nuevo proyecto</Link>
        )}
      </header>

      <div className="space-y-2">
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label="Filtrar por planta">
          <Link href={url({ planta: null })} className={`chip ${!planta ? "chip-activo" : ""}`}>Todas las plantas</Link>
          {plantas.map(([id, nombre]) => (
            <Link key={id} href={url({ planta: id })} className={`chip ${planta === id ? "chip-activo" : ""}`}>{nombre}</Link>
          ))}
        </div>
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label="Filtrar por categoría">
          <Link href={url({ cat: null })} className={`chip ${!cat ? "chip-activo" : ""}`}>Todas las categorías</Link>
          {CATEGORIAS.filter((c) => c !== "NA" || todos.some((p) => p.categoria === "NA")).map((c) => (
            <Link key={c} href={url({ cat: c })} className={`chip ${cat === c ? "chip-activo" : ""}`} title={NOMBRE_CATEGORIA[c]}>
              {c}<span className="ml-1 hidden font-medium sm:inline">· {NOMBRE_CATEGORIA[c]}</span>
            </Link>
          ))}
        </div>
      </div>

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4" aria-label="Indicadores">
        <div className="tarjeta">
          <p className="text-xs font-bold tracking-wider text-slate-500 uppercase">Presupuesto</p>
          <p className="mt-1.5 text-2xl font-extrabold text-titulo lg:text-3xl">{mxnCorto(presupuesto)}</p>
          <p className="mt-1 text-sm text-slate-500">{proyectos.length} proyecto{proyectos.length === 1 ? "" : "s"}</p>
        </div>
        <div className="tarjeta">
          <p className="text-xs font-bold tracking-wider text-slate-500 uppercase">Ejercido</p>
          <p className="mt-1.5 text-2xl font-extrabold text-titulo lg:text-3xl">{mxnCorto(ejercido)}</p>
          <div className="mt-2 h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-lala" style={{ width: `${Math.min(pctEjercido, 100)}%` }} /></div>
          <p className="mt-1 text-sm text-slate-500">{pctEjercido.toFixed(0)}% del presupuesto</p>
        </div>
        <div className="tarjeta flex items-center gap-4">
          <svg role="img" aria-label={`Avance promedio ${avanceProm.toFixed(0)}%`} viewBox="0 0 36 36" className="size-16 shrink-0 lg:size-20">
            <circle cx="18" cy="18" r="15.9" fill="none" className="stroke-slate-100" strokeWidth="4" />
            <circle cx="18" cy="18" r="15.9" fill="none" className="stroke-sky-600" strokeWidth="4" strokeDasharray={`${avanceProm} 100`} strokeLinecap="round" transform="rotate(-90 18 18)" />
            <text x="18" y="21" textAnchor="middle" fontSize="9" fontWeight="800" className="fill-titulo">{avanceProm.toFixed(0)}%</text>
          </svg>
          <div>
            <p className="text-xs font-bold tracking-wider text-slate-500 uppercase">Avance promedio</p>
            <p className="mt-1 text-sm text-slate-500">De {conAvance.length} con avances</p>
          </div>
        </div>
        <div className={`rounded-2xl border p-5 ${enRiesgo ? "border-red-200 bg-red-50" : "border-slate-100 bg-superficie shadow-(--sombra)"}`}>
          <p className={`text-xs font-bold tracking-wider uppercase ${enRiesgo ? "text-red-700" : "text-slate-500"}`}>Atención</p>
          <p className={`mt-1.5 text-2xl font-extrabold lg:text-3xl ${enRiesgo ? "text-red-700" : "text-titulo"}`}>
            {enRiesgo} <span className="text-base font-bold">en riesgo</span>
          </p>
          <p className={`mt-1 text-sm ${enRiesgo ? "text-red-700" : "text-slate-500"}`}>{enAtencion} vence{enAtencion === 1 ? "" : "n"} en 15 días o menos</p>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6" aria-label="Proyectos por estatus">
        {ESTATUS.map((e) => (
          <div key={e} className="flex items-center justify-between gap-2 rounded-2xl bg-superficie px-4 py-3 shadow-(--sombra)">
            <span className="text-[13px] font-semibold text-slate-700">{e}</span>
            <span className={`text-xl font-extrabold ${e === "En ejecución" ? "text-lala" : e === "Finalizado" ? "text-green-700" : "text-slate-500"}`}>
              {todos.filter((p) => p.estatus === e && coincidePlanta(p) && (!cat || p.categoria === cat)).length}
            </span>
          </div>
        ))}
      </section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="tarjeta space-y-4">
          <h2 className="text-lg font-extrabold text-titulo">Presupuesto vs. ejercido por categoría</h2>
          {porCategoria.map((x) => (
            <div key={x.c} className="space-y-1.5">
              <div className="flex justify-between gap-3 text-sm font-semibold">
                <span>{x.c} · {NOMBRE_CATEGORIA[x.c]}</span>
                <span className="text-right text-slate-500">{x.n ? `${mxnCorto(x.ejercido)} de ${mxnCorto(x.presupuesto)}` : "Sin proyectos"}</span>
              </div>
              <div className="h-3 rounded-full bg-slate-100">
                {x.presupuesto > 0 && <div className="h-3 rounded-full bg-sky-700" style={{ width: `${Math.min((x.ejercido / x.presupuesto) * 100, 100)}%` }} />}
              </div>
            </div>
          ))}
        </section>
        <section className="tarjeta space-y-3">
          <h2 className="text-lg font-extrabold text-titulo">Próximas fechas compromiso</h2>
          {proximas.length === 0 && <p className="text-sm text-slate-500">No hay fechas próximas.</p>}
          {proximas.map((p) => {
            const { dia, mes } = diaMes(p.fechaCompromiso);
            const pronto = p.semaforo === "atencion";
            const d = diasEntre(hoy, p.fechaCompromiso);
            return (
              <Link key={p.id} href={`/proyectos/${p.id}`} className="flex items-center gap-4 rounded-xl p-1 hover:bg-slate-50">
                <span className={`w-13 shrink-0 rounded-xl py-1.5 text-center leading-tight ${pronto ? "bg-amber-50 text-amber-700" : "bg-sky-100 text-sky-700"}`}>
                  <span className="block text-lg font-extrabold">{dia}</span>
                  <span className="block text-[11px] font-bold">{mes}</span>
                </span>
                <span className="min-w-0">
                  <span className="block truncate font-bold">{p.nombre}</span>
                  <span className="block text-xs text-slate-500">
                    {p.codigo ?? p.planta ?? "Planta por definir"} · {d === 0 ? "vence hoy" : `en ${d} día${d === 1 ? "" : "s"}`}
                    {p.avance != null && ` · ${p.avance.toFixed(0)}%`}
                  </span>
                </span>
              </Link>
            );
          })}
        </section>
      </div>

      <section className="tarjeta space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-extrabold text-titulo">Proyectos · semáforo</h2>
          <LeyendaSemaforo />
        </div>
        {activos.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-500">
            {todos.length === 0 ? "Aún no hay proyectos registrados." : "No hay proyectos activos con este filtro."}
          </p>
        ) : (
          <ul>{activos.map((p) => <FilaSemaforo key={p.id} p={p} hoy={hoy} />)}</ul>
        )}
        <Link href="/proyectos" className="inline-block text-sm font-bold text-sky-700 hover:underline">Ver todos los proyectos →</Link>
      </section>
    </div>
  );
}
