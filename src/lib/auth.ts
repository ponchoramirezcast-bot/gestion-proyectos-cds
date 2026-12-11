import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { admin } from "better-auth/plugins";
import { db, schema } from "@/db";
import { ac, roles } from "./permisos";

/**
 * Direcciones desde las que se permite iniciar sesión.
 * En Vercel se arman solas con las variables que Vercel define.
 */
const urls = [
  process.env.BETTER_AUTH_URL,
  process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`,
  process.env.VERCEL_BRANCH_URL && `https://${process.env.VERCEL_BRANCH_URL}`,
  process.env.VERCEL_URL && `https://${process.env.VERCEL_URL}`,
].filter((u): u is string => !!u);

export const auth = betterAuth({
  baseURL: urls[0],
  trustedOrigins: urls,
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
