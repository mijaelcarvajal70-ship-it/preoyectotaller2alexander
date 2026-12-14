// ============================================================================
// SECCIÓN DEL MENÚ: CATÁLOGO Y VEHÍCULOS
// PANTALLA DEL FRONTEND: Autopartes y compatibilidad (/catalogo -> modal "Compatibilidad vehicular")
// BOTONES: "<N> vehículos", "Asociar vehículo", "Quitar"
// CAPA: Servicio -> consultas SQL en tabla compatibilidad (Autoparte <-> Vehículo)
// ============================================================================
import { query } from '../db.js';
import { AppError } from '../utils/http.js';

/** Servicio de compatibilidad entre autopartes y vehículos (CU-07, CU-08) */
export const compatibilidadesService = {
  async listByProducto(idProducto) {
    const { rows } = await query(
      `SELECT c.id_compatibilidad, c.id_producto, c.id_vehiculo, c.observaciones,
              v.marca AS vehiculo_marca, v.modelo AS vehiculo_modelo, v.anio AS vehiculo_anio,
              v.version AS vehiculo_version, v.motorizacion AS vehiculo_motorizacion
       FROM compatibilidad c
       INNER JOIN vehiculo v ON c.id_vehiculo = v.id_vehiculo
       WHERE c.id_producto = $1
       ORDER BY v.marca ASC, v.modelo ASC, v.anio DESC`,
      [idProducto]
    );
    return rows;
  },

  async upsert({ id_producto, id_vehiculo, observaciones }) {
    const { rows } = await query(
      `INSERT INTO compatibilidad (id_producto, id_vehiculo, observaciones)
       VALUES ($1, $2, $3)
       ON CONFLICT (id_producto, id_vehiculo)
       DO UPDATE SET observaciones = EXCLUDED.observaciones
       RETURNING *`,
      [id_producto, id_vehiculo, observaciones]
    );
    return rows[0];
  },

  async remove(id) {
    const { rowCount } = await query('DELETE FROM compatibilidad WHERE id_compatibilidad = $1', [id]);
    if (rowCount === 0) {
      throw new AppError(404, 'Registro de compatibilidad no encontrado');
    }
    return { message: 'Compatibilidad eliminada.' };
  },
};
