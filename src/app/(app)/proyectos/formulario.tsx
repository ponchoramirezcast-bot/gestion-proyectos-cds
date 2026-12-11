"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { CATEGORIAS, ESTATUS } from "@/lib/constantes";
import type { OpcionesFormulario } from "@/lib/proyectos";
import type { EstadoFormulario } from "./acciones";

type Props = {
  accion: (prev: EstadoFormulario, formData: FormData) => Promise<EstadoFormulario>;
  opciones: OpcionesFormulario;
  inicial: Record<string, string>;
  textoBoton: string;
  cancelarHref: string;
};

function Campo({ label, ayuda, children }: { label: string; ayuda?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="etiqueta">{label}</label>
      {children}
      {ayuda && <p className="mt-1 text-xs text-slate-500">{ayuda}</p>}
    </div>
  );
}

export function FormularioProyecto({ accion, opciones, inicial, textoBoton, cancelarHref }: Props) {
  const [estado, enviar, pendiente] = useActionState(accion, null);
  const v = estado?.valores && Object.keys(estado.valores).length ? estado.valores : inicial;
  const [categoria, setCategoria] = useState(v.categoria ?? "");
  const tipos = opciones.tipos.filter((t) => !categoria || t.categoria === categoria);
  const grupos = Map.groupBy(opciones.ubicaciones, (u) => u.tipo);

  return (
    <form action={enviar} className="space-y-6" key={JSON.stringify(v)}>
      <section className="tarjeta grid gap-4 md:grid-cols-2">
        <h2 className="font-semibold md:col-span-2">Datos generales</h2>
        <div className="md:col-span-2">
          <Campo label="Nombre del proyecto *">
            <input name="nombre" defaultValue={v.nombre} required className="campo" />
          </Campo>
        </div>
        <Campo label="Categoría *">
          <select name="categoria" required className="campo" value={categoria} onChange={(e) => setCategoria(e.target.value)}>
            <option value="">Elige…</option>
            {CATEGORIAS.map((c) => <option key={c}>{c}</option>)}
          </select>
        </Campo>
        <Campo label="Tipo de inversión *">
          <select name="tipoInversionId" required className="campo" defaultValue={v.tipoInversionId}>
            <option value="">Elige…</option>
            {tipos.map((t) => <option key={t.id} value={t.id}>{t.nombre}</option>)}
          </select>
        </Campo>
        <Campo label="Planta / CEDIS" ayuda="Déjalo en “Sin definir” si aún no se decide dónde se hará.">
          <select name="ubicacionId" className="campo" defaultValue={v.ubicacionId ?? ""}>
            <option value="">Sin definir</option>
            {[...grupos].map(([tipo, lista]) => (
              <optgroup key={tipo} label={tipo}>
                {lista.map((u) => (
                  <option key={u.id} value={u.id}>{u.codigo ? `${u.codigo} · ${u.nombre}` : u.nombre}</option>
                ))}
              </optgroup>
            ))}
          </select>
        </Campo>
        <Campo label="Estatus *">
          <select name="estatus" className="campo" defaultValue={v.estatus ?? "Identificado"}>
            {ESTATUS.map((e) => <option key={e}>{e}</option>)}
          </select>
        </Campo>
        <Campo label="Líder del proyecto *">
          <select name="liderId" required className="campo" defaultValue={v.liderId}>
            <option value="">Elige…</option>
            {opciones.lideres.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select>
        </Campo>
        <Campo label="Sponsor">
          <input name="sponsor" defaultValue={v.sponsor} className="campo" placeholder="Quién patrocina o aprueba" />
        </Campo>
      </section>

      <section className="tarjeta grid gap-4">
        <h2 className="font-semibold">Contexto</h2>
        <Campo label="Contexto / problema que resuelve *">
          <textarea name="contexto" defaultValue={v.contexto} required rows={4} className="campo" />
        </Campo>
        <Campo label="Objetivo">
          <textarea name="objetivo" defaultValue={v.objetivo} rows={2} className="campo" />
        </Campo>
        <Campo label="Beneficio esperado">
          <textarea name="beneficio" defaultValue={v.beneficio} rows={2} className="campo" />
        </Campo>
      </section>

      <section className="tarjeta grid gap-4 md:grid-cols-4">
        <h2 className="font-semibold md:col-span-4">Fechas y dinero</h2>
        <Campo label="Inicio *">
          <input type="date" name="fechaInicio" defaultValue={v.fechaInicio} required className="campo" />
        </Campo>
        <Campo label="Fecha compromiso *">
          <input type="date" name="fechaCompromiso" defaultValue={v.fechaCompromiso} required className="campo" />
        </Campo>
        <Campo label="Presupuesto (MXN) *">
          <input name="presupuestoMxn" inputMode="decimal" defaultValue={v.presupuestoMxn} required className="campo" placeholder="0" />
        </Campo>
        <Campo label="Ahorro anual esperado (MXN)">
          <input name="ahorroAnualMxn" inputMode="decimal" defaultValue={v.ahorroAnualMxn} className="campo" />
        </Campo>
      </section>

      {estado?.error && <p className="text-sm text-red-600">{estado.error}</p>}
      <div className="flex gap-3">
        <button className="boton" disabled={pendiente}>{pendiente ? "Guardando…" : textoBoton}</button>
        <Link href={cancelarHref} className="boton-secundario">Cancelar</Link>
      </div>
    </form>
  );
}
