/** Íconos de línea (sin dependencias). Decorativos: aria-hidden. */
type P = { className?: string; size?: number };
const base = (size = 20) => ({
  width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor",
  strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true,
});

export const IconoDashboard = ({ className, size }: P) => (
  <svg {...base(size)} className={className}><rect x="3" y="3" width="7" height="9" rx="1.5" /><rect x="14" y="3" width="7" height="5" rx="1.5" /><rect x="14" y="12" width="7" height="9" rx="1.5" /><rect x="3" y="16" width="7" height="5" rx="1.5" /></svg>
);
export const IconoProyectos = ({ className, size }: P) => (
  <svg {...base(size)} className={className}><path d="M3 7h18M3 12h18M3 17h12" /></svg>
);
export const IconoCatalogos = ({ className, size }: P) => (
  <svg {...base(size)} className={className}><rect x="4" y="5" width="16" height="14" rx="2" /><path d="M4 10h16M10 10v9" /></svg>
);
export const IconoUsuarios = ({ className, size }: P) => (
  <svg {...base(size)} className={className}><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5" /><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14.8c1.8.8 3 2.6 3.5 5.2" /></svg>
);
export const IconoSalir = ({ className, size }: P) => (
  <svg {...base(size)} className={className}><path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l5-5-5-5M15 12H3" /></svg>
);
export const IconoMas = ({ className, size }: P) => (
  <svg {...base(size)} className={className} strokeWidth={2.4}><path d="M12 5v14M5 12h14" /></svg>
);
export const IconoFlecha = ({ className, size }: P) => (
  <svg {...base(size)} className={className} strokeWidth={2.4}><path d="M9 6l6 6-6 6" /></svg>
);
export const IconoAtras = ({ className, size }: P) => (
  <svg {...base(size)} className={className} strokeWidth={2.4}><path d="M15 6l-6 6 6 6" /></svg>
);
