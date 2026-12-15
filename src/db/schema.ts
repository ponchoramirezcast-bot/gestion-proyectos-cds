/**
 * Modelo de datos de la app.
 * Cada `sqliteTable` es una tabla en Turso (como una hoja de Excel).
 * Las columnas que terminan en `Id` conectan una tabla con otra.
 */
import { sql } from "drizzle-orm";
import {
  index,
  integer,
  real,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";
import {
  CATEGORIAS,
  ESTATUS,
  ESTATUS_REQUERIMIENTO,
  TIPOS_REQUERIMIENTO,
} from "../lib/constantes";

export { CATEGORIAS, ESTATUS, ESTATUS_REQUERIMIENTO, TIPOS_REQUERIMIENTO };

const ahora = sql`(cast(unixepoch('subsecond') * 1000 as integer))`;
const creado = () =>
  integer("created_at", { mode: "timestamp_ms" }).notNull().default(ahora);
const actualizado = () =>
  integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .default(ahora)
    .$onUpdate(() => new Date());

/* ───────────────────────── Login (Better Auth) ───────────────────────── */

export const user = sqliteTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: integer("email_verified", { mode: "boolean" })
    .notNull()
    .default(false),
  image: text("image"),
  /** admin | lider | consulta */
  role: text("role").notNull().default("consulta"),
  banned: integer("banned", { mode: "boolean" }).default(false),
  banReason: text("ban_reason"),
  banExpires: integer("ban_expires", { mode: "timestamp_ms" }),
  /** true cuando el Admin le puso una contraseña temporal */
  debeCambiarPassword: integer("debe_cambiar_password", { mode: "boolean" })
    .notNull()
    .default(false),
  /** Cuándo pidió "Olvidé mi contraseña" desde el login (null = sin solicitud pendiente) */
  recuperacionSolicitadaAt: integer("recuperacion_solicitada_at", { mode: "timestamp_ms" }),
  createdAt: creado(),
  updatedAt: actualizado(),
});

export const session = sqliteTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
    token: text("token").notNull().unique(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    impersonatedBy: text("impersonated_by"),
    createdAt: creado(),
    updatedAt: actualizado(),
  },
  (t) => [index("session_user_idx").on(t.userId)],
);

export const account = sqliteTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: integer("access_token_expires_at", {
      mode: "timestamp_ms",
    }),
    refreshTokenExpiresAt: integer("refresh_token_expires_at", {
      mode: "timestamp_ms",
    }),
    scope: text("scope"),
    password: text("password"),
    createdAt: creado(),
    updatedAt: actualizado(),
  },
  (t) => [index("account_user_idx").on(t.userId)],
);

export const verification = sqliteTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
  createdAt: creado(),
  updatedAt: actualizado(),
});

/* ───────────────────────────── Catálogos ───────────────────────────── */

export const ubicaciones = sqliteTable(
  "ubicaciones",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    nombre: text("nombre").notNull(),
    /** Código corto para filtros del dashboard, ej. AGS, GDL */
    codigo: text("codigo"),
    /** Cedis, Planta, Oficina, Almacén... */
    tipo: text("tipo").notNull(),
    agrupacion: text("agrupacion"),
    zona: text("zona"),
    activo: integer("activo", { mode: "boolean" }).notNull().default(true),
  },
  (t) => [uniqueIndex("ubicacion_nombre_tipo").on(t.nombre, t.tipo)],
);

export const tiposInversion = sqliteTable("tipos_inversion", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  categoria: text("categoria", { enum: CATEGORIAS }).notNull(),
  nombre: text("nombre").notNull().unique(),
});

/* ───────────────────────────── Proyectos ───────────────────────────── */

export const proyectos = sqliteTable(
  "proyectos",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    folio: text("folio").notNull().unique(),
    nombre: text("nombre").notNull(),
    categoria: text("categoria", { enum: CATEGORIAS }).notNull(),
    tipoInversionId: integer("tipo_inversion_id").references(
      () => tiposInversion.id,
    ),
    /** Vacío = planta aún no definida (ver escenarios) */
    ubicacionId: integer("ubicacion_id").references(() => ubicaciones.id),
    liderId: text("lider_id").references(() => user.id),
    sponsor: text("sponsor"),
    contexto: text("contexto").notNull(),
    objetivo: text("objetivo"),
    beneficio: text("beneficio"),
    ahorroAnualMxn: real("ahorro_anual_mxn"),
    /** Fechas como texto 'AAAA-MM-DD' */
    fechaInicio: text("fecha_inicio").notNull(),
    fechaCompromiso: text("fecha_compromiso").notNull(),
    fechaCierre: text("fecha_cierre"),
    presupuestoMxn: real("presupuesto_mxn").notNull().default(0),
    estatus: text("estatus", { enum: ESTATUS })
      .notNull()
      .default("Identificado"),
    creadoPor: text("creado_por").references(() => user.id),
    createdAt: creado(),
    updatedAt: actualizado(),
  },
  (t) => [
    index("proyecto_ubicacion_idx").on(t.ubicacionId),
    index("proyecto_lider_idx").on(t.liderId),
  ],
);

/** Historial de avances: el avance "actual" es el registro más reciente. */
export const avances = sqliteTable(
  "avances",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    proyectoId: integer("proyecto_id")
      .notNull()
      .references(() => proyectos.id, { onDelete: "cascade" }),
    fecha: text("fecha").notNull(),
    /** 0 a 100 */
    porcentaje: real("porcentaje").notNull(),
    /** Ejercido acumulado a la fecha */
    ejercidoMxn: real("ejercido_mxn"),
    comentario: text("comentario").notNull(),
    siguientePaso: text("siguiente_paso"),
    autorId: text("autor_id").references(() => user.id),
    createdAt: creado(),
    /** Última corrección del avance (null = nunca se editó) */
    editadoAt: integer("editado_at", { mode: "timestamp_ms" }),
    editadoPor: text("editado_por").references(() => user.id),
  },
  (t) => [index("avance_proyecto_idx").on(t.proyectoId, t.fecha)],
);

/** Fotos y archivos de un avance (el archivo vive en Vercel Blob). */
export const adjuntos = sqliteTable("adjuntos", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  avanceId: integer("avance_id")
    .notNull()
    .references(() => avances.id, { onDelete: "cascade" }),
  url: text("url").notNull(),
  nombre: text("nombre").notNull(),
  tipoMime: text("tipo_mime"),
  tamanoBytes: integer("tamano_bytes"),
  createdAt: creado(),
});

export const requerimientos = sqliteTable(
  "requerimientos",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    proyectoId: integer("proyecto_id")
      .notNull()
      .references(() => proyectos.id, { onDelete: "cascade" }),
    descripcion: text("descripcion").notNull(),
    tipo: text("tipo", { enum: TIPOS_REQUERIMIENTO }).notNull().default("Otro"),
    responsable: text("responsable"),
    fechaRequerida: text("fecha_requerida"),
    estatus: text("estatus", { enum: ESTATUS_REQUERIMIENTO })
      .notNull()
      .default("Pendiente"),
    createdAt: creado(),
    updatedAt: actualizado(),
  },
  (t) => [index("requerimiento_proyecto_idx").on(t.proyectoId)],
);

export const hitos = sqliteTable(
  "hitos",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    proyectoId: integer("proyecto_id")
      .notNull()
      .references(() => proyectos.id, { onDelete: "cascade" }),
    nombre: text("nombre").notNull(),
    fechaCompromiso: text("fecha_compromiso").notNull(),
    fechaReal: text("fecha_real"),
    orden: integer("orden").notNull().default(0),
  },
  (t) => [index("hito_proyecto_idx").on(t.proyectoId)],
);

export const comentarios = sqliteTable(
  "comentarios",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    proyectoId: integer("proyecto_id")
      .notNull()
      .references(() => proyectos.id, { onDelete: "cascade" }),
    autorId: text("autor_id").references(() => user.id),
    texto: text("texto").notNull(),
    createdAt: creado(),
  },
  (t) => [index("comentario_proyecto_idx").on(t.proyectoId)],
);

/** Fase 2: opciones de dónde fabricar un proyecto sin planta definida. */
export const escenarios = sqliteTable(
  "escenarios",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    proyectoId: integer("proyecto_id")
      .notNull()
      .references(() => proyectos.id, { onDelete: "cascade" }),
    nombre: text("nombre").notNull(),
    ubicacionId: integer("ubicacion_id").references(() => ubicaciones.id),
    volumenAnual: real("volumen_anual"),
    capacidadDisponible: real("capacidad_disponible"),
    inversionMxn: real("inversion_mxn"),
    costoLogisticoAnualMxn: real("costo_logistico_anual_mxn"),
    mesesImplementacion: integer("meses_implementacion"),
    notas: text("notas"),
    elegido: integer("elegido", { mode: "boolean" }).notNull().default(false),
    createdAt: creado(),
  },
  (t) => [index("escenario_proyecto_idx").on(t.proyectoId)],
);
