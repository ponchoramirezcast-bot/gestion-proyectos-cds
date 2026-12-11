import { z } from "zod";
import { CATEGORIAS, ESTATUS } from "./constantes";
import type { Rol } from "./permisos";

/** Reglas de validación del formulario de proyecto. */
export const proyectoSchema = z
  .object({
    nombre: z.string().trim().min(3, "Escribe el nombre del proyecto."),
    categoria: z.enum(CATEGORIAS, "Elige la categoría."),
    tipoInversionId: z.coerce.number().int().positive("Elige el tipo de inversión."),
    ubicacionId: z
      .string()
      .transform((v) => (v ? Number(v) : null))
      .pipe(z.number().int().positive().nullable()),
    liderId: z.string().min(1, "Elige al líder del proyecto."),
    sponsor: z.string().trim().transform((v) => v || null),
    contexto: z.string().trim().min(10, "Describe el contexto (al menos una frase)."),
    objetivo: z.string().trim().transform((v) => v || null),
    beneficio: z.string().trim().transform((v) => v || null),
    ahorroAnualMxn: z
      .string()
      .transform((v) => v.replace(/[,$\s]/g, ""))
      .transform((v) => (v ? Number(v) : null))
      .pipe(z.number().nonnegative("El ahorro no puede ser negativo.").nullable()),
    fechaInicio: z.iso.date("Fecha de inicio no válida."),
    fechaCompromiso: z.iso.date("Fecha compromiso no válida."),
    presupuestoMxn: z
      .string()
      .transform((v) => Number(v.replace(/[,$\s]/g, "") || "0"))
      .pipe(z.number().nonnegative("El presupuesto no puede ser negativo.")),
    estatus: z.enum(ESTATUS),
  })
  .refine((d) => d.fechaCompromiso >= d.fechaInicio, {
    message: "La fecha compromiso debe ser igual o posterior a la de inicio.",
    path: ["fechaCompromiso"],
  });

export type DatosProyecto = z.infer<typeof proyectoSchema>;

/** Admin edita todo; un líder solo los proyectos donde es líder o que creó. */
export function puedeEditar(
  usuario: { id: string; rol: Rol },
  p: { liderId: string | null; creadoPor: string | null },
): boolean {
  if (usuario.rol === "admin") return true;
  if (usuario.rol !== "lider") return false;
  return p.liderId === usuario.id || p.creadoPor === usuario.id;
}

