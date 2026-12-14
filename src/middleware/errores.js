function crearManejadorErrores({ vistaFormulario, tituloFormulario } = {}) {
  return function manejarErrores(error, req, res, next) {
    if (res.headersSent) {
      return next(error);
    }

    const err = error ?? new Error("Error desconocido");
    const esValidacion =
      err.name === "ValidationError" || err.name === "CastError";
    const esEntrada =
      esValidacion ||
      err.codigo === "ENTRADA_INVALIDA" ||
      err.codigo === "ID_INVALIDO" ||
      err.type === "entity.parse.failed";

    const estado = esEntrada ? 400 : 500;
    let mensaje = esEntrada
      ? "Revisá los datos enviados."
      : "No se pudo completar la operación.";

    if (err.codigo === "ID_INVALIDO") {
      mensaje = "El identificador debe tener 24 caracteres hexadecimales.";
    }

    console.error(
      "Solicitud fallida:",
      res.locals.solicitudId,
      err.name,
      err.message,
    );

    if (req.path.startsWith("/api/")) {
      return res.status(estado).json({
        error: mensaje,
        campos: esValidacion ? Object.keys(err.errors || {}) : [],
      });
    }

    if (esValidacion && req.method === "POST" && res.locals.formularioEdicion) {
      return res.status(400).render("reservas/editar", {
        titulo: "Editar reserva",
        error: mensaje,
        id: res.locals.formularioEdicion.id,
        valores: res.locals.formularioEdicion.valores,
      });
    }

    if (esValidacion && req.method === "POST" && vistaFormulario) {
      return res.status(400).render(vistaFormulario, {
        titulo: tituloFormulario,
        error: mensaje,
        valores: req.body ?? {},
      });
    }

    if (esValidacion && req.method === "POST" && res.locals.formularioParcial) {
      return res.status(400).render("reservas/estado", {
        titulo: "Cambiar estado",
        error: mensaje,
        id: res.locals.formularioParcial.id,
        valores: res.locals.formularioParcial.valores,
      });
    }

    return res.status(estado).render("no-encontrado", {
      titulo: esEntrada ? "Solicitud inválida" : "Error del servicio",
      mensaje,
    });
  };
}

module.exports = { crearManejadorErrores };
