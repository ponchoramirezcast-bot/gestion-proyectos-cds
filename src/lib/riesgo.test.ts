import assert from "node:assert/strict";
import { test } from "node:test";
import { diasEntre, estaEnRiesgo, semaforo } from "./riesgo";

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


test("semáforo: rojo vencido, amarillo a 15 días o menos, verde después, cerrado al terminar", () => {
  const hoy = "2026-12-14";
  assert.equal(semaforo({ fechaCompromiso: "2026-12-13", estatus: "En ejecución" }, hoy), "riesgo");
  assert.equal(semaforo({ fechaCompromiso: "2026-12-14", estatus: "En ejecución" }, hoy), "atencion");
  assert.equal(semaforo({ fechaCompromiso: "2026-12-29", estatus: "Identificado" }, hoy), "atencion");
  assert.equal(semaforo({ fechaCompromiso: "2026-12-30", estatus: "Identificado" }, hoy), "a-tiempo");
  assert.equal(semaforo({ fechaCompromiso: "2026-01-01", estatus: "Finalizado" }, hoy), "cerrado");
  assert.equal(diasEntre("2026-12-14", "2027-01-13"), 30);
});
