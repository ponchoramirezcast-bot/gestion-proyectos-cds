import assert from "node:assert/strict";
import { test } from "node:test";
import { estaEnRiesgo } from "./riesgo";

const hoy = "2026-12-11";

test("vencido y abierto = en riesgo", () => {
  assert.equal(estaEnRiesgo({ fechaCompromiso: "2026-12-10", estatus: "En ejecución" }, hoy), true);
});
test("vence hoy todavía no está en riesgo", () => {
  assert.equal(estaEnRiesgo({ fechaCompromiso: "2026-12-11", estatus: "En ejecución" }, hoy), false);
});
test("vencido pero finalizado o cancelado no está en riesgo", () => {
  assert.equal(estaEnRiesgo({ fechaCompromiso: "2026-01-01", estatus: "Finalizado" }, hoy), false);
  assert.equal(estaEnRiesgo({ fechaCompromiso: "2026-01-01", estatus: "Cancelado" }, hoy), false);
});
