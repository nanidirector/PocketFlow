const argon2 = require("argon2");

function hashPassword(password) {
  // The library generates a fresh random salt for every hash.
  return argon2.hash(password, {
    type: argon2.argon2id,
    memoryCost: 65536, // 64 MiB, expressed in KiB
    timeCost: 3,
    parallelism: 4,
  });
}

function verifyPassword(storedHash, enteredPassword) {
  // The stored value already contains the salt and cost settings.
  return argon2.verify(storedHash, enteredPassword);
}

module.exports = { hashPassword, verifyPassword };