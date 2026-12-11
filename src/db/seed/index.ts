/**
 * Carga inicial: catálogos (Hoja2 de BD Dash.xlsx) y el primer Admin.
 * Uso: ADMIN_EMAIL=... ADMIN_PASSWORD=... ADMIN_NAME=... npm run db:seed
 * Se puede correr varias veces: no duplica nada.
 * Si el Admin olvida su contraseña: ADMIN_RESET_PASSWORD=1 la regresa a ADMIN_PASSWORD.
 */
import { and, eq } from "drizzle-orm";
import { db, schema } from "../index";
import { auth } from "../../lib/auth";
import catalogos from "./catalogos.json";

// Códigos cortos que usa el boceto del dashboard (los demás los asigna el Admin).
const CODIGOS: Record<string, string> = {
  "Pta. Ags.": "AGS",
  "Pta. Gdl.": "GDL",
  "Pta. Obr.": "OBR",
  "Pta. Tecate": "TKT",
  "Pta. Tiz.": "TIZ",
  "Pta. Ver.": "VER",
};

async function main() {
  await db
    .insert(schema.tiposInversion)
    .values(catalogos.tiposInversion as (typeof schema.tiposInversion.$inferInsert)[])
    .onConflictDoNothing();

  await db
    .insert(schema.ubicaciones)
    .values(
      catalogos.ubicaciones.map((u) => ({
        ...u,
        codigo: u.tipo === "Planta" ? (CODIGOS[u.nombre] ?? null) : null,
      })),
    )
    .onConflictDoNothing();

  const email = process.env.ADMIN_EMAIL?.toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (email && password) {
    const existe = await db.select().from(schema.user).where(eq(schema.user.email, email));
    if (existe.length === 0) {
      await auth.api.createUser({
        body: {
          email,
          password,
          name: process.env.ADMIN_NAME ?? "Administrador",
          role: "admin",
          data: { debeCambiarPassword: true },
        },
      });
      console.log(`Admin creado: ${email}`);
    } else if (process.env.ADMIN_RESET_PASSWORD === "1") {
      // Recuperación: vuelve a poner ADMIN_PASSWORD como contraseña temporal.
      const ctx = await auth.$context;
      const hash = await ctx.password.hash(password);
      await db
        .update(schema.account)
        .set({ password: hash })
        .where(and(eq(schema.account.userId, existe[0].id), eq(schema.account.providerId, "credential")));
      await db.update(schema.user).set({ debeCambiarPassword: true }).where(eq(schema.user.id, existe[0].id));
      await db.delete(schema.session).where(eq(schema.session.userId, existe[0].id));
      console.log(`Contraseña del admin ${email} restablecida a ADMIN_PASSWORD.`);
    } else {
      console.log(`El admin ${email} ya existía.`);
    }
  } else {
    console.log("Sin ADMIN_EMAIL/ADMIN_PASSWORD: no se creó Admin.");
  }

  const [t, u] = await Promise.all([
    db.$count(schema.tiposInversion),
    db.$count(schema.ubicaciones),
  ]);
  console.log(`Catálogos: ${t} tipos de inversión, ${u} ubicaciones.`);
}

main().then(
  () => process.exit(0),
  (e) => {
    console.error(e);
    process.exit(1);
  },
);
