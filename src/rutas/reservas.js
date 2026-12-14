const express = require("express");
const { exigirSesion } = require("../middleware/autenticacion");
const { validarReserva } = require("../middleware/reservas");

function crearRouterReservas(controladorReservas) {
  const router = express.Router();

  router.get("/", controladorReservas.listarHtml);
  router.get("/nueva", exigirSesion, controladorReservas.formularioNueva);
  router.post("/", exigirSesion, validarReserva, controladorReservas.crearHtml);
  router.get("/:id/editar", exigirSesion, controladorReservas.mostrarEdicion);
  router.post(
    "/:id/editar",
    exigirSesion,
    validarReserva,
    controladorReservas.guardarEdicion,
  );
  router.get(
    "/:id/estado",
    exigirSesion,
    controladorReservas.mostrarCambioParcial,
  );
  router.post(
    "/:id/estado",
    exigirSesion,
    controladorReservas.guardarCambioParcial,
  );
  router.get(
    "/:id/eliminar",
    exigirSesion,
    controladorReservas.mostrarEliminacion,
  );
  router.post("/:id/eliminar", exigirSesion, controladorReservas.eliminarWeb);
  router.get("/:id", controladorReservas.verDetalleHtml);

  return router;
}

module.exports = { crearRouterReservas };