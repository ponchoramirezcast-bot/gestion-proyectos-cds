import { asc } from "drizzle-orm";
import { db, schema } from "@/db";
import { requerirUsuario } from "@/lib/sesion";
import { TablaUbicaciones, TiposInversion } from "./componentes";

export default async function CatalogosPage() {
  await requerirUsuario(["admin"]);
  const [ubicaciones, tipos] = await Promise.all([
    db.select().from(schema.ubicaciones).orderBy(asc(schema.ubicaciones.nombre)),
    db.select().from(schema.tiposInversion).orderBy(asc(schema.tiposInversion.categoria), asc(schema.tiposInversion.nombre)),
  ]);
  const tiposUbicacion = [...new Set(ubicaciones.map((u) => u.tipo))].sort();
  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-semibold">Catálogos</h1>
      <TablaUbicaciones ubicaciones={ubicaciones} tipos={tiposUbicacion} />
      <TiposInversion tipos={tipos} />
    </div>
  );
}
