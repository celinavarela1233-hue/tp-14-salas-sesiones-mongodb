const PORT = Number(process.env.PORT) || 3000;
const NODE_ENV = process.env.NODE_ENV || "development";
const MONGODB_URI = process.env.MONGODB_URI || "";

function leerConfiguracion() {
  const formatoRegistro = NODE_ENV === "production" ? "combined" : "dev";
  return {
    puerto: PORT,
    entorno: NODE_ENV,
    formatoRegistro,
  };
}

module.exports = {
  PORT,
  NODE_ENV,
  MONGODB_URI,
  leerConfiguracion,
};