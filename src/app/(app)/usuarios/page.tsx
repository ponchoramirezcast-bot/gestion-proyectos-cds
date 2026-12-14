import { asc } from "drizzle-orm";
import { db, schema } from "@/db";
import type { Rol } from "@/lib/permisos";
import { requerirUsuario } from "@/lib/sesion";
import { FilaUsuario, FormularioNuevoUsuario } from "./componentes";

export default async function UsuariosPage() {
  const yo = await requerirUsuario(["admin"]);
  const usuarios = await db.select().from(schema.user).orderBy(asc(schema.user.name));
  const pendientes = usuarios.filter((u) => u.recuperacionSolicitadaAt);
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Usuarios</h1>
      <p className="text-sm text-slate-500">
        Da de alta a cada persona con una contraseña temporal. Al entrar por primera vez se le pedirá cambiarla.
      </p>
      {pendientes.length > 0 && (
        <div className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
          <p className="font-medium">
            {pendientes.length === 1 ? "1 persona pidió" : `${pendientes.length} personas pidieron`} recuperar su contraseña:
            {" "}{pendientes.map((u) => u.name).join(", ")}.
          </p>
          <p>
            Usa &quot;Restablecer contraseña&quot; en su fila, ponle una temporal y compártesela por Teams o en persona.
          </p>
        </div>
      )}
      <FormularioNuevoUsuario />
      <div className="tarjeta overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-left text-slate-500">
            <tr><th>Nombre</th><th>Correo</th><th>Rol</th><th>Estado</th><th></th></tr>
          </thead>
          <tbody>
            {usuarios.map((u) => (
              <FilaUsuario key={u.id} id={u.id} name={u.name} email={u.email} role={u.role as Rol} banned={!!u.banned} esYo={u.id === yo.id} solicitoRecuperacion={!!u.recuperacionSolicitadaAt} />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
