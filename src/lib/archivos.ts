import "server-only";
import { del, put } from "@vercel/blob";
import { rutaAdjunto } from "./adjuntos-reglas";

export * from "./adjuntos-reglas";

/** ¿Hay un almacén de archivos (Vercel Blob) conectado al proyecto? */
export const archivosDisponibles = () => !!(process.env.BLOB_STORE_ID || process.env.BLOB_READ_WRITE_TOKEN);

export async function guardarArchivo(proyectoId: number, avanceId: number, archivo: File) {
  const r = await put(rutaAdjunto(proyectoId, avanceId, archivo.name), archivo, {
    access: "private",
    addRandomSuffix: true,
    contentType: archivo.type,
  });
  return r.pathname;
}

/** Borra archivos del almacén; si falla no detiene la operación (queda huérfano, no visible). */
export async function borrarArchivos(rutas: string[]) {
  if (rutas.length === 0 || !archivosDisponibles()) return;
  try {
    await del(rutas);
  } catch (e) {
    console.error("No se pudieron borrar archivos del almacén", e);
  }
}
