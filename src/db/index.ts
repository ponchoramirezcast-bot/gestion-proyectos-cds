import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import * as schema from "./schema";

/**
 * Conexión a Turso. En tu computadora puede apuntar a un archivo local
 * (TURSO_DATABASE_URL=file:local.db) y en Vercel a la base real.
 */
const client = createClient({
  url: process.env.TURSO_DATABASE_URL ?? "file:local.db",
  authToken: process.env.TURSO_AUTH_TOKEN,
});

export const db = drizzle(client, { schema });
export { schema };
