// ============================================================================
// SECCIÓN DEL MENÚ: CATÁLOGO Y VEHÍCULOS
// PANTALLA DEL FRONTEND: Gestionar catálogo de vehículos (/vehiculos -> VehiculosView.vue)
// BOTONES: "Registrar vehículo", "Editar", Eliminar (papelera), "Guardar"
// CAPA: Servicio -> consultas SQL y verificación de compatibilidades antes de eliminar en tabla vehiculo
// ============================================================================
import { query } from '../db.js';
import { AppError } from '../utils/http.js';

/** Servicio de catálogo de vehículos (CU-06) */
export const vehiculosService = {
  async list({ marca, modelo, anio }) {
    let sql = 'SELECT * FROM vehiculo WHERE 1=1';
    const params = [];

    if (marca) {
      params.push(`%${marca}%`);
      sql += ` AND LOWER(marca) LIKE LOWER($${params.length})`;
    }
    if (modelo) {
      params.push(`%${modelo}%`);
      sql += ` AND LOWER(modelo) LIKE LOWER($${params.length})`;
    }
    if (anio) {
      params.push(anio);
      sql += ` AND anio = $${params.length}`;
    }

    sql += ' ORDER BY marca ASC, modelo ASC, anio DESC';
    const { rows } = await query(sql, params);
    return rows;
  },

  async create({ marca, modelo, anio, version, motorizacion }) {
    const { rows } = await query(
      `INSERT INTO vehiculo (marca, modelo, anio, version, motorizacion)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [marca, modelo, anio, version, motorizacion]
    );
    return rows[0];
  },

  async update(id, { marca, modelo, anio, version, motorizacion }) {
    const { rows } = await query(
      `UPDATE vehiculo SET marca = $1, modelo = $2, anio = $3, version = $4, motorizacion = $5
       WHERE id_vehiculo = $6 RETURNING *`,
      [marca, modelo, anio, version, motorizacion, id]
    );
    if (rows.length === 0) {
      throw new AppError(404, 'Vehículo no encontrado');
    }
    return rows[0];
  },

  async remove(id) {
    const { rows: links } = await query('SELECT count(*) FROM compatibilidad WHERE id_vehiculo = $1', [id]);
    if (parseInt(links[0].count, 10) > 0) {
      throw new AppError(400, 'No se puede eliminar: el vehículo tiene autopartes compatibles asignadas.');
    }

    const { rowCount } = await query('DELETE FROM vehiculo WHERE id_vehiculo = $1', [id]);
    if (rowCount === 0) {
      throw new AppError(404, 'Vehículo no encontrado');
    }
    return { message: 'Vehículo eliminado correctamente.' };
  },
};
