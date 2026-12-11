import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { admin } from "better-auth/plugins";
import { db, schema } from "@/db";
import { ac, roles } from "./permisos";

export const auth = betterAuth({
  database: drizzleAdapter(db, { provider: "sqlite", schema }),
  emailAndPassword: {
    enabled: true,
    // Nadie se registra solo: el Admin da de alta a cada usuario.
    disableSignUp: true,
    minPasswordLength: 8,
  },
  user: {
    additionalFields: {
      debeCambiarPassword: {
        type: "boolean",
        defaultValue: false,
        input: false,
      },
    },
  },
  plugins: [
    admin({ ac, roles, defaultRole: "consulta", adminRoles: ["admin"] }),
    nextCookies(),
  ],
});
