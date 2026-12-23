const { readFileSync } = require("node:fs");
const { Sequelize } = require("sequelize");

const production = process.env.NODE_ENV === "production";

const {
  DB_HOST = production ? "" : "127.0.0.1",
  DB_PORT = "3306",
  DB_NAME = "pocketflow",
  DB_USER,
  DB_PASSWORD,
  DB_SSL_CA
} = process.env;

if (!DB_HOST || !DB_NAME || !DB_USER || !DB_PASSWORD) {
  throw new Error(
    "Check DB_HOST, DB_NAME, DB_USER and DB_PASSWORD in backend/.env"
  );
}

const port = Number(DB_PORT);

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("Invalid DB_PORT");
}

const local =
  !production &&
  ["localhost", "127.0.0.1", "::1"].includes(DB_HOST);

if (!local && !DB_SSL_CA) {
  throw new Error(
    "Set DB_SSL_CA to the RDS certificate bundle path"
  );
}

const db = new Sequelize(
  DB_NAME,
  DB_USER,
  DB_PASSWORD,
  {
    dialect: "mysql",
    host: DB_HOST,
    port,
    logging: false,

    dialectOptions: local
      ? {
          allowPublicKeyRetrieval: true
        }
      : {
          ssl: {
            ca: readFileSync(DB_SSL_CA, "utf8"),
            rejectUnauthorized: true,
            verifyIdentity: true
          }
        }
  }
);

module.exports = db;