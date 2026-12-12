/** Reglas puras de archivos adjuntos (sin dependencias de servidor, se pueden probar). */

/** Límite por archivo. Vercel acepta hasta 4.5 MB por petición; dejamos margen. */
export const MAX_BYTES = 4 * 1024 * 1024;
/** Máximo de archivos por avance. */
export const MAX_POR_AVANCE = 10;

export const TIPOS_PERMITIDOS: Record<string, string> = {
  "image/jpeg": "Foto",
  "image/png": "Imagen",
  "image/webp": "Imagen",
  "image/heic": "Foto",
  "image/heif": "Foto",
  "application/pdf": "PDF",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "Excel",
  "application/vnd.ms-excel": "Excel",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "Word",
  "application/msword": "Word",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation": "PowerPoint",
  "application/vnd.ms-powerpoint": "PowerPoint",
};

/** Lo que va en el atributo `accept` del input de archivos. */
export const ACCEPT = "image/*,.pdf,.xlsx,.xls,.docx,.doc,.pptx,.ppt";

export function validarArchivo(a: { type: string; size: number }): string | null {
  if (a.size === 0) return "El archivo está vacío.";
  if (a.size > MAX_BYTES) return `El archivo pesa ${(a.size / 1024 / 1024).toFixed(1)} MB; el máximo es 4 MB.`;
  if (!(a.type in TIPOS_PERMITIDOS)) return "Tipo de archivo no permitido (usa fotos, PDF, Excel, Word o PowerPoint).";
  return null;
}

export const esImagen = (tipo: string | null | undefined) => !!tipo?.startsWith("image/");

/** Nombre apto para una ruta de almacenamiento: sin acentos, espacios ni símbolos raros. */
export function nombreSeguro(nombre: string): string {
  const limpio = nombre
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/-\./g, ".")
    .replace(/^[-.]+|-+$/g, "")
    .slice(-80);
  return limpio || "archivo";
}

/** Ruta del archivo dentro del almacén. */
export const rutaAdjunto = (proyectoId: number, avanceId: number, nombre: string) =>
  `proyectos/${proyectoId}/avances/${avanceId}/${nombreSeguro(nombre)}`;
