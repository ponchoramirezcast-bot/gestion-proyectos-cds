import { desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { estaEnRiesgo } from "@/lib/riesgo";
import { requerirUsuario } from "@/lib/sesion";

export default async function ProyectosPage() {
  await requerirUsuario();
  const filas = await db
    .select({
      id: schema.proyectos.id,
      folio: schema.proyectos.folio,
      nombre: schema.proyectos.nombre,
      categoria: schema.proyectos.categoria,
      estatus: schema.proyectos.estatus,
      fechaCompromiso: schema.proyectos.fechaCompromiso,
      planta: schema.ubicaciones.nombre,
    })
    .from(schema.proyectos)
    .leftJoin(schema.ubicaciones, eq(schema.proyectos.ubicacionId, schema.ubicaciones.id))
    .orderBy(desc(schema.proyectos.id));

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Proyectos</h1>
      {filas.length === 0 ? (
        <p className="tarjeta text-sm text-slate-500">
          Aún no hay proyectos. El alta de proyectos y la carga desde Excel llegan en el siguiente paso.
        </p>
      ) : (
        <table className="tarjeta w-full text-sm">
          <thead className="text-left text-slate-500">
            <tr><th>Folio</th><th>Nombre</th><th>Cat.</th><th>Planta</th><th>Compromiso</th><th>Estatus</th></tr>
          </thead>
          <tbody>
            {filas.map((p) => (
              <tr key={p.id} className="border-t border-slate-100">
                <td>{p.folio}</td><td>{p.nombre}</td><td>{p.categoria}</td>
                <td>{p.planta ?? "Sin definir"}</td><td>{p.fechaCompromiso}</td>
                <td>{estaEnRiesgo(p) ? <span className="text-red-600">En riesgo</span> : p.estatus}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
