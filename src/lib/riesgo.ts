/** Fecha de hoy en horario de Ciudad de México, como 'AAAA-MM-DD'. */
export function hoyMx(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Mexico_City" }).format(new Date());
}

const CERRADOS = new Set(["Finalizado", "Cancelado"]);

/**
 * Regla de "En riesgo" (fase 1): la fecha compromiso ya pasó
 * y el proyecto no está Finalizado ni Cancelado.
 */
export function estaEnRiesgo(
  p: { fechaCompromiso: string; estatus: string },
  hoy = hoyMx(),
): boolean {
  return !CERRADOS.has(p.estatus) && p.fechaCompromiso < hoy;
}
