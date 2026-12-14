const { URLSearchParams } = require("node:url");
const { leerCriterios } = require("../servicios/criterios-reservas");

function crearControladorReservas(servicioReservas) {
  async function listarHtml(req, res, next) {
    try {
      const criterios = leerCriterios(req.query);
      const resultado = await servicioReservas.buscar(criterios);

      function enlacePagina(pagina) {
        const parametros = new URLSearchParams({
          q: criterios.q,
          sala: criterios.sala,
          orden: criterios.orden,
          limite: String(criterios.limite),
          pagina: String(pagina),
        });
        return `/reservas?${parametros.toString()}`;
      }

      res.render("reservas/lista", {
        titulo: "Lista de Reservas",
        reservas: resultado.datos,
        criterios,
        resultado,
        enlacePagina,
      });
    } catch (error) {
      next(error);
    }
  }

  async function consultarApi(req, res, next) {
    try {
      const criterios = leerCriterios(req.query);
      const resultado = await servicioReservas.buscar(criterios);
      res.json(resultado);
    } catch (error) {
      next(error);
    }
  }

  async function verDetalleHtml(req, res, next) {
    try {
      const reserva = await servicioReservas.obtenerPorId(req.params.id);
      if (!reserva) {
        return res
          .status(404)
          .render("no-encontrado", { titulo: "Reserva No Encontrada" });
      }
      res.render("reservas/detalle", { reserva, titulo: "Detalle de Reserva" });
    } catch (error) {
      next(error);
    }
  }

  function formularioNueva(req, res) {
    res.render("reservas/nueva", {
      titulo: "Nueva Reserva",
      error: null,
      valores: {},
    });
  }

  async function crearHtml(req, res, next) {
    try {
      await servicioReservas.crear(req.body);
      res.redirect("/reservas");
    } catch (error) {
      if (error.name === "ValidationError") {
        const mensajes = Object.values(error.errors).map((e) => e.message);
        return res.status(400).render("reservas/nueva", {
          titulo: "Nueva Reserva",
          error: mensajes.join(". "),
          valores: req.body || {},
        });
      }
      next(error);
    }
  }

  async function mostrarEdicion(req, res, next) {
    try {
      const reserva = await servicioReservas.obtenerPorId(req.params.id);
      if (!reserva) {
        return res.status(404).render("no-encontrado", {
          titulo: "Reserva no encontrada",
          mensaje: "No existe la reserva que querés editar.",
        });
      }
      res.render("reservas/editar", {
        titulo: "Editar reserva",
        error: null,
        id: reserva.id,
        valores: {
          estudiante: reserva.estudiante,
          email: reserva.email,
          sala: reserva.sala,
          fecha: reserva.fecha,
          turno: reserva.turno,
          personas: String(reserva.personas),
          estado: reserva.estado,
        },
      });
    } catch (error) {
      next(error);
    }
  }

  async function guardarEdicion(req, res, next) {
    try {
      const reserva = await servicioReservas.obtenerPorId(req.params.id);
      if (!reserva) {
        return res.status(404).render("no-encontrado", {
          titulo: "Reserva no encontrada",
          mensaje: "La reserva ya no existe. No se guardaron cambios.",
        });
      }

      const datos = req.body ?? {};
      const valores = {
        estudiante:
          typeof datos.estudiante === "string" ? datos.estudiante : "",
        email: typeof datos.email === "string" ? datos.email : "",
        sala: typeof datos.sala === "string" ? datos.sala : "",
        fecha: typeof datos.fecha === "string" ? datos.fecha : "",
        turno: typeof datos.turno === "string" ? datos.turno : "",
        personas: typeof datos.personas === "string" ? datos.personas : "",
        estado: typeof datos.estado === "string" ? datos.estado : "",
      };

      const permitidos = [
        "estudiante",
        "email",
        "sala",
        "fecha",
        "turno",
        "personas",
        "estado",
      ];
      let hayCamposExtra = false;
      for (const campo of Object.keys(datos)) {
        if (!permitidos.includes(campo)) hayCamposExtra = true;
      }

      const numPersonas =
        valores.personas.trim() === "" ? NaN : Number(valores.personas);
      const salasValidas = ["Sala Norte", "Sala Sur", "Sala Multimedia"];
      const turnosValidos = ["Mañana", "Tarde", "Noche"];
      const estadosValidos = ["pendiente", "confirmada"];

      if (
        hayCamposExtra ||
        !valores.estudiante.trim() ||
        !valores.email.trim() ||
        !valores.email.includes("@") ||
        !salasValidas.includes(valores.sala) ||
        !valores.fecha.trim() ||
        !turnosValidos.includes(valores.turno) ||
        !Number.isInteger(numPersonas) ||
        numPersonas < 1 ||
        numPersonas > 6 ||
        !estadosValidos.includes(valores.estado)
      ) {
        return res.status(400).render("reservas/editar", {
          titulo: "Editar reserva",
          error:
            "Revisá los datos obligatorios, email válido, sala, turno, personas (1 a 6) y estado.",
          id: reserva.id,
          valores,
        });
      }

      res.locals.formularioEdicion = { id: reserva.id, valores };

      const reemplazo = {
        estudiante: valores.estudiante.trim(),
        email: valores.email.trim(),
        sala: valores.sala,
        fecha: valores.fecha.trim(),
        turno: valores.turno,
        personas: numPersonas,
        estado: valores.estado,
      };

      const actualizado = await servicioReservas.reemplazar(
        reserva.id,
        reemplazo,
      );
      if (!actualizado) {
        return res.status(404).render("no-encontrado", {
          titulo: "Reserva no encontrada",
          mensaje: "La reserva ya no existe. No se guardaron cambios.",
        });
      }

      res.redirect(303, `/reservas/${actualizado.id}`);
    } catch (error) {
      next(error);
    }
  }

  async function listarApi(req, res, next) {
    try {
      const permitidos = ["sala", "orden", "pagina", "limite"];
      const queryKeys = Object.keys(req.query);

      for (const campo of queryKeys) {
        if (!permitidos.includes(campo)) {
          return res.status(400).json({ error: "Parámetro no permitido." });
        }
      }

      let sala = undefined;
      if (queryKeys.includes("sala")) {
        const valSala = req.query.sala;
        if (
          Array.isArray(valSala) ||
          typeof valSala !== "string" ||
          valSala.trim() === ""
        ) {
          return res
            .status(400)
            .json({ error: "El parámetro sala debe ser un texto válido." });
        }
        sala = valSala;
      }

      let orden = "estudiante";
      if (queryKeys.includes("orden")) {
        const valOrden = req.query.orden;
        if (
          Array.isArray(valOrden) ||
          !["estudiante", "personas-asc", "personas-desc"].includes(valOrden)
        ) {
          return res.status(400).json({ error: "Orden no permitido." });
        }
        orden = valOrden;
      }

      let pagina = 1;
      if (queryKeys.includes("pagina")) {
        const valPagina = req.query.pagina;
        if (Array.isArray(valPagina)) {
          return res.status(400).json({ error: "Parámetro pagina duplicado." });
        }
        const numPag = Number(valPagina);
        if (!Number.isInteger(numPag) || numPag < 1 || numPag > 1000) {
          return res.status(400).json({ error: "Página inválida." });
        }
        pagina = numPag;
      }

      let limite = 2;
      if (queryKeys.includes("limite")) {
        const valLim = req.query.limite;
        if (Array.isArray(valLim)) {
          return res.status(400).json({ error: "Parámetro limite duplicado." });
        }
        const numLim = Number(valLim);
        if (!Number.isInteger(numLim) || numLim < 1 || numLim > 20) {
          return res.status(400).json({ error: "Límite inválido." });
        }
        limite = numLim;
      }

      const resultado = await servicioReservas.consultar({
        sala,
        orden,
        pagina,
        limite,
      });
      res.json(resultado);
    } catch (error) {
      next(error);
    }
  }

  async function obtenerApi(req, res, next) {
    try {
      const reserva = await servicioReservas.obtenerPorId(req.params.id);
      if (!reserva) {
        return res.status(404).json({ error: "Recurso no encontrado." });
      }
      res.json(reserva);
    } catch (error) {
      next(error);
    }
  }

  async function crearApi(req, res, next) {
    try {
      const reserva = await servicioReservas.crear(req.body);
      res.status(201).location(`/api/reservas/${reserva.id}`).json(reserva);
    } catch (error) {
      next(error);
    }
  }

  async function eliminarApi(req, res, next) {
    try {
      const eliminado = await servicioReservas.eliminar(req.params.id);
      if (!eliminado) {
        return res.status(404).json({ error: "Recurso no encontrado." });
      }
      res.status(204).end();
    } catch (error) {
      next(error);
    }
  }

  async function reemplazarApi(req, res, next) {
    try {
      const reserva = await servicioReservas.reemplazar(
        req.params.id,
        req.body,
      );
      if (!reserva) {
        return res.status(404).json({ error: "Recurso no encontrado." });
      }
      res.json(reserva);
    } catch (error) {
      next(error);
    }
  }

  async function actualizarApi(req, res, next) {
    try {
      const reserva = await servicioReservas.actualizar(
        req.params.id,
        req.body,
      );
      if (!reserva) {
        return res.status(404).json({ error: "Recurso no encontrado." });
      }
      res.json(reserva);
    } catch (error) {
      next(error);
    }
  }

  async function mostrarCambioParcial(req, res, next) {
    try {
      const reserva = await servicioReservas.obtenerPorId(req.params.id);
      if (!reserva) {
        return res.status(404).render("no-encontrado", {
          titulo: "Recurso no encontrado",
          mensaje: "No existe el registro solicitado. No se guardaron cambios.",
        });
      }
      res.render("reservas/estado", {
        titulo: "Cambiar estado",
        error: null,
        id: reserva.id,
        valores: { estado: String(reserva.estado) },
      });
    } catch (error) {
      next(error);
    }
  }

  async function guardarCambioParcial(req, res, next) {
    try {
      const reserva = await servicioReservas.obtenerPorId(req.params.id);
      if (!reserva) {
        return res.status(404).render("no-encontrado", {
          titulo: "Recurso no encontrado",
          mensaje: "No existe el registro solicitado. No se guardaron cambios.",
        });
      }
      const datos = req.body ?? {};
      const valores = {
        estado: typeof datos.estado === "string" ? datos.estado : "",
      };
      const campoValido =
        valores.estado === "pendiente" || valores.estado === "confirmada";
      if (Object.keys(datos).length !== 1 || !campoValido) {
        return res.status(400).render("reservas/estado", {
          titulo: "Cambiar estado",
          error: "Enviá únicamente estado con una de las opciones indicadas.",
          id: reserva.id,
          valores,
        });
      }
      res.locals.formularioParcial = { id: reserva.id, valores };
      const cambios = { estado: valores.estado };
      const actualizado = await servicioReservas.actualizar(
        reserva.id,
        cambios,
      );
      if (!actualizado) {
        return res.status(404).render("no-encontrado", {
          titulo: "Recurso no encontrado",
          mensaje: "No existe el registro solicitado. No se guardaron cambios.",
        });
      }
      res.redirect(303, `/reservas/${actualizado.id}`);
    } catch (error) {
      next(error);
    }
  }

  async function mostrarEliminacion(req, res, next) {
    try {
      const reserva = await servicioReservas.obtenerPorId(req.params.id);
      if (!reserva) {
        return res.status(404).render("no-encontrado", {
          titulo: "Recurso no encontrado",
          mensaje: "No existe el registro solicitado. No se guardaron cambios.",
        });
      }
      res.render("reservas/eliminar", {
        titulo: "Confirmar eliminación",
        error: null,
        reserva,
      });
    } catch (error) {
      next(error);
    }
  }

  async function eliminarWeb(req, res, next) {
    try {
      const reserva = await servicioReservas.obtenerPorId(req.params.id);
      if (!reserva) {
        return res.status(404).render("no-encontrado", {
          titulo: "Recurso no encontrado",
          mensaje: "No existe el registro solicitado. No se guardaron cambios.",
        });
      }
      const datos = req.body ?? {};
      if (Object.keys(datos).length !== 1 || datos.confirmar !== "si") {
        return res.status(400).render("reservas/eliminar", {
          titulo: "Confirmar eliminación",
          error: "La eliminación requiere confirmar desde este formulario.",
          reserva,
        });
      }
      const eliminado = await servicioReservas.eliminar(reserva.id);
      if (!eliminado) {
        return res.status(404).render("no-encontrado", {
          titulo: "Recurso no encontrado",
          mensaje: "No existe el registro solicitado. No se guardaron cambios.",
        });
      }
      res.redirect(303, "/reservas");
    } catch (error) {
      next(error);
    }
  }

  return {
    listarHtml,
    consultarApi,
    verDetalleHtml,
    formularioNueva,
    crearHtml,
    mostrarEdicion,
    guardarEdicion,
    listarApi,
    obtenerApi,
    crearApi,
    eliminarApi,
    reemplazarApi,
    actualizarApi,
    mostrarCambioParcial,
    guardarCambioParcial,
    mostrarEliminacion,
    eliminarWeb,
  };
}

crearControladorReservas.crearControladorReservas = crearControladorReservas;

module.exports = crearControladorReservas;