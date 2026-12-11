import "server-only";
import { and, asc, eq, inArray, like, sql } from "drizzle-orm";
import { db, schema } from "@/db";

export * from "./proyectos-reglas";

/** Siguiente folio del año: PRY-2026-001, PRY-2026-002... */
export async function siguienteFolio(anio = new Date().getFullYear()): Promise<string> {
  const prefijo = `PRY-${anio}-`;
  const [fila] = await db
    .select({ max: sql<string | null>`max(${schema.proyectos.folio})` })
    .from(schema.proyectos)
    .where(like(schema.proyectos.folio, `${prefijo}%`));
  const n = fila?.max ? Number(fila.max.slice(prefijo.length)) + 1 : 1;
  return `${prefijo}${String(n).padStart(3, "0")}`;
}

/** Listas para los selectores del formulario. */
export async function opcionesFormulario() {
  const [tipos, ubicaciones, lideres] = await Promise.all([
    db.select().from(schema.tiposInversion).orderBy(asc(schema.tiposInversion.categoria), asc(schema.tiposInversion.nombre)),
    db
      .select({ id: schema.ubicaciones.id, nombre: schema.ubicaciones.nombre, tipo: schema.ubicaciones.tipo, codigo: schema.ubicaciones.codigo })
      .from(schema.ubicaciones)
      .where(eq(schema.ubicaciones.activo, true))
      .orderBy(asc(schema.ubicaciones.tipo), asc(schema.ubicaciones.nombre)),
    db
      .select({ id: schema.user.id, name: schema.user.name })
      .from(schema.user)
      .where(and(inArray(schema.user.role, ["admin", "lider"]), eq(schema.user.banned, false)))
      .orderBy(asc(schema.user.name)),
  ]);
  return { tipos, ubicaciones, lideres };
}
export type OpcionesFormulario = Awaited<ReturnType<typeof opcionesFormulario>>;
