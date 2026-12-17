const { Sequelize } = require("sequelize");

const { DB_USER, DB_PASSWORD, DB_PORT = "3306" } = process.env;

if (!DB_USER || !DB_PASSWORD) {
  throw new Error("Set DB_USER and DB_PASSWORD in backend/.env or PowerShell.");
}

const db = new Sequelize("pocketflow", DB_USER, DB_PASSWORD, {
  dialect: "mysql",
  host: "127.0.0.1",
  port: Number(DB_PORT),
  // Loopback MySQL only. Use verified TLS for a remote database.
  dialectOptions: { allowPublicKeyRetrieval: true },
  logging: false,
});

module.exports = db;