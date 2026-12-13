const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');
const { DATABASE_URL } = require('./env');

let pool = null;

/**
 * Safely parse a PostgreSQL URI even when the password contains an unencoded '@'.
 */
const buildPoolConfig = (rawUri) => {
  const trimmed = (rawUri || '').trim();
  const schemeMatch = trimmed.match(/^(postgres(?:ql)?):\/\/(.+)$/i);
  if (!schemeMatch) {
    throw new Error('Invalid PostgreSQL connection URI');
  }

  const rest = schemeMatch[2];
  const atIndex = rest.lastIndexOf('@');
  if (atIndex === -1) {
    return { connectionString: trimmed };
  }

  const credentials = rest.slice(0, atIndex);
  const hostAndPath = rest.slice(atIndex + 1);
  const colonIndex = credentials.indexOf(':');
  const user = decodeURIComponent(colonIndex === -1 ? credentials : credentials.slice(0, colonIndex));
  const password = colonIndex === -1 ? '' : decodeURIComponent(credentials.slice(colonIndex + 1));

  const slashIndex = hostAndPath.indexOf('/');
  const hostPort = slashIndex === -1 ? hostAndPath : hostAndPath.slice(0, slashIndex);
  const dbAndQuery = slashIndex === -1 ? 'postgres' : hostAndPath.slice(slashIndex + 1);
  const [database, queryStr] = dbAndQuery.split('?');

  const portColon = hostPort.lastIndexOf(':');
  const host = portColon === -1 ? hostPort : hostPort.slice(0, portColon);
  const port = portColon === -1 ? 5432 : Number(hostPort.slice(portColon + 1)) || 5432;

  const isLocal = host === 'localhost' || host === '127.0.0.1';
  const disableSsl = queryStr && queryStr.includes('sslmode=disable');

  return {
    host,
    port,
    user,
    password,
    database: database || 'postgres',
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000,
    ...(isLocal || disableSsl ? {} : { ssl: { rejectUnauthorized: false } }),
  };
};

const getPool = () => {
  if (!pool) {
    const uri =
      process.env.DATABASE_URL ||
      process.env.SUPABASE_POOLER_URL ||
      process.env.SUPABASE_DIRECT_CONNECTION_STRING ||
      DATABASE_URL;
    if (!uri) {
      throw new Error('PostgreSQL connection string is not configured');
    }
    pool = new Pool(buildPoolConfig(uri));
    pool.on('error', (err) => {
      console.error('[PostgreSQL] Pool error:', err.message);
    });
  }
  return pool;
};

const setPool = (customPool) => {
  pool = customPool;
};

const query = (text, params = []) => getPool().query(text, params);

const ensureSchema = async () => {
  const schemaPath = path.join(__dirname, '..', 'db', 'schema.sql');
  const sql = fs.readFileSync(schemaPath, 'utf8');
  await getPool().query(sql);
};

const connectDB = async () => {
  try {
    await getPool().query('SELECT 1');
    await ensureSchema();
    console.log('Supabase PostgreSQL connected');
  } catch (err) {
    console.error('PostgreSQL connection failed:', err.message);
    process.exit(1);
  }
};

const disconnectDB = async () => {
  if (pool && typeof pool.end === 'function') {
    await pool.end();
    pool = null;
  }
};

const healthCheck = async () => {
  try {
    await getPool().query('SELECT 1');
    return true;
  } catch {
    return false;
  }
};

module.exports = connectDB;
module.exports.connectDB = connectDB;
module.exports.disconnectDB = disconnectDB;
module.exports.query = query;
module.exports.getPool = getPool;
module.exports.setPool = setPool;
module.exports.ensureSchema = ensureSchema;
module.exports.healthCheck = healthCheck;
module.exports.buildPoolConfig = buildPoolConfig;
