import "server-only";
import { desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import type { FilaProyecto } from "@/components/semaforo";
import { semaforo } from "./riesgo";

const ORDEN = { riesgo: 0, atencion: 1, "a-tiempo": 2, cerrado: 3 } as const;

/** Proyectos con su último avance y semáforo, ordenados por urgencia. */
export async function proyectosConSemaforo(hoy: string) {
  const [filas, avances] = await Promise.all([
    db
      .select({
        id: schema.proyectos.id,
        nombre: schema.proyectos.nombre,
        folio: schema.proyectos.folio,
        categoria: schema.proyectos.categoria,
        estatus: schema.proyectos.estatus,
        fechaCompromiso: schema.proyectos.fechaCompromiso,
        presupuestoMxn: schema.proyectos.presupuestoMxn,
        planta: schema.ubicaciones.nombre,
        codigo: schema.ubicaciones.codigo,
        ubicacionId: schema.proyectos.ubicacionId,
      })
      .from(schema.proyectos)
      .leftJoin(schema.ubicaciones, eq(schema.proyectos.ubicacionId, schema.ubicaciones.id)),
    db
      .select({
        proyectoId: schema.avances.proyectoId,
        porcentaje: schema.avances.porcentaje,
        ejercidoMxn: schema.avances.ejercidoMxn,
      })
      .from(schema.avances)
      .orderBy(desc(schema.avances.fecha), desc(schema.avances.id)),
  ]);
  const ultimo = new Map<number, (typeof avances)[number]>();
  for (const a of avances) if (!ultimo.has(a.proyectoId)) ultimo.set(a.proyectoId, a);

  return filas
    .map((p) => {
      const u = ultimo.get(p.id);
      return {
        ...p,
        avance: u?.porcentaje ?? null,
        ejercidoMxn: u?.ejercidoMxn ?? 0,
        semaforo: semaforo(p, hoy),
      } satisfies FilaProyecto & { presupuestoMxn: number; ejercidoMxn: number };
    })
    .sort((a, b) => ORDEN[a.semaforo] - ORDEN[b.semaforo] || a.fechaCompromiso.localeCompare(b.fechaCompromiso));
}
