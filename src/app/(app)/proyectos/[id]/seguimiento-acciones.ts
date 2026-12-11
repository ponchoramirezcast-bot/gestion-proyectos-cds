"use server";

import { and, eq } from "drizzle-orm";
import { refresh } from "next/cache";
import { z } from "zod";
import { db, schema } from "@/db";
import { ESTATUS_REQUERIMIENTO, TIPOS_REQUERIMIENTO } from "@/lib/constantes";
import { puedeEditar } from "@/lib/proyectos";
import { hoyMx } from "@/lib/riesgo";
import { requerirUsuario } from "@/lib/sesion";

export type Resultado = { ok: boolean; mensaje: string } | null;

const texto = z.string().trim();
const opcional = texto.transform((v) => v || null);
const monto = z
  .string()
  .transform((v) => v.replace(/[,$\s]/g, ""))
  .transform((v) => (v ? Number(v) : null))
  .pipe(z.number().nonnegative("El monto no puede ser negativo.").nullable());

/** Verifica que quien llama pueda editar el proyecto. */
async function editor(proyectoId: number) {
  const usuario = await requerirUsuario();
  const [p] = await db
    .select({ liderId: schema.proyectos.liderId, creadoPor: schema.proyectos.creadoPor })
    .from(schema.proyectos)
    .where(eq(schema.proyectos.id, proyectoId));
  if (!p || !puedeEditar(usuario, p)) throw new Error("Sin permiso para editar este proyecto.");
  return usuario;
}

function datos(formData: FormData) {
  return Object.fromEntries([...formData.entries()].filter(([k]) => !k.startsWith("$")).map(([k, v]) => [k, String(v)]));
}

/* ───────────── Avances ───────────── */

const avanceSchema = z.object({
  fecha: z.iso.date("Fecha no válida."),
  porcentaje: z.coerce.number("Escribe el % de avance.").min(0, "Mínimo 0%.").max(100, "Máximo 100%."),
  ejercidoMxn: monto,
  comentario: texto.min(5, "Describe qué se hizo."),
  siguientePaso: opcional,
});

export async function registrarAvance(proyectoId: number, _p: Resultado, formData: FormData): Promise<Resultado> {
  const usuario = await editor(proyectoId);
  const r = avanceSchema.safeParse(datos(formData));
  if (!r.success) return { ok: false, mensaje: r.error.issues[0].message };
  if (r.data.fecha > hoyMx()) return { ok: false, mensaje: "La fecha del avance no puede ser futura." };
  await db.insert(schema.avances).values({ ...r.data, proyectoId, autorId: usuario.id });
  refresh();
  return { ok: true, mensaje: "Avance registrado." };
}

export async function borrarAvance(proyectoId: number, avanceId: number) {
  const usuario = await requerirUsuario(["admin"]);
  void usuario;
  await db.delete(schema.avances).where(and(eq(schema.avances.id, avanceId), eq(schema.avances.proyectoId, proyectoId)));
  refresh();
}

/* ───────────── Requerimientos ───────────── */

const requerimientoSchema = z.object({
  descripcion: texto.min(3, "Describe el requerimiento."),
  tipo: z.enum(TIPOS_REQUERIMIENTO),
  responsable: opcional,
  fechaRequerida: z.union([z.iso.date(), z.literal("")]).transform((v) => v || null),
});

export async function agregarRequerimiento(proyectoId: number, _p: Resultado, formData: FormData): Promise<Resultado> {
  await editor(proyectoId);
  const r = requerimientoSchema.safeParse(datos(formData));
  if (!r.success) return { ok: false, mensaje: r.error.issues[0].message };
  await db.insert(schema.requerimientos).values({ ...r.data, proyectoId });
  refresh();
  return { ok: true, mensaje: "Requerimiento agregado." };
}

export async function cambiarEstatusRequerimiento(proyectoId: number, id: number, estatus: string) {
  await editor(proyectoId);
  const e = z.enum(ESTATUS_REQUERIMIENTO).parse(estatus);
  await db
    .update(schema.requerimientos)
    .set({ estatus: e })
    .where(and(eq(schema.requerimientos.id, id), eq(schema.requerimientos.proyectoId, proyectoId)));
  refresh();
}

export async function borrarRequerimiento(proyectoId: number, id: number) {
  await editor(proyectoId);
  await db
    .delete(schema.requerimientos)
    .where(and(eq(schema.requerimientos.id, id), eq(schema.requerimientos.proyectoId, proyectoId)));
  refresh();
}

/* ───────────── Hitos ───────────── */

const hitoSchema = z.object({
  nombre: texto.min(3, "Escribe el nombre del hito."),
  fechaCompromiso: z.iso.date("Fecha compromiso no válida."),
});

export async function agregarHito(proyectoId: number, _p: Resultado, formData: FormData): Promise<Resultado> {
  await editor(proyectoId);
  const r = hitoSchema.safeParse(datos(formData));
  if (!r.success) return { ok: false, mensaje: r.error.issues[0].message };
  await db.insert(schema.hitos).values({ ...r.data, proyectoId });
  refresh();
  return { ok: true, mensaje: "Hito agregado." };
}

export async function marcarHito(proyectoId: number, id: number, cumplido: boolean) {
  await editor(proyectoId);
  await db
    .update(schema.hitos)
    .set({ fechaReal: cumplido ? hoyMx() : null })
    .where(and(eq(schema.hitos.id, id), eq(schema.hitos.proyectoId, proyectoId)));
  refresh();
}

export async function borrarHito(proyectoId: number, id: number) {
  await editor(proyectoId);
  await db.delete(schema.hitos).where(and(eq(schema.hitos.id, id), eq(schema.hitos.proyectoId, proyectoId)));
  refresh();
}

/* ───────────── Comentarios (cualquiera con sesión) ───────────── */

export async function comentar(proyectoId: number, _p: Resultado, formData: FormData): Promise<Resultado> {
  const usuario = await requerirUsuario();
  const r = texto.min(1, "Escribe un comentario.").max(2000).safeParse(formData.get("texto") ?? "");
  if (!r.success) return { ok: false, mensaje: r.error.issues[0].message };
  await db.insert(schema.comentarios).values({ proyectoId, autorId: usuario.id, texto: r.data });
  refresh();
  return { ok: true, mensaje: "" };
}
