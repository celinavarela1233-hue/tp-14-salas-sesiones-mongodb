function escaparTexto(texto) {
  const especiales = "\\^$.*+?()[]{}";
  let literal = "";
  for (const caracter of texto) {
    if (especiales.includes(caracter)) {
      literal += "\\";
    }
    literal += caracter;
  }
  return literal;
}

function crearErrorEntrada(mensaje) {
  const error = new Error(mensaje);
  error.codigo = "ENTRADA_INVALIDA";
  return error;
}

function leerCriterios(query) {
  const permitidos = ["q", "sala", "orden", "pagina", "limite"];
  const objQuery = query ?? {};

  for (const campo of Object.keys(objQuery)) {
    if (!permitidos.includes(campo)) {
      throw crearErrorEntrada("Parámetro no permitido.");
    }
    if (typeof objQuery[campo] !== "string") {
      throw crearErrorEntrada("Enviá un solo texto por parámetro.");
    }
  }

  const q = (objQuery.q ?? "").trim();
  const sala = (objQuery.sala ?? "").trim();
  const orden = objQuery.orden ?? "estudiante";

  if (q.length > 60 || sala.length > 80) {
    throw crearErrorEntrada("Criterio demasiado largo.");
  }

  if (!["estudiante", "personas-asc", "personas-desc"].includes(orden)) {
    throw crearErrorEntrada("Orden no permitido.");
  }

  let pagina = 1;
  if (objQuery.pagina !== undefined) {
    pagina = Number(objQuery.pagina);
    if (!Number.isInteger(pagina) || pagina < 1 || pagina > 1000) {
      throw crearErrorEntrada("Página fuera de rango.");
    }
  }

  let limite = 2;
  if (objQuery.limite !== undefined) {
    limite = Number(objQuery.limite);
    if (!Number.isInteger(limite) || limite < 1 || limite > 20) {
      throw crearErrorEntrada("Límite fuera de rango.");
    }
  }

  return { q, sala, orden, pagina, limite };
}

module.exports = { leerCriterios, escaparTexto };
