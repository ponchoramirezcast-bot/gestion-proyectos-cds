import { get } from "@vercel/blob";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { auth } from "@/lib/auth";

/**
 * Entrega un archivo adjunto. Los archivos son privados en el almacén:
 * solo se pueden ver a través de esta ruta y con sesión iniciada.
 */
export async function GET(request: Request, ctx: RouteContext<"/api/archivos/[id]">) {
  const sesion = await auth.api.getSession({ headers: request.headers });
  if (!sesion || sesion.user.banned) return new Response("No autorizado", { status: 401 });

  const id = Number((await ctx.params).id);
  if (!Number.isInteger(id)) return new Response("No encontrado", { status: 404 });
  const [adjunto] = await db.select().from(schema.adjuntos).where(eq(schema.adjuntos.id, id));
  if (!adjunto) return new Response("No encontrado", { status: 404 });

  const archivo = await get(adjunto.url, { access: "private" });
  if (!archivo || archivo.statusCode !== 200) return new Response("No encontrado", { status: 404 });

  const descargar = new URL(request.url).searchParams.has("descargar");
  const nombre = encodeURIComponent(adjunto.nombre);
  return new Response(archivo.stream, {
    headers: {
      "Content-Type": archivo.blob.contentType,
      "Content-Length": String(archivo.blob.size),
      "Content-Disposition": `${descargar ? "attachment" : "inline"}; filename*=UTF-8''${nombre}`,
      "Cache-Control": "private, max-age=3600",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
