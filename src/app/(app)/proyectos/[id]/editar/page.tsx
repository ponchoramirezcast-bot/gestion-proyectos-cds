import { eq } from "drizzle-orm";
import { notFound, redirect } from "next/navigation";
import { db, schema } from "@/db";
import { opcionesFormulario, puedeEditar } from "@/lib/proyectos";
import { requerirUsuario } from "@/lib/sesion";
import { actualizarProyecto } from "../../acciones";
import { FormularioProyecto } from "../../formulario";

export default async function EditarProyectoPage({ params }: PageProps<"/proyectos/[id]/editar">) {
  const usuario = await requerirUsuario(["admin", "lider"]);
  const id = Number((await params).id);
  const [p] = await db.select().from(schema.proyectos).where(eq(schema.proyectos.id, id));
  if (!p) notFound();
  if (!puedeEditar(usuario, p)) redirect(`/proyectos/${id}`);
  const opciones = await opcionesFormulario();
  const texto = (x: unknown) => (x == null ? "" : String(x));
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Editar {p.folio}</h1>
      <FormularioProyecto
        accion={actualizarProyecto.bind(null, id)}
        opciones={opciones}
        inicial={{
          nombre: p.nombre, categoria: p.categoria, tipoInversionId: texto(p.tipoInversionId),
          ubicacionId: texto(p.ubicacionId), liderId: texto(p.liderId), sponsor: texto(p.sponsor),
          contexto: p.contexto, objetivo: texto(p.objetivo), beneficio: texto(p.beneficio),
          ahorroAnualMxn: texto(p.ahorroAnualMxn), fechaInicio: p.fechaInicio, fechaCompromiso: p.fechaCompromiso,
          presupuestoMxn: texto(p.presupuestoMxn), estatus: p.estatus,
        }}
        textoBoton="Guardar cambios"
        cancelarHref={`/proyectos/${id}`}
      />
    </div>
  );
}
