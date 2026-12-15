"use server";

import { and, count, eq } from "drizzle-orm";
import { refresh } from "next/cache";
import { z } from "zod";
import { db, schema } from "@/db";
import { archivosDisponibles, borrarArchivos, guardarArchivo, MAX_POR_AVANCE, validarArchivo } from "@/lib/archivos";
import { ESTATUS_REQUERIMIENTO, TIPOS_REQUERIMIENTO } from "@/lib/constantes";
import { puedeEditar } from "@/lib/proyectos";
import { hoyMx } from "@/lib/riesgo";
import { requerirUsuario } from "@/lib/sesion";

export type Resultado = { ok: boolean; mensaje: string; avanceId?: number } | null;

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
  const [nuevo] = await db
    .insert(schema.avances)
    .values({ ...r.data, proyectoId, autorId: usuario.id })
    .returning({ id: schema.avances.id });
  refresh();
  return { ok: true, mensaje: "Avance registrado.", avanceId: nuevo.id };
}

/** Corrige un avance ya registrado (ej. % o texto equivocado). Deja marca de quién y cuándo. */
export async function editarAvance(
  proyectoId: number,
  avanceId: number,
  _p: Resultado,
  formData: FormData,
): Promise<Resultado> {
  const usuario = await editor(proyectoId);
  const r = avanceSchema.safeParse(datos(formData));
  if (!r.success) return { ok: false, mensaje: r.error.issues[0].message };
  if (r.data.fecha > hoyMx()) return { ok: false, mensaje: "La fecha del avance no puede ser futura." };
  const [editado] = await db
    .update(schema.avances)
    .set({ ...r.data, editadoAt: new Date(), editadoPor: usuario.id })
    .where(and(eq(schema.avances.id, avanceId), eq(schema.avances.proyectoId, proyectoId)))
    .returning({ id: schema.avances.id });
  if (!editado) return { ok: false, mensaje: "El avance no existe." };
  refresh();
  return { ok: true, mensaje: "Avance corregido.", avanceId: editado.id };
}

export async function borrarAvance(proyectoId: number, avanceId: number) {
  await requerirUsuario(["admin"]);
  const archivos = await db
    .select({ url: schema.adjuntos.url })
    .from(schema.adjuntos)
    .innerJoin(schema.avances, eq(schema.adjuntos.avanceId, schema.avances.id))
    .where(and(eq(schema.avances.id, avanceId), eq(schema.avances.proyectoId, proyectoId)));
  const borrado = await db
    .delete(schema.avances)
    .where(and(eq(schema.avances.id, avanceId), eq(schema.avances.proyectoId, proyectoId)))
    .returning({ id: schema.avances.id });
  // Por si la base no aplica ON DELETE CASCADE, borramos también las filas de archivos.
  if (borrado.length) await db.delete(schema.adjuntos).where(eq(schema.adjuntos.avanceId, avanceId));
  await borrarArchivos(archivos.map((a) => a.url));
  refresh();
}

/* ───────────── Archivos de avances ───────────── */

/** Sube UN archivo a un avance. El navegador la llama una vez por archivo (límite de 4.5 MB por petición). */
export async function subirAdjunto(proyectoId: number, avanceId: number, formData: FormData): Promise<Resultado> {
  await editor(proyectoId);
  if (!archivosDisponibles()) return { ok: false, mensaje: "El almacén de archivos no está configurado." };
  const archivo = formData.get("archivo");
  if (!(archivo instanceof File)) return { ok: false, mensaje: "No llegó ningún archivo." };
  const error = validarArchivo(archivo);
  if (error) return { ok: false, mensaje: `${archivo.name}: ${error}` };

  const [avance] = await db
    .select({ id: schema.avances.id })
    .from(schema.avances)
    .where(and(eq(schema.avances.id, avanceId), eq(schema.avances.proyectoId, proyectoId)));
  if (!avance) return { ok: false, mensaje: "El avance no existe." };
  const [{ n }] = await db.select({ n: count() }).from(schema.adjuntos).where(eq(schema.adjuntos.avanceId, avanceId));
  if (n >= MAX_POR_AVANCE) return { ok: false, mensaje: `Máximo ${MAX_POR_AVANCE} archivos por avance.` };

  const ruta = await guardarArchivo(proyectoId, avanceId, archivo);
  await db.insert(schema.adjuntos).values({
    avanceId,
    url: ruta,
    nombre: archivo.name.slice(0, 200),
    tipoMime: archivo.type,
    tamanoBytes: archivo.size,
  });
  return { ok: true, mensaje: `${archivo.name} subido.` };
}

export async function borrarAdjunto(proyectoId: number, adjuntoId: number) {
  await editor(proyectoId);
  const [a] = await db
    .select({ id: schema.adjuntos.id, url: schema.adjuntos.url })
    .from(schema.adjuntos)
    .innerJoin(schema.avances, eq(schema.adjuntos.avanceId, schema.avances.id))
    .where(and(eq(schema.adjuntos.id, adjuntoId), eq(schema.avances.proyectoId, proyectoId)));
  if (!a) return;
  await db.delete(schema.adjuntos).where(eq(schema.adjuntos.id, a.id));
  await borrarArchivos([a.url]);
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
