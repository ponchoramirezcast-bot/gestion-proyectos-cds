"use client";

import { useActionState, useState, useTransition } from "react";
import { ETIQUETA_ROL, type Rol } from "@/lib/permisos";
import { activarUsuario, cambiarRol, crearUsuario, descartarSolicitud, restablecerContrasena } from "./acciones";

const ROLES = Object.entries(ETIQUETA_ROL) as [Rol, string][];

function Aviso({ r }: { r: { ok: boolean; mensaje: string } | null }) {
  if (!r) return null;
  return <p className={`text-sm ${r.ok ? "text-green-700" : "text-red-600"}`}>{r.mensaje}</p>;
}

export function FormularioNuevoUsuario() {
  const [r, accion, pendiente] = useActionState(crearUsuario, null);
  return (
    <form action={accion} className="tarjeta grid gap-3 md:grid-cols-5 md:items-end">
      <div><label className="etiqueta">Nombre</label><input name="name" required className="campo" /></div>
      <div><label className="etiqueta">Correo</label><input name="email" type="email" required className="campo" /></div>
      <div>
        <label className="etiqueta">Rol</label>
        <select name="role" className="campo" defaultValue="lider">
          {ROLES.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
        </select>
      </div>
      <div><label className="etiqueta">Contraseña temporal</label><input name="password" required minLength={8} className="campo" /></div>
      <button className="boton" disabled={pendiente}>{pendiente ? "Creando…" : "Crear usuario"}</button>
      <div className="md:col-span-5"><Aviso r={r} /></div>
    </form>
  );
}

export function FilaUsuario(props: { id: string; name: string; email: string; role: Rol; banned: boolean; esYo: boolean; solicitoRecuperacion: boolean }) {
  const [pendiente, iniciar] = useTransition();
  const [abierto, setAbierto] = useState(props.solicitoRecuperacion);
  const [r, accion, guardando] = useActionState(restablecerContrasena, null);
  return (
    <tr className={`border-t border-slate-100 align-top ${props.banned ? "text-slate-400" : ""}`}>
      <td className="py-2">{props.name}{props.esYo && " (tú)"}</td>
      <td>{props.email}</td>
      <td>
        <select
          className="campo py-1"
          value={props.role}
          disabled={props.esYo || pendiente}
          onChange={(e) => iniciar(() => cambiarRol(props.id, e.target.value))}
        >
          {ROLES.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
        </select>
      </td>
      <td>
        {props.banned ? "Inactivo" : "Activo"}
        {props.solicitoRecuperacion && (
          <span className="mt-1 block w-fit rounded bg-amber-100 px-2 py-0.5 text-xs text-amber-900">Pidió recuperar contraseña</span>
        )}
      </td>
      <td className="space-y-2">
        {!props.esYo && (
          <div className="flex gap-2">
            <button className="boton-secundario" onClick={() => setAbierto(!abierto)}>Restablecer contraseña</button>
            <button
              className="boton-secundario"
              disabled={pendiente}
              onClick={() => iniciar(() => activarUsuario(props.id, props.banned))}
            >
              {props.banned ? "Activar" : "Desactivar"}
            </button>
          </div>
        )}
        {abierto && (
          <form action={accion} className="flex gap-2">
            <input type="hidden" name="userId" value={props.id} />
            <input name="password" placeholder="Nueva temporal" minLength={8} required className="campo py-1" />
            <button className="boton-secundario" disabled={guardando}>Guardar</button>
          </form>
        )}
        {props.solicitoRecuperacion && (
          <button
            className="text-xs text-slate-500 hover:underline"
            disabled={pendiente}
            onClick={() => iniciar(() => descartarSolicitud(props.id))}
          >
            Descartar solicitud
          </button>
        )}
        <Aviso r={r} />
      </td>
    </tr>
  );
}
