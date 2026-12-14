const mongoose = require("mongoose");
const Reserva = require("../modelos/reservas");
const { escaparTexto } = require("./criterios-reservas");

function representarReserva(documento) {
  return {
    id: documento._id.toString(),
    estudiante: documento.estudiante,
    email: documento.email,
    sala: documento.sala,
    fecha: documento.fecha,
    turno: documento.turno,
    personas: documento.personas,
    estado: documento.estado,
  };
}

function comprobarId(id) {
  if (!mongoose.isObjectIdOrHexString(id)) {
    const error = new Error("Identificador inválido");
    error.codigo = "ID_INVALIDO";
    throw error;
  }
}

function crearServicioReservasMongo() {
  async function listar() {
    const documentos = await Reserva.find({}).lean();
    return documentos.map(representarReserva);
  }

  async function obtenerPorId(id) {
    comprobarId(id);
    const documento = await Reserva.findById(id).lean();
    return documento ? representarReserva(documento) : null;
  }

  async function crear(datos) {
    const documento = await Reserva.create(datos);
    return representarReserva(documento);
  }

  async function reemplazar(id, datos) {
    comprobarId(id);
    const documento = await Reserva.findOneAndReplace({ _id: id }, datos, {
      runValidators: true,
      returnDocument: "after",
      upsert: false,
    }).lean();
    return documento ? representarReserva(documento) : null;
  }

  async function actualizar(id, datos) {
    comprobarId(id);
    const documento = await Reserva.findOneAndUpdate(
      { _id: id },
      { $set: datos },
      { runValidators: true, returnDocument: "after", upsert: false },
    ).lean();
    return documento ? representarReserva(documento) : null;
  }

  async function eliminar(id) {
    comprobarId(id);
    const resultado = await Reserva.deleteOne({ _id: id });
    return resultado.deletedCount === 1;
  }

  async function buscar(criterios) {
    const filtro = {};

    if (criterios.q !== "") {
      filtro.estudiante = {
        $regex: escaparTexto(criterios.q),
        $options: "i",
      };
    }

    if (criterios.sala !== "") {
      filtro.sala = criterios.sala;
    }

    let ordenMongo = { estudiante: 1, _id: 1 };
    if (criterios.orden === "personas-asc") {
      ordenMongo = { personas: 1, _id: 1 };
    }
    if (criterios.orden === "personas-desc") {
      ordenMongo = { personas: -1, _id: 1 };
    }

    const total = await Reserva.countDocuments(filtro);
    const salto = (criterios.pagina - 1) * criterios.limite;

    const documentos = await Reserva.find(filtro)
      .sort(ordenMongo)
      .skip(salto)
      .limit(criterios.limite)
      .lean();

    return {
      datos: documentos.map(representarReserva),
      pagina: criterios.pagina,
      limite: criterios.limite,
      total,
      paginas: Math.ceil(total / criterios.limite),
    };
  }

  async function consultar(opciones = {}) {
    const filtro = {};
    if (opciones.sala) {
      filtro.sala = opciones.sala.trim();
    }

    let ordenMongo = { estudiante: 1, _id: 1 };
    if (opciones.orden === "personas-asc") {
      ordenMongo = { personas: 1, _id: 1 };
    }
    if (opciones.orden === "personas-desc") {
      ordenMongo = { personas: -1, _id: 1 };
    }

    const pagina = opciones.pagina ?? 1;
    const limite = opciones.limite ?? 2;
    const total = await Reserva.countDocuments(filtro);
    const salto = (pagina - 1) * limite;

    const documentos = await Reserva.find(filtro)
      .sort(ordenMongo)
      .skip(salto)
      .limit(limite)
      .lean();

    return {
      datos: documentos.map(representarReserva),
      pagina,
      limite,
      total,
      paginas: Math.ceil(total / limite),
    };
  }

  return {
    listar,
    obtenerPorId,
    crear,
    reemplazar,
    actualizar,
    eliminar,
    buscar,
    consultar,
  };
}

module.exports = crearServicioReservasMongo;