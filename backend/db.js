// db.js
const { Pool } = require('pg');

const pool = new Pool({
  user: 'postgres',
  host: 'localhost',
  database: 'avance',
  password: '12345',
  port: 5432,
});

module.exports = pool;
