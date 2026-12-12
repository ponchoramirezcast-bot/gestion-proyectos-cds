import assert from "node:assert/strict";
import { test } from "node:test";

import { MAX_BYTES, nombreSeguro, rutaAdjunto, validarArchivo } from "./adjuntos-reglas";

test("acepta fotos y PDF dentro del límite", () => {
  assert.equal(validarArchivo({ type: "image/jpeg", size: 2_000_000 }), null);
  assert.equal(validarArchivo({ type: "application/pdf", size: MAX_BYTES }), null);
});

test("rechaza archivos vacíos, muy pesados o de tipo no permitido", () => {
  assert.match(validarArchivo({ type: "image/jpeg", size: 0 })!, /vacío/);
  assert.match(validarArchivo({ type: "image/jpeg", size: MAX_BYTES + 1 })!, /máximo es 4 MB/);
  assert.match(validarArchivo({ type: "application/x-msdownload", size: 100 })!, /no permitido/);
});

test("limpia nombres para la ruta de almacenamiento", () => {
  assert.equal(nombreSeguro("Foto obra Tizayuca (1).jpg"), "Foto-obra-Tizayuca-1.jpg");
  assert.equal(nombreSeguro("Cotización año 2027.pdf"), "Cotizacion-ano-2027.pdf");
  assert.equal(nombreSeguro("../../secreto.pdf"), "secreto.pdf");
  assert.equal(nombreSeguro("¿¿??"), "archivo");
  assert.equal(rutaAdjunto(3, 12, "a b.png"), "proyectos/3/avances/12/a-b.png");
});
