const test = require("node:test");
const assert = require("node:assert/strict");
const { hashPassword, verifyPassword } = require("../src/services/passwordService");

test("Two signups with the same password get different salted hashes", async () => {
  const password = "test-only passphrase";
  const first = await hashPassword(password);
  const second = await hashPassword(password);

  assert.match(first, /^\$argon2id\$/);
  assert.notEqual(first, second);
  assert.equal(await verifyPassword(first, password), true);
  assert.equal(await verifyPassword(second, password), true);
});

test("Login rejects wrong passwords and preserves spaces", async () => {
  const password = "  PocketFlow test account  ";
  const hash = await hashPassword(password);

  assert.equal(await verifyPassword(hash, "wrong"), false);
  assert.equal(await verifyPassword(hash, password.trim()), false);
  assert.equal(await verifyPassword(hash, password), true);
});