"use server";

import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { db, schema } from "@/db";
import { auth } from "@/lib/auth";

export async function cambiarContrasena(
  _prev: string | null,
  formData: FormData,
): Promise<string | null> {
  const actual = String(formData.get("actual") ?? "");
  const nueva = String(formData.get("nueva") ?? "");
  const confirmar = String(formData.get("confirmar") ?? "");
  if (nueva.length < 8) return "La nueva contraseña debe tener al menos 8 caracteres.";
  if (nueva !== confirmar) return "Las contraseñas no coinciden.";
  if (nueva === actual) return "La nueva contraseña debe ser distinta a la actual.";

  const h = await headers();
  const sesion = await auth.api.getSession({ headers: h });
  if (!sesion) redirect("/login");

  try {
    await auth.api.changePassword({
      body: { currentPassword: actual, newPassword: nueva, revokeOtherSessions: true },
      headers: h,
    });
  } catch {
    return "La contraseña actual no es correcta.";
  }
  await db
    .update(schema.user)
    .set({ debeCambiarPassword: false, recuperacionSolicitadaAt: null })
    .where(eq(schema.user.id, sesion.user.id));
  redirect("/");
}
