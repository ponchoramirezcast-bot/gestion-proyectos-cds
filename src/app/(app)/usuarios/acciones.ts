"use server";

import { eq } from "drizzle-orm";
import { refresh } from "next/cache";
import { headers } from "next/headers";
import { z } from "zod";
import { db, schema } from "@/db";
import { auth } from "@/lib/auth";
import { roles, type Rol } from "@/lib/permisos";
import { requerirUsuario } from "@/lib/sesion";

const rolSchema = z.enum(Object.keys(roles) as [Rol, ...Rol[]]);

export type Resultado = { ok: boolean; mensaje: string } | null;

export async function crearUsuario(_prev: Resultado, formData: FormData): Promise<Resultado> {
  await requerirUsuario(["admin"]);
  const datos = z
    .object({
      name: z.string().trim().min(2, "Escribe el nombre."),
      email: z.email("Correo no válido.").trim().toLowerCase(),
      role: rolSchema,
      password: z.string().min(8, "La contraseña temporal debe tener al menos 8 caracteres."),
    })
    .safeParse(Object.fromEntries(formData));
  if (!datos.success) return { ok: false, mensaje: datos.error.issues[0].message };

  try {
    await auth.api.createUser({
      body: { ...datos.data, data: { debeCambiarPassword: true } },
      headers: await headers(),
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "";
    return { ok: false, mensaje: /exist/i.test(msg) ? "Ya existe un usuario con ese correo." : "No se pudo crear el usuario." };
  }
  refresh();
  return { ok: true, mensaje: `Usuario creado. Comparte la contraseña temporal con ${datos.data.name}; se le pedirá cambiarla al entrar.` };
}

export async function cambiarRol(userId: string, role: string) {
  const yo = await requerirUsuario(["admin"]);
  if (userId === yo.id) return;
  await auth.api.setRole({ body: { userId, role: rolSchema.parse(role) }, headers: await headers() });
  refresh();
}

export async function restablecerContrasena(_prev: Resultado, formData: FormData): Promise<Resultado> {
  await requerirUsuario(["admin"]);
  const userId = String(formData.get("userId"));
  const nueva = String(formData.get("password") ?? "");
  if (nueva.length < 8) return { ok: false, mensaje: "Mínimo 8 caracteres." };
  await auth.api.setUserPassword({ body: { userId, newPassword: nueva }, headers: await headers() });
  await db
    .update(schema.user)
    .set({ debeCambiarPassword: true, recuperacionSolicitadaAt: null })
    .where(eq(schema.user.id, userId));
  await auth.api.revokeUserSessions({ body: { userId }, headers: await headers() });
  refresh();
  return { ok: true, mensaje: "Contraseña temporal asignada. Compártela con la persona; al entrar se le pedirá cambiarla." };
}

/** Quita el aviso de "Olvidé mi contraseña" sin cambiar nada (por ejemplo, si ya la recordó). */
export async function descartarSolicitud(userId: string) {
  await requerirUsuario(["admin"]);
  await db.update(schema.user).set({ recuperacionSolicitadaAt: null }).where(eq(schema.user.id, userId));
  refresh();
}

export async function activarUsuario(userId: string, activo: boolean) {
  const yo = await requerirUsuario(["admin"]);
  if (userId === yo.id) return;
  const h = await headers();
  if (activo) await auth.api.unbanUser({ body: { userId }, headers: h });
  else await auth.api.banUser({ body: { userId, banReason: "Desactivado por el administrador" }, headers: h });
  refresh();
}
