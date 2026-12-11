"use server";

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db, schema } from "@/db";
import { proyectoSchema, puedeEditar, siguienteFolio } from "@/lib/proyectos";
import { requerirUsuario } from "@/lib/sesion";

export type EstadoFormulario = { error: string; valores: Record<string, string> } | null;

function leer(formData: FormData) {
  const valores = Object.fromEntries(
    [...formData.entries()].filter(([k]) => !k.startsWith("$")).map(([k, v]) => [k, String(v)]),
  );
  return { valores, r: proyectoSchema.safeParse(valores) };
}

export async function crearProyecto(_prev: EstadoFormulario, formData: FormData): Promise<EstadoFormulario> {
  const usuario = await requerirUsuario(["admin", "lider"]);
  const { valores, r } = leer(formData);
  if (!r.success) return { error: r.error.issues[0].message, valores };

  let id = 0;
  // Reintenta si dos personas crean un proyecto al mismo tiempo (folio repetido).
  for (let intento = 0; intento < 3 && !id; intento++) {
    try {
      const [nuevo] = await db
        .insert(schema.proyectos)
        .values({ ...r.data, folio: await siguienteFolio(), creadoPor: usuario.id })
        .returning({ id: schema.proyectos.id });
      id = nuevo.id;
    } catch (e) {
      if (intento === 2) throw e;
    }
  }
  redirect(`/proyectos/${id}`);
}

export async function actualizarProyecto(
  id: number,
  _prev: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  const usuario = await requerirUsuario(["admin", "lider"]);
  const [actual] = await db.select().from(schema.proyectos).where(eq(schema.proyectos.id, id));
  if (!actual) redirect("/proyectos");
  if (!puedeEditar(usuario, actual)) return { error: "No tienes permiso para editar este proyecto.", valores: {} };

  const { valores, r } = leer(formData);
  if (!r.success) return { error: r.error.issues[0].message, valores };
  const fechaCierre =
    r.data.estatus === "Finalizado" ? (actual.fechaCierre ?? new Date().toISOString().slice(0, 10)) : null;
  await db.update(schema.proyectos).set({ ...r.data, fechaCierre }).where(eq(schema.proyectos.id, id));
  redirect(`/proyectos/${id}`);
}
