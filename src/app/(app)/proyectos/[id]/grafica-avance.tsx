/** Gráfica sencilla del % de avance en el tiempo (SVG, sin librerías). */
export function GraficaAvance({ puntos }: { puntos: { fecha: string; porcentaje: number }[] }) {
  if (puntos.length < 2) return null;
  const W = 600, H = 160, M = 28;
  const t = puntos.map((p) => Date.parse(p.fecha));
  const t0 = Math.min(...t), t1 = Math.max(...t);
  const x = (v: number) => M + ((v - t0) / (t1 - t0 || 1)) * (W - 2 * M);
  const y = (v: number) => H - M - (v / 100) * (H - 2 * M);
  const linea = puntos.map((p, i) => `${i ? "L" : "M"}${x(t[i]).toFixed(1)},${y(p.porcentaje).toFixed(1)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Avance en el tiempo">
      {[0, 50, 100].map((v) => (
        <g key={v}>
          <line x1={M} x2={W - M} y1={y(v)} y2={y(v)} stroke="#e2e8f0" />
          <text x={4} y={y(v) + 4} fontSize="10" fill="#64748b">{v}%</text>
        </g>
      ))}
      <path d={linea} fill="none" stroke="#0369a1" strokeWidth="2.5" />
      {puntos.map((p, i) => (
        <circle key={i} cx={x(t[i])} cy={y(p.porcentaje)} r="3.5" fill="#0369a1">
          <title>{`${p.fecha}: ${p.porcentaje}%`}</title>
        </circle>
      ))}
    </svg>
  );
}
