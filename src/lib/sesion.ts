import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { auth } from "./auth";
import type { Rol } from "./permisos";

/** Sesión actual (una sola consulta por petición gracias a `cache`). */
export const obtenerSesion = cache(async () =>
  auth.api.getSession({ headers: await headers() }),
);

/** Exige sesión; si no hay, manda al login. Opcionalmente exige rol. */
export async function requerirUsuario(rolesPermitidos?: Rol[]) {
  const sesion = await obtenerSesion();
  if (!sesion) redirect("/login");
  if (sesion.user.debeCambiarPassword) redirect("/cambiar-contrasena");
  const rol = (sesion.user.role ?? "consulta") as Rol;
  if (rolesPermitidos && !rolesPermitidos.includes(rol)) redirect("/");
  return { ...sesion.user, rol };
}
