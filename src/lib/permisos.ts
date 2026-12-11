import { createAccessControl } from "better-auth/plugins/access";
import {
  adminAc,
  defaultStatements,
  userAc,
} from "better-auth/plugins/admin/access";

/** Roles de la app. Solo "admin" puede administrar usuarios. */
export const ac = createAccessControl(defaultStatements);

export const roles = {
  admin: ac.newRole({ ...adminAc.statements }),
  lider: ac.newRole({ ...userAc.statements }),
  consulta: ac.newRole({ ...userAc.statements }),
};

export type Rol = keyof typeof roles;

export const ETIQUETA_ROL: Record<Rol, string> = {
  admin: "Admin",
  lider: "Líder de proyecto",
  consulta: "Consulta",
};
