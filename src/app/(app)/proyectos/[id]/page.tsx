import { asc, desc, eq } from "drizzle-orm";
import { alias } from "drizzle-orm/sqlite-core";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db, schema } from "@/db";
import { fecha, mxn } from "@/lib/formato";
import { puedeEditar } from "@/lib/proyectos";
import { estaEnRiesgo } from "@/lib/riesgo";
import { requerirUsuario } from "@/lib/sesion";
import { ESTATUS_REQUERIMIENTO, TIPOS_REQUERIMIENTO } from "@/lib/constantes";
import { hoyMx } from "@/lib/riesgo";
import { GraficaAvance } from "./grafica-avance";
import {
  agregarHito, agregarRequerimiento, borrarAvance, borrarHito, borrarRequerimiento,
  borrarAdjunto, cambiarEstatusRequerimiento, comentar, marcarHito, registrarAvance, subirAdjunto,
} from "./seguimiento-acciones";
import { FormularioAvance } from "./formulario-avance";
import { archivosDisponibles, esImagen } from "@/lib/archivos";
import { BotonAccion, FormularioSimple, SelectorAccion } from "./seguimiento-ui";

const PESTANAS = [
  ["avances", "Avances"],
  ["requerimientos", "Requerimientos"],
  ["hitos", "Hitos"],
  ["comentarios", "Comentarios"],
] as const;
type Pestana = (typeof PESTANAS)[number][0];

const lider = alias(schema.user, "lider");

export default async function ProyectoPage({ params, searchParams }: PageProps<"/proyectos/[id]">) {
  const usuario = await requerirUsuario();
  const id = Number((await params).id);
  const tabParam = (await searchParams).tab;
  const tab: Pestana = PESTANAS.some(([k]) => k === tabParam) ? (tabParam as Pestana) : "avances";
  const [fila] = await db
    .select({
      p: schema.proyectos,
      tipo: schema.tiposInversion.nombre,
      planta: schema.ubicaciones.nombre,
      codigo: schema.ubicaciones.codigo,
      lider: lider.name,
    })
    .from(schema.proyectos)
    .leftJoin(schema.tiposInversion, eq(schema.proyectos.tipoInversionId, schema.tiposInversion.id))
    .leftJoin(schema.ubicaciones, eq(schema.proyectos.ubicacionId, schema.ubicaciones.id))
    .leftJoin(lider, eq(schema.proyectos.liderId, lider.id))
    .where(eq(schema.proyectos.id, id));
  if (!fila) notFound();
  const { p } = fila;

  const autor = alias(schema.user, "autor");
  const [avances, requerimientos, hitos, comentarios, adjuntos] = await Promise.all([
    db
      .select({ a: schema.avances, autor: autor.name })
      .from(schema.avances)
      .leftJoin(autor, eq(schema.avances.autorId, autor.id))
      .where(eq(schema.avances.proyectoId, id))
      .orderBy(desc(schema.avances.fecha), desc(schema.avances.id)),
    db.select().from(schema.requerimientos).where(eq(schema.requerimientos.proyectoId, id)).orderBy(asc(schema.requerimientos.id)),
    db.select().from(schema.hitos).where(eq(schema.hitos.proyectoId, id)).orderBy(asc(schema.hitos.fechaCompromiso)),
    db
      .select({ c: schema.comentarios, autor: autor.name })
      .from(schema.comentarios)
      .leftJoin(autor, eq(schema.comentarios.autorId, autor.id))
      .where(eq(schema.comentarios.proyectoId, id))
      .orderBy(desc(schema.comentarios.id)),
    db
      .select({ id: schema.adjuntos.id, avanceId: schema.adjuntos.avanceId, nombre: schema.adjuntos.nombre, tipoMime: schema.adjuntos.tipoMime })
      .from(schema.adjuntos)
      .innerJoin(schema.avances, eq(schema.adjuntos.avanceId, schema.avances.id))
      .where(eq(schema.avances.proyectoId, id))
      .orderBy(asc(schema.adjuntos.id)),
  ]);
  const adjuntosPorAvance = Map.groupBy(adjuntos, (a) => a.avanceId);
  const ultimo = avances[0]?.a;
  const editable = puedeEditar(usuario, p);
  const conteo: Record<Pestana, number> = {
    avances: avances.length,
    requerimientos: requerimientos.filter((r) => r.estatus !== "Cubierto").length,
    hitos: hitos.filter((h) => !h.fechaReal).length,
    comentarios: comentarios.length,
  };
  const avance = ultimo?.porcentaje ?? 0;
  const ejercido = ultimo?.ejercidoMxn ?? 0;
  const riesgo = estaEnRiesgo(p);

  const dato = (k: string, v: React.ReactNode) => (
    <div>
      <dt className="text-xs uppercase text-slate-500">{k}</dt>
      <dd className="font-medium">{v}</dd>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start gap-4">
        <div>
          <p className="text-sm text-slate-500">{p.folio} · {p.categoria} · {fila.tipo ?? "Sin tipo"}</p>
          <h1 className="text-2xl font-semibold">{p.nombre}</h1>
        </div>
        <span
          className={`rounded-full px-3 py-1 text-sm font-medium ${
            riesgo ? "bg-red-100 text-red-700" : p.estatus === "Finalizado" ? "bg-green-100 text-green-700" : "bg-sky-100 text-sky-800"
          }`}
        >
          {riesgo ? `En riesgo · ${p.estatus}` : p.estatus}
        </span>
        {editable && (
          <Link href={`/proyectos/${id}/editar`} className="boton-secundario ml-auto">Editar</Link>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="tarjeta">
          <p className="text-sm text-slate-500">Avance</p>
          <p className="text-3xl font-semibold">{avance.toFixed(0)}%</p>
          <div className="mt-2 h-2 rounded bg-slate-100">
            <div className="h-2 rounded bg-sky-600" style={{ width: `${Math.min(avance, 100)}%` }} />
          </div>
        </div>
        <div className="tarjeta">
          <p className="text-sm text-slate-500">Ejercido / Presupuesto</p>
          <p className="text-3xl font-semibold">{mxn.format(ejercido)}</p>
          <p className="text-sm text-slate-500">
            de {mxn.format(p.presupuestoMxn)}
            {p.presupuestoMxn > 0 && ` (${((ejercido / p.presupuestoMxn) * 100).toFixed(0)}%)`}
          </p>
        </div>
        <div className="tarjeta">
          <p className="text-sm text-slate-500">Fecha compromiso</p>
          <p className={`text-3xl font-semibold ${riesgo ? "text-red-600" : ""}`}>{fecha(p.fechaCompromiso)}</p>
          <p className="text-sm text-slate-500">Inicio {fecha(p.fechaInicio)}</p>
        </div>
      </div>

      <dl className="tarjeta grid gap-4 md:grid-cols-4">
        {dato("Planta / CEDIS", fila.planta ? `${fila.codigo ? `${fila.codigo} · ` : ""}${fila.planta}` : "Sin definir")}
        {dato("Líder", fila.lider ?? "—")}
        {dato("Sponsor", p.sponsor ?? "—")}
        {dato("Ahorro anual esperado", p.ahorroAnualMxn != null ? mxn.format(p.ahorroAnualMxn) : "—")}
      </dl>

      <section className="tarjeta space-y-3">
        <div>
          <h2 className="text-sm font-semibold uppercase text-slate-500">Contexto</h2>
          <p className="whitespace-pre-line">{p.contexto}</p>
        </div>
        {p.objetivo && (
          <div>
            <h2 className="text-sm font-semibold uppercase text-slate-500">Objetivo</h2>
            <p className="whitespace-pre-line">{p.objetivo}</p>
          </div>
        )}
        {p.beneficio && (
          <div>
            <h2 className="text-sm font-semibold uppercase text-slate-500">Beneficio esperado</h2>
            <p className="whitespace-pre-line">{p.beneficio}</p>
          </div>
        )}
      </section>

      <nav className="flex gap-1 border-b border-slate-200">
        {PESTANAS.map(([k, t]) => (
          <Link
            key={k}
            href={`/proyectos/${id}?tab=${k}`}
            scroll={false}
            className={`-mb-px border-b-2 px-4 py-2 text-sm ${tab === k ? "border-sky-700 font-medium text-sky-800" : "border-transparent text-slate-500 hover:text-slate-800"}`}
          >
            {t} {conteo[k] > 0 && <span className="ml-1 rounded-full bg-slate-100 px-2 text-xs">{conteo[k]}</span>}
          </Link>
        ))}
      </nav>

      {tab === "avances" && (
        <section className="space-y-4">
          {editable && (
            <FormularioAvance
              registrar={registrarAvance.bind(null, id)}
              subir={subirAdjunto.bind(null, id)}
              permiteArchivos={archivosDisponibles()}
            >
              <div><label className="etiqueta">Fecha</label><input type="date" name="fecha" defaultValue={hoyMx()} max={hoyMx()} required className="campo" /></div>
              <div><label className="etiqueta">% de avance</label><input type="number" name="porcentaje" min={0} max={100} step={1} defaultValue={avance} required className="campo" /></div>
              <div className="md:col-span-2"><label className="etiqueta">Ejercido acumulado (MXN)</label><input name="ejercidoMxn" inputMode="decimal" defaultValue={ultimo?.ejercidoMxn ?? ""} className="campo" /></div>
              <div className="md:col-span-2"><label className="etiqueta">¿Qué se hizo?</label><textarea name="comentario" required rows={2} className="campo" /></div>
              <div className="md:col-span-2"><label className="etiqueta">Siguiente paso</label><textarea name="siguientePaso" rows={2} className="campo" /></div>
            </FormularioAvance>
          )}
          {avances.length > 1 && (
            <div className="tarjeta">
              <GraficaAvance puntos={[...avances].reverse().map(({ a }) => ({ fecha: a.fecha, porcentaje: a.porcentaje }))} />
            </div>
          )}
          {avances.length === 0 ? (
            <p className="text-sm text-slate-500">Aún no hay avances registrados.</p>
          ) : (
            <ol className="space-y-3">
              {avances.map(({ a, autor }) => (
                <li key={a.id} className="tarjeta">
                  <div className="flex flex-wrap items-baseline gap-3">
                    <span className="text-lg font-semibold">{a.porcentaje}%</span>
                    <span className="text-sm text-slate-500">{fecha(a.fecha)} · {autor ?? "—"}</span>
                    {a.ejercidoMxn != null && <span className="text-sm text-slate-500">Ejercido {mxn.format(a.ejercidoMxn)}</span>}
                    {usuario.rol === "admin" && (
                      <span className="ml-auto"><BotonAccion accion={borrarAvance.bind(null, id, a.id)} confirmar="¿Borrar este avance?">Borrar</BotonAccion></span>
                    )}
                  </div>
                  <p className="mt-2 whitespace-pre-line">{a.comentario}</p>
                  {a.siguientePaso && <p className="mt-1 text-sm text-slate-600"><strong>Siguiente paso:</strong> {a.siguientePaso}</p>}
                  {adjuntosPorAvance.get(a.id) && (
                    <div className="mt-3 flex flex-wrap gap-3">
                      {adjuntosPorAvance.get(a.id)!.map((f) => (
                        <div key={f.id} className="group relative">
                          <a href={`/api/archivos/${f.id}`} target="_blank" rel="noopener" title={f.nombre}>
                            {esImagen(f.tipoMime) && f.tipoMime !== "image/heic" && f.tipoMime !== "image/heif" ? (
                              // eslint-disable-next-line @next/next/no-img-element -- archivo privado servido por nuestra ruta
                              <img src={`/api/archivos/${f.id}`} alt={f.nombre} loading="lazy" className="h-24 w-24 rounded border object-cover" />
                            ) : (
                              <span className="flex h-24 w-24 flex-col items-center justify-center gap-1 rounded border bg-slate-50 p-2 text-center text-xs text-slate-600">
                                <span className="text-2xl">📄</span>
                                <span className="line-clamp-2 break-all">{f.nombre}</span>
                              </span>
                            )}
                          </a>
                          {editable && (
                            <span className="absolute right-1 top-1">
                              <BotonAccion accion={borrarAdjunto.bind(null, id, f.id)} confirmar={`¿Borrar ${f.nombre}?`} className="rounded bg-white/90 px-1.5 text-xs text-red-600 shadow">✕</BotonAccion>
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </li>
              ))}
            </ol>
          )}
        </section>
      )}

      {tab === "requerimientos" && (
        <section className="space-y-4">
          {editable && (
            <FormularioSimple accion={agregarRequerimiento.bind(null, id)} boton="Agregar" className="tarjeta grid gap-3 md:grid-cols-5 md:items-end">
              <div className="md:col-span-2"><label className="etiqueta">¿Qué se necesita?</label><input name="descripcion" required className="campo" /></div>
              <div><label className="etiqueta">Tipo</label><select name="tipo" className="campo">{TIPOS_REQUERIMIENTO.map((t) => <option key={t}>{t}</option>)}</select></div>
              <div><label className="etiqueta">Responsable</label><input name="responsable" className="campo" /></div>
              <div><label className="etiqueta">Fecha requerida</label><input type="date" name="fechaRequerida" className="campo" /></div>
            </FormularioSimple>
          )}
          {requerimientos.length === 0 ? (
            <p className="text-sm text-slate-500">Sin requerimientos registrados.</p>
          ) : (
            <div className="tarjeta overflow-x-auto p-0">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-left text-slate-500">
                  <tr>{["Requerimiento", "Tipo", "Responsable", "Fecha requerida", "Estatus", ""].map((h) => <th key={h} className="px-4 py-2 font-medium">{h}</th>)}</tr>
                </thead>
                <tbody>
                  {requerimientos.map((r) => {
                    const vencido = r.estatus !== "Cubierto" && r.fechaRequerida && r.fechaRequerida < hoyMx();
                    return (
                      <tr key={r.id} className="border-t border-slate-100">
                        <td className="px-4 py-2">{r.descripcion}</td>
                        <td className="px-4 py-2">{r.tipo}</td>
                        <td className="px-4 py-2">{r.responsable ?? "—"}</td>
                        <td className={`px-4 py-2 ${vencido ? "font-medium text-red-600" : ""}`}>{fecha(r.fechaRequerida)}</td>
                        <td className="px-4 py-2">
                          {editable ? (
                            <SelectorAccion valor={r.estatus} opciones={ESTATUS_REQUERIMIENTO} accion={cambiarEstatusRequerimiento.bind(null, id, r.id)} />
                          ) : r.estatus}
                        </td>
                        <td className="px-4 py-2 text-right">
                          {editable && <BotonAccion accion={borrarRequerimiento.bind(null, id, r.id)} confirmar="¿Borrar este requerimiento?">Borrar</BotonAccion>}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {tab === "hitos" && (
        <section className="space-y-4">
          {editable && (
            <FormularioSimple accion={agregarHito.bind(null, id)} boton="Agregar hito" className="tarjeta grid gap-3 md:grid-cols-3 md:items-end">
              <div><label className="etiqueta">Hito</label><input name="nombre" required className="campo" placeholder="Ej. Business case aprobado" /></div>
              <div><label className="etiqueta">Fecha compromiso</label><input type="date" name="fechaCompromiso" required className="campo" /></div>
            </FormularioSimple>
          )}
          {hitos.length === 0 ? (
            <p className="text-sm text-slate-500">Sin hitos registrados.</p>
          ) : (
            <ol className="tarjeta space-y-2">
              {hitos.map((h) => {
                const vencido = !h.fechaReal && h.fechaCompromiso < hoyMx();
                return (
                  <li key={h.id} className="flex flex-wrap items-center gap-3 border-b border-slate-100 pb-2 last:border-0">
                    <span className={`h-3 w-3 rounded-full ${h.fechaReal ? "bg-green-500" : vencido ? "bg-red-500" : "bg-slate-300"}`} />
                    <span className={h.fechaReal ? "text-slate-500 line-through" : "font-medium"}>{h.nombre}</span>
                    <span className={`text-sm ${vencido ? "text-red-600" : "text-slate-500"}`}>
                      Compromiso {fecha(h.fechaCompromiso)}{h.fechaReal && ` · Cumplido ${fecha(h.fechaReal)}`}
                    </span>
                    {editable && (
                      <span className="ml-auto flex gap-2">
                        <BotonAccion accion={marcarHito.bind(null, id, h.id, !h.fechaReal)}>{h.fechaReal ? "Desmarcar" : "Marcar cumplido"}</BotonAccion>
                        <BotonAccion accion={borrarHito.bind(null, id, h.id)} confirmar="¿Borrar este hito?">Borrar</BotonAccion>
                      </span>
                    )}
                  </li>
                );
              })}
            </ol>
          )}
        </section>
      )}

      {tab === "comentarios" && (
        <section className="space-y-4">
          <FormularioSimple accion={comentar.bind(null, id)} boton="Comentar" className="tarjeta space-y-3">
            <textarea name="texto" required rows={2} className="campo" placeholder="Escribe un comentario o pregunta…" />
          </FormularioSimple>
          {comentarios.map(({ c, autor }) => (
            <div key={c.id} className="tarjeta">
              <p className="text-sm text-slate-500">
                <strong className="text-slate-700">{autor ?? "—"}</strong> ·{" "}
                {new Intl.DateTimeFormat("es-MX", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Mexico_City" }).format(c.createdAt)}
              </p>
              <p className="mt-1 whitespace-pre-line">{c.texto}</p>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
