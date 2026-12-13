const crypto = require('crypto');
const { newDb, DataType } = require('pg-mem');
const db = require('../../src/config/db');

let memPool = null;

const connectDb = async () => {
  const mem = newDb({ autoCreateForeignKeyIndices: true });
  mem.public.registerFunction({
    name: 'gen_random_uuid',
    returns: DataType.uuid,
    implementation: () => crypto.randomUUID(),
    impure: true,
  });

  const pgAdapter = mem.adapters.createPg();
  memPool = new pgAdapter.Pool();
  db.setPool(memPool);
  await db.ensureSchema();
};

const clearDb = async () => {
  const tables = ['chat_messages', 'ratings', 'messages', 'ride_requests', 'rides', 'users'];
  for (const table of tables) {
    await db.query(`DELETE FROM ${table}`);
  }
};

const closeDb = async () => {
  await db.disconnectDB();
  memPool = null;
};

module.exports = {
  connectDb,
  closeDb,
  clearDb,
};
