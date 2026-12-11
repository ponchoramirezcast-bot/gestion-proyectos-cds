import assert from "node:assert/strict";
import { test } from "node:test";

import { proyectoSchema, puedeEditar } from "./proyectos-reglas";

const base = {
  nombre: "Ampliación Tizayuca",
  categoria: "C1",
  tipoInversionId: "1",
  ubicacionId: "",
  liderId: "u1",
  sponsor: "",
  contexto: "Falta capacidad de almacenamiento en el CEDIS.",
  objetivo: "",
  beneficio: "",
  ahorroAnualMxn: "",
  fechaInicio: "2026-11-01",
  fechaCompromiso: "2027-04-11",
  presupuestoMxn: "28,380,433.51",
  estatus: "En ejecución",
};

test("acepta un proyecto válido y limpia montos y vacíos", () => {
  const r = proyectoSchema.parse(base);
  assert.equal(r.presupuestoMxn, 28380433.51);
  assert.equal(r.ubicacionId, null);
  assert.equal(r.sponsor, null);
  assert.equal(r.tipoInversionId, 1);
});

test("rechaza fecha compromiso antes del inicio", () => {
  const r = proyectoSchema.safeParse({ ...base, fechaCompromiso: "2026-10-01" });
  assert.equal(r.success, false);
});

test("permisos de edición", () => {
  const p = { liderId: "u1", creadoPor: "u2" };
  assert.equal(puedeEditar({ id: "x", rol: "admin" }, p), true);
  assert.equal(puedeEditar({ id: "u1", rol: "lider" }, p), true);
  assert.equal(puedeEditar({ id: "u2", rol: "lider" }, p), true);
  assert.equal(puedeEditar({ id: "u3", rol: "lider" }, p), false);
  assert.equal(puedeEditar({ id: "u1", rol: "consulta" }, p), false);
});
