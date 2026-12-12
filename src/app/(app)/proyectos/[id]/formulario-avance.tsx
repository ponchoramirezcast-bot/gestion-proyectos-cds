"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, type ReactNode } from "react";
import { ACCEPT, MAX_BYTES, validarArchivo } from "@/lib/adjuntos-reglas";
import type { Resultado } from "./seguimiento-acciones";

type Estado = { ok: boolean; mensaje: string } | null;

/**
 * Reduce fotos grandes en el navegador (máx. 2000 px, JPEG 85%) para que
 * suban rápido y quepan en el límite. Si no se puede (ej. HEIC), deja el original.
 */
async function comprimir(archivo: File): Promise<File> {
  if (!["image/jpeg", "image/png", "image/webp"].includes(archivo.type) || archivo.size < 1_500_000) return archivo;
  try {
    const img = await createImageBitmap(archivo);
    const escala = Math.min(1, 2000 / Math.max(img.width, img.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.width * escala);
    canvas.height = Math.round(img.height * escala);
    canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, "image/jpeg", 0.85));
    if (!blob || blob.size >= archivo.size) return archivo;
    return new File([blob], archivo.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" });
  } catch {
    return archivo;
  }
}

export function FormularioAvance({
  registrar,
  subir,
  permiteArchivos,
  children,
}: {
  registrar: (p: Resultado, f: FormData) => Promise<Resultado>;
  subir: (avanceId: number, f: FormData) => Promise<Resultado>;
  permiteArchivos: boolean;
  children: ReactNode;
}) {
  const ref = useRef<HTMLFormElement>(null);
  const router = useRouter();
  const [estado, setEstado] = useState<Estado>(null);
  const [progreso, setProgreso] = useState<string | null>(null);

  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const archivos = form.getAll("archivos").filter((a): a is File => a instanceof File && a.size > 0);
    form.delete("archivos");
    setEstado(null);

    // Revisamos antes de guardar para no dejar un avance a medias.
    const listos: File[] = [];
    for (const a of archivos) {
      const f = await comprimir(a);
      const error = validarArchivo(f);
      if (error) return setEstado({ ok: false, mensaje: `${a.name}: ${error}` });
      listos.push(f);
    }

    setProgreso("Guardando avance…");
    const r = await registrar(null, form);
    if (!r?.ok || !r.avanceId) {
      setProgreso(null);
      return setEstado(r ?? { ok: false, mensaje: "No se pudo guardar." });
    }

    const fallas: string[] = [];
    for (const [i, f] of listos.entries()) {
      setProgreso(`Subiendo archivo ${i + 1} de ${listos.length}…`);
      const datos = new FormData();
      datos.set("archivo", f);
      try {
        const s = await subir(r.avanceId, datos);
        if (!s?.ok) fallas.push(s?.mensaje ?? f.name);
      } catch {
        fallas.push(`${f.name}: error de red.`);
      }
    }
    setProgreso(null);
    ref.current?.reset();
    setEstado(
      fallas.length
        ? { ok: false, mensaje: `Avance guardado, pero falló: ${fallas.join(" ")}` }
        : { ok: true, mensaje: listos.length ? `Avance registrado con ${listos.length} archivo(s).` : "Avance registrado." },
    );
    router.refresh();
  }

  return (
    <form ref={ref} onSubmit={enviar} className="tarjeta grid gap-3 md:grid-cols-4">
      {children}
      {permiteArchivos && (
        <div className="md:col-span-4">
          <label className="etiqueta">Fotos o documentos (opcional)</label>
          <input type="file" name="archivos" multiple accept={ACCEPT} className="campo file:mr-3 file:rounded file:border-0 file:bg-slate-100 file:px-3 file:py-1" />
          <p className="mt-1 text-xs text-slate-500">
            Hasta 10 archivos de {MAX_BYTES / 1024 / 1024} MB c/u. Las fotos grandes se reducen solas.
          </p>
        </div>
      )}
      <div className="flex items-center gap-3 md:col-span-4">
        <button className="boton" disabled={!!progreso}>{progreso ?? "Registrar avance"}</button>
        {estado?.mensaje && <p className={`text-sm ${estado.ok ? "text-green-700" : "text-red-600"}`}>{estado.mensaje}</p>}
      </div>
    </form>
  );
}
