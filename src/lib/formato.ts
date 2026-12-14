export const mxn = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN", maximumFractionDigits: 0 });

/** '2026-12-11' → '11 dic 2026' */
export function fecha(iso: string | null | undefined): string {
  if (!iso) return "—";
  const [a, m, d] = iso.split("-").map(Number);
  return new Intl.DateTimeFormat("es-MX", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(
    new Date(Date.UTC(a, m - 1, d)),
  );
}

/** 28380433 → '$28.4 M'; 600734 → '$601 mil'. Para tarjetas y gráficas. */
export function mxnCorto(n: number): string {
  const a = Math.abs(n);
  if (a >= 1_000_000) return `$${(n / 1_000_000).toLocaleString("es-MX", { maximumFractionDigits: 1 })} M`;
  if (a >= 1_000) return `$${Math.round(n / 1_000).toLocaleString("es-MX")} mil`;
  return mxn.format(n);
}

/** '2026-12-16' → { dia: '16', mes: 'DIC' } */
export function diaMes(iso: string) {
  const [a, m, d] = iso.split("-").map(Number);
  const mes = new Intl.DateTimeFormat("es-MX", { month: "short", timeZone: "UTC" }).format(new Date(Date.UTC(a, m - 1, d)));
  return { dia: String(d), mes: mes.replace(".", "").toUpperCase() };
}
