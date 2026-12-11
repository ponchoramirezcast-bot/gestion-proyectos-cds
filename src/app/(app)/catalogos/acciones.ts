"use server";

import { eq } from "drizzle-orm";
import { refresh } from "next/cache";
import { z } from "zod";
import { db, schema } from "@/db";
import { CATEGORIAS } from "@/lib/constantes";
import { requerirUsuario } from "@/lib/sesion";

export type Resultado = { ok: boolean; mensaje: string } | null;

const codigoSchema = z
  .string()
  .trim()
  .toUpperCase()
  .max(6, "El código debe tener máximo 6 letras.")
  .transform((v) => v || null);

export async function guardarCodigo(id: number, codigo: string): Promise<string | null> {
  await requerirUsuario(["admin"]);
  const r = codigoSchema.safeParse(codigo);
  if (!r.success) return r.error.issues[0].message;
  if (r.data) {
    const [dup] = await db
      .select({ id: schema.ubicaciones.id, nombre: schema.ubicaciones.nombre })
      .from(schema.ubicaciones)
      .where(eq(schema.ubicaciones.codigo, r.data));
    if (dup && dup.id !== id) return `El código ${r.data} ya lo usa ${dup.nombre}.`;
  }
  await db.update(schema.ubicaciones).set({ codigo: r.data }).where(eq(schema.ubicaciones.id, id));
  refresh();
  return null;
}

export async function cambiarActivo(id: number, activo: boolean) {
  await requerirUsuario(["admin"]);
  await db.update(schema.ubicaciones).set({ activo }).where(eq(schema.ubicaciones.id, id));
  refresh();
}

export async function agregarUbicacion(_prev: Resultado, formData: FormData): Promise<Resultado> {
  await requerirUsuario(["admin"]);
  const d = z
    .object({
      nombre: z.string().trim().min(2, "Escribe el nombre."),
      tipo: z.string().trim().min(2, "Escribe el tipo."),
      zona: z.string().trim(),
      codigo: codigoSchema,
    })
    .safeParse(Object.fromEntries(formData));
  if (!d.success) return { ok: false, mensaje: d.error.issues[0].message };
  try {
    await db.insert(schema.ubicaciones).values({ ...d.data, zona: d.data.zona || null });
  } catch {
    return { ok: false, mensaje: "Ya existe esa ubicación o ese código." };
  }
  refresh();
  return { ok: true, mensaje: `${d.data.nombre} agregada.` };
}

export async function agregarTipoInversion(_prev: Resultado, formData: FormData): Promise<Resultado> {
  await requerirUsuario(["admin"]);
  const d = z
    .object({ categoria: z.enum(CATEGORIAS), nombre: z.string().trim().min(2, "Escribe el nombre.") })
    .safeParse(Object.fromEntries(formData));
  if (!d.success) return { ok: false, mensaje: d.error.issues[0].message };
  try {
    await db.insert(schema.tiposInversion).values(d.data);
  } catch {
    return { ok: false, mensaje: "Ese tipo de inversión ya existe." };
  }
  refresh();
  return { ok: true, mensaje: `${d.data.nombre} agregado.` };
}
