"use server";

import { and, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";

/**
 * "Olvidé mi contraseña" sin servicio de correo:
 * marca al usuario con una solicitud pendiente y el Admin la ve en Usuarios.
 * Siempre responde lo mismo, exista o no el correo, para no revelar quién tiene cuenta.
 */
export async function solicitarRecuperacion(_prev: string | null, formData: FormData): Promise<string | null> {
  const email = z.email().trim().toLowerCase().safeParse(formData.get("email"));
  if (!email.success) return "Escribe un correo válido.";

  await db
    .update(schema.user)
    .set({ recuperacionSolicitadaAt: new Date() })
    .where(and(eq(schema.user.email, email.data), isNull(schema.user.recuperacionSolicitadaAt)));

  return "ok";
}
