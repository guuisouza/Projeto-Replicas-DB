require("dotenv").config();
const mysql = require("mysql2/promise");

const dbConfig = {
  user: process.env.DB_USER,
  password: process.env.DB_PASS,
  database: process.env.DB_NAME,
};

// 1. POOL DE ESCRITA (Primário)
const writePool = mysql.createPool({
  ...dbConfig,
  host: process.env.DB_WRITE_HOST,
});

// 2. POOLS DE LEITURA (N replicas)
const readPools = [];
for (const key in process.env) {
  if (key.startsWith("DB_READ_HOST_")) {
    const host = process.env[key];
    const pool = mysql.createPool({
      ...dbConfig,
      host,
    });
    readPools.push(pool);
  }
}

// 3. ROTEADOR DE LEITURA (Balanceamento aleatório)
function getReadConnection() {
  if (readPools.length === 0) {
    throw new Error("Nenhuma réplica de leitura foi configurada!");
  }
  const randomIndex = Math.floor(Math.random() * readPools.length);
  return readPools[randomIndex];
}

module.exports = {
  writePool,
  getReadConnection,
};
