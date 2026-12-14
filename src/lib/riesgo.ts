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

/** Días de anticipación para marcar un proyecto en "Atención" (amarillo). */
export const DIAS_ATENCION = 15;

export type Semaforo = "riesgo" | "atencion" | "a-tiempo" | "cerrado";

/** Días entre dos fechas 'AAAA-MM-DD' (b − a). */
export function diasEntre(a: string, b: string): number {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);
}

/**
 * Semáforo del proyecto:
 * rojo = fecha compromiso vencida; amarillo = vence en 15 días o menos;
 * verde = en tiempo; cerrado = Finalizado o Cancelado.
 */
export function semaforo(p: { fechaCompromiso: string; estatus: string }, hoy = hoyMx()): Semaforo {
  if (CERRADOS.has(p.estatus)) return "cerrado";
  const dias = diasEntre(hoy, p.fechaCompromiso);
  if (dias < 0) return "riesgo";
  if (dias <= DIAS_ATENCION) return "atencion";
  return "a-tiempo";
}
