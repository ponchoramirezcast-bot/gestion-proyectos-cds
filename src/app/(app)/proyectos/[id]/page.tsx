import { desc, eq } from "drizzle-orm";
import { alias } from "drizzle-orm/sqlite-core";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db, schema } from "@/db";
import { fecha, mxn } from "@/lib/formato";
import { puedeEditar } from "@/lib/proyectos";
import { estaEnRiesgo } from "@/lib/riesgo";
import { requerirUsuario } from "@/lib/sesion";

const lider = alias(schema.user, "lider");

export default async function ProyectoPage({ params }: PageProps<"/proyectos/[id]">) {
  const usuario = await requerirUsuario();
  const id = Number((await params).id);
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

  const [ultimo] = await db
    .select()
    .from(schema.avances)
    .where(eq(schema.avances.proyectoId, id))
    .orderBy(desc(schema.avances.fecha), desc(schema.avances.id))
    .limit(1);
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
        {puedeEditar(usuario, p) && (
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

      <p className="text-sm text-slate-500">
        Avances con fotos, requerimientos, hitos y comentarios llegan en el siguiente paso.
      </p>
    </div>
  );
}
