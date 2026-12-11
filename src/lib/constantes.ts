/** Listas fijas compartidas entre la base de datos y las pantallas. */
export const CATEGORIAS = ["C1", "C2", "C3", "C4", "NA"] as const;

export const ESTATUS = [
  "Identificado",
  "Elaborando BC",
  "Liberación",
  "En ejecución",
  "Finalizado",
  "Cancelado",
] as const;

export const ESTATUS_REQUERIMIENTO = ["Pendiente", "En proceso", "Cubierto"] as const;

export const TIPOS_REQUERIMIENTO = ["Equipo", "Obra civil", "Permiso", "Personal", "TI", "Otro"] as const;
