import { desc, eq } from "drizzle-orm";
import Link from "next/link";
import { db, schema } from "@/db";
import { fecha, mxn } from "@/lib/formato";
import { estaEnRiesgo } from "@/lib/riesgo";
import { requerirUsuario } from "@/lib/sesion";

export default async function ProyectosPage() {
  const usuario = await requerirUsuario();
  const filas = await db
    .select({
      id: schema.proyectos.id,
      folio: schema.proyectos.folio,
      nombre: schema.proyectos.nombre,
      categoria: schema.proyectos.categoria,
      estatus: schema.proyectos.estatus,
      fechaCompromiso: schema.proyectos.fechaCompromiso,
      presupuestoMxn: schema.proyectos.presupuestoMxn,
      planta: schema.ubicaciones.nombre,
      codigo: schema.ubicaciones.codigo,
    })
    .from(schema.proyectos)
    .leftJoin(schema.ubicaciones, eq(schema.proyectos.ubicacionId, schema.ubicaciones.id))
    .orderBy(desc(schema.proyectos.id));

  return (
    <div className="space-y-4">
      <div className="flex items-center">
        <h1 className="text-2xl font-semibold">Proyectos</h1>
        {usuario.rol !== "consulta" && (
          <Link href="/proyectos/nuevo" className="boton ml-auto">+ Nuevo proyecto</Link>
        )}
      </div>
      {filas.length === 0 ? (
        <p className="tarjeta text-sm text-slate-500">Aún no hay proyectos.</p>
      ) : (
        <div className="tarjeta overflow-x-auto p-0">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-slate-500">
              <tr>
                {["Folio", "Nombre", "Cat.", "Planta", "Presupuesto", "Compromiso", "Estatus"].map((h) => (
                  <th key={h} className="px-4 py-2 font-medium">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filas.map((p) => (
                <tr key={p.id} className="border-t border-slate-100 hover:bg-slate-50">
                  <td className="px-4 py-2 text-slate-500">{p.folio}</td>
                  <td className="px-4 py-2">
                    <Link href={`/proyectos/${p.id}`} className="font-medium text-sky-800 hover:underline">{p.nombre}</Link>
                  </td>
                  <td className="px-4 py-2">{p.categoria}</td>
                  <td className="px-4 py-2">{p.planta ? (p.codigo ?? p.planta) : <span className="text-amber-700">Sin definir</span>}</td>
                  <td className="px-4 py-2">{mxn.format(p.presupuestoMxn)}</td>
                  <td className="px-4 py-2">{fecha(p.fechaCompromiso)}</td>
                  <td className="px-4 py-2">
                    {estaEnRiesgo(p) ? <span className="font-medium text-red-600">En riesgo</span> : p.estatus}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
