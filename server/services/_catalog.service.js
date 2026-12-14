import { query } from '../db.js';
import { AppError } from '../utils/http.js';

/** Fábrica de servicios para tablas maestras simples con baja lógica (Categorías, Marcas) */
export function createNamedCatalogService({
  table,
  idColumn,
  duplicateCreateMsg,
  duplicateUpdateMsg,
  notFoundMsg,
}) {
  return {
    async list({ todos = false } = {}) {
      let sql = `SELECT ${idColumn}, nombre, descripcion, estado FROM ${table}`;
      if (!todos) {
        sql += ' WHERE estado = true';
      }
      sql += ' ORDER BY nombre ASC';
      const { rows } = await query(sql);
      return rows;
    },

    async create({ nombre, descripcion }) {
      const { rows: existing } = await query(
        `SELECT ${idColumn} FROM ${table} WHERE LOWER(nombre) = LOWER($1)`,
        [nombre]
      );
      if (existing.length > 0) {
        throw new AppError(400, duplicateCreateMsg);
      }

      const { rows } = await query(
        `INSERT INTO ${table} (nombre, descripcion, estado) VALUES ($1, $2, true) RETURNING *`,
        [nombre, descripcion]
      );
      return rows[0];
    },

    async update(id, { nombre, descripcion }) {
      const { rows: existing } = await query(
        `SELECT ${idColumn} FROM ${table} WHERE LOWER(nombre) = LOWER($1) AND ${idColumn} != $2`,
        [nombre, id]
      );
      if (existing.length > 0) {
        throw new AppError(400, duplicateUpdateMsg);
      }

      const { rows } = await query(
        `UPDATE ${table} SET nombre = $1, descripcion = $2 WHERE ${idColumn} = $3 RETURNING *`,
        [nombre, descripcion, id]
      );
      if (rows.length === 0) {
        throw new AppError(404, notFoundMsg);
      }
      return rows[0];
    },

    async toggleEstado(id) {
      const { rows } = await query(
        `UPDATE ${table} SET estado = NOT estado WHERE ${idColumn} = $1 RETURNING *`,
        [id]
      );
      if (rows.length === 0) {
        throw new AppError(404, notFoundMsg);
      }
      return rows[0];
    },
  };
}
