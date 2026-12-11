import { db, schema } from "@/db";
import { estaEnRiesgo } from "@/lib/riesgo";
import { requerirUsuario } from "@/lib/sesion";

const mxn = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN", maximumFractionDigits: 0 });

export default async function DashboardPage() {
  await requerirUsuario();
  const proyectos = await db
    .select({
      estatus: schema.proyectos.estatus,
      fechaCompromiso: schema.proyectos.fechaCompromiso,
      presupuestoMxn: schema.proyectos.presupuestoMxn,
    })
    .from(schema.proyectos);

  const conteo = (f: (p: (typeof proyectos)[number]) => boolean) => proyectos.filter(f).length;
  const tarjetas = [
    { titulo: "Identificados", valor: conteo((p) => ["Identificado", "Elaborando BC", "Liberación"].includes(p.estatus)) },
    { titulo: "En ejecución", valor: conteo((p) => p.estatus === "En ejecución") },
    { titulo: "Terminados", valor: conteo((p) => p.estatus === "Finalizado") },
    { titulo: "En riesgo", valor: conteo((p) => estaEnRiesgo(p)), alerta: true },
  ];
  const presupuesto = proyectos.reduce((s, p) => s + p.presupuestoMxn, 0);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Dashboard</h1>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
        <div className="tarjeta">
          <p className="text-sm text-slate-500">Presupuesto total</p>
          <p className="text-2xl font-semibold">{mxn.format(presupuesto)}</p>
        </div>
        {tarjetas.map((t) => (
          <div key={t.titulo} className="tarjeta">
            <p className="text-sm text-slate-500">{t.titulo}</p>
            <p className={`text-2xl font-semibold ${t.alerta && t.valor > 0 ? "text-red-600" : ""}`}>{t.valor}</p>
          </div>
        ))}
      </div>
      <p className="text-sm text-slate-500">
        Versión inicial. Las gráficas, filtros por planta y categoría y el detalle llegan en los siguientes pasos.
      </p>
    </div>
  );
}
