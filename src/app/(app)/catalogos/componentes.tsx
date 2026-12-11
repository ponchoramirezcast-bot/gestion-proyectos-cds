"use client";

import { useActionState, useState, useTransition } from "react";
import { CATEGORIAS } from "@/lib/constantes";
import { agregarTipoInversion, agregarUbicacion, cambiarActivo, guardarCodigo } from "./acciones";

type Ubicacion = { id: number; nombre: string; codigo: string | null; tipo: string; zona: string | null; activo: boolean };

function Aviso({ r }: { r: { ok: boolean; mensaje: string } | null }) {
  if (!r) return null;
  return <p className={`text-sm ${r.ok ? "text-green-700" : "text-red-600"}`}>{r.mensaje}</p>;
}

function FilaUbicacion({ u }: { u: Ubicacion }) {
  const [codigo, setCodigo] = useState(u.codigo ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pendiente, iniciar] = useTransition();
  const cambio = codigo.trim().toUpperCase() !== (u.codigo ?? "");
  return (
    <tr className={`border-t border-slate-100 ${u.activo ? "" : "text-slate-400"}`}>
      <td className="py-1.5">{u.nombre}</td>
      <td>{u.tipo}</td>
      <td>{u.zona}</td>
      <td>
        <div className="flex items-center gap-2">
          <input
            value={codigo}
            onChange={(e) => setCodigo(e.target.value)}
            placeholder="—"
            maxLength={6}
            className="campo w-24 py-1 uppercase"
            aria-label={`Código de ${u.nombre}`}
          />
          {cambio && (
            <button
              className="boton-secundario"
              disabled={pendiente}
              onClick={() => iniciar(async () => setError(await guardarCodigo(u.id, codigo)))}
            >
              Guardar
            </button>
          )}
        </div>
        {error && <p className="text-xs text-red-600">{error}</p>}
      </td>
      <td>
        <button className="boton-secundario" disabled={pendiente} onClick={() => iniciar(() => cambiarActivo(u.id, !u.activo))}>
          {u.activo ? "Desactivar" : "Activar"}
        </button>
      </td>
    </tr>
  );
}

export function TablaUbicaciones({ ubicaciones, tipos }: { ubicaciones: Ubicacion[]; tipos: string[] }) {
  const [buscar, setBuscar] = useState("");
  const [tipo, setTipo] = useState("Planta");
  const [r, accion, pendiente] = useActionState(agregarUbicacion, null);
  const q = buscar.trim().toLowerCase();
  const filas = ubicaciones.filter(
    (u) => (!tipo || u.tipo === tipo) && (!q || `${u.nombre} ${u.codigo ?? ""} ${u.zona ?? ""}`.toLowerCase().includes(q)),
  );
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold">Plantas, CEDIS y ubicaciones</h2>
      <p className="text-sm text-slate-500">
        El <strong>código</strong> (ej. AGS, GDL) es el que aparece en los filtros del dashboard. Puedes asignarlo o cambiarlo cuando quieras.
      </p>
      <form action={accion} className="tarjeta grid gap-3 md:grid-cols-5 md:items-end">
        <div><label className="etiqueta">Nombre</label><input name="nombre" required className="campo" /></div>
        <div>
          <label className="etiqueta">Tipo</label>
          <input name="tipo" required list="tipos-ubicacion" defaultValue="Planta" className="campo" />
          <datalist id="tipos-ubicacion">{tipos.map((t) => <option key={t} value={t} />)}</datalist>
        </div>
        <div><label className="etiqueta">Zona</label><input name="zona" className="campo" /></div>
        <div><label className="etiqueta">Código</label><input name="codigo" maxLength={6} className="campo uppercase" /></div>
        <button className="boton" disabled={pendiente}>Agregar ubicación</button>
        <div className="md:col-span-5"><Aviso r={r} /></div>
      </form>
      <div className="flex flex-wrap gap-3">
        <input value={buscar} onChange={(e) => setBuscar(e.target.value)} placeholder="Buscar…" className="campo max-w-xs" />
        <select value={tipo} onChange={(e) => setTipo(e.target.value)} className="campo max-w-48">
          <option value="">Todos los tipos</option>
          {tipos.map((t) => <option key={t}>{t}</option>)}
        </select>
        <span className="self-center text-sm text-slate-500">{filas.length} de {ubicaciones.length}</span>
      </div>
      <div className="tarjeta overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-left text-slate-500">
            <tr><th>Nombre</th><th>Tipo</th><th>Zona</th><th>Código</th><th></th></tr>
          </thead>
          <tbody>{filas.map((u) => <FilaUbicacion key={`${u.id}-${u.codigo}`} u={u} />)}</tbody>
        </table>
      </div>
    </section>
  );
}

export function TiposInversion({ tipos }: { tipos: { id: number; categoria: string; nombre: string }[] }) {
  const [r, accion, pendiente] = useActionState(agregarTipoInversion, null);
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold">Tipos de inversión</h2>
      <form action={accion} className="tarjeta flex flex-wrap items-end gap-3">
        <div>
          <label className="etiqueta">Categoría</label>
          <select name="categoria" className="campo">{CATEGORIAS.map((c) => <option key={c}>{c}</option>)}</select>
        </div>
        <div className="grow"><label className="etiqueta">Nombre</label><input name="nombre" required className="campo" /></div>
        <button className="boton" disabled={pendiente}>Agregar</button>
        <div className="w-full"><Aviso r={r} /></div>
      </form>
      <div className="tarjeta grid gap-1 text-sm md:grid-cols-3">
        {tipos.map((t) => (
          <div key={t.id}><span className="font-medium">{t.categoria}</span> · {t.nombre}</div>
        ))}
      </div>
    </section>
  );
}
