const { existsSync } = require("node:fs");

if (existsSync(".env")) {
  process.loadEnvFile(".env");
}

const db = require("./src/config/database");

module.exports = {
  development: {
    ...db.config,
    dialect: db.getDialect(),
    logging: false
  }
};