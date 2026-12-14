// Librería oficial de PostgreSQL para Node.js
import pkg from 'pg';
const { Pool } = pkg;

// Pool de conexiones reutilizables hacia la base de datos en pgAdmin ("autopartes_javi")
export const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'admin',
  database: process.env.DB_NAME || 'autopartes_javi',
  max: 20, // Máximo de conexiones simultáneas en el pool
  idleTimeoutMillis: 30000, // Cierra conexiones inactivas tras 30 segundos
  connectionTimeoutMillis: 5000, // Tiempo límite para establecer conexión
});

// Función auxiliar para ejecutar consultas SQL simples sin transacción explícita
export const query = (text, params) => pool.query(text, params);
