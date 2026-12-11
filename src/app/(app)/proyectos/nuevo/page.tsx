import { opcionesFormulario } from "@/lib/proyectos";
import { hoyMx } from "@/lib/riesgo";
import { requerirUsuario } from "@/lib/sesion";
import { crearProyecto } from "../acciones";
import { FormularioProyecto } from "../formulario";

export default async function NuevoProyectoPage() {
  const usuario = await requerirUsuario(["admin", "lider"]);
  const opciones = await opcionesFormulario();
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Nuevo proyecto</h1>
      <FormularioProyecto
        accion={crearProyecto}
        opciones={opciones}
        inicial={{ liderId: usuario.id, fechaInicio: hoyMx(), estatus: "Identificado" }}
        textoBoton="Crear proyecto"
        cancelarHref="/proyectos"
      />
    </div>
  );
}
