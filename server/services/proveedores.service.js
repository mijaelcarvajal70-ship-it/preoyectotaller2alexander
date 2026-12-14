// ============================================================================
// SECCIÓN DEL MENÚ: PROVEEDORES Y ABASTECIMIENTO
// PANTALLA DEL FRONTEND: Proveedores y autopartes (/proveedores -> ProveedoresView.vue)
// PESTAÑAS Y BOTONES: "Registrar proveedor", "Gestionar proveedores", "Asociar autopartes a proveedores",
//                     "Editar", "Desactivar"/"Activar", "Asociar", "Quitar", "Guardar"
// CAPA: Servicio -> consultas SQL en tablas proveedor y producto_proveedor
// ============================================================================
import { query } from '../db.js';
import { AppError } from '../utils/http.js';

/** Servicio de gestión de proveedores y catálogo de abastecimiento (CU-14, CU-15) */
export const proveedoresService = {
  async list({ todos = false } = {}) {
    let sql = 'SELECT * FROM proveedor';
    if (!todos) {
      sql += ' WHERE estado = true';
    }
    sql += ' ORDER BY nombre ASC';
    const { rows } = await query(sql);
    return rows;
  },

  async create({ nombre, nit, telefono, direccion, correo }) {
    const { rows } = await query(
      `INSERT INTO proveedor (nombre, nit, telefono, direccion, correo, estado)
       VALUES ($1, $2, $3, $4, $5, true) RETURNING *`,
      [nombre, nit, telefono, direccion, correo]
    );
    return rows[0];
  },

  async update(id, { nombre, nit, telefono, direccion, correo }) {
    const { rows } = await query(
      `UPDATE proveedor SET nombre = $1, nit = $2, telefono = $3, direccion = $4, correo = $5
       WHERE id_proveedor = $6 RETURNING *`,
      [nombre, nit, telefono, direccion, correo, id]
    );
    if (rows.length === 0) {
      throw new AppError(404, 'Proveedor no encontrado');
    }
    return rows[0];
  },

  async toggleEstado(id) {
    const { rows } = await query(
      'UPDATE proveedor SET estado = NOT estado WHERE id_proveedor = $1 RETURNING *',
      [id]
    );
    if (rows.length === 0) {
      throw new AppError(404, 'Proveedor no encontrado');
    }
    return rows[0];
  },

  async listProductosAsociados({ id_proveedor, id_producto }) {
    let sql = `
      SELECT pp.id_producto_proveedor, pp.id_producto, pp.id_proveedor, pp.precio_referencial, pp.observaciones,
             p.codigo AS producto_codigo, p.nombre AS producto_nombre, p.stock_actual, p.precio_venta,
             prov.nombre AS proveedor_nombre, prov.nit AS proveedor_nit
      FROM producto_proveedor pp
      INNER JOIN producto p ON pp.id_producto = p.id_producto
      INNER JOIN proveedor prov ON pp.id_proveedor = prov.id_proveedor
      WHERE 1=1
    `;
    const params = [];

    if (id_proveedor) {
      params.push(id_proveedor);
      sql += ` AND pp.id_proveedor = $${params.length}`;
    }
    if (id_producto) {
      params.push(id_producto);
      sql += ` AND pp.id_producto = $${params.length}`;
    }

    sql += ' ORDER BY prov.nombre ASC, p.nombre ASC';
    const { rows } = await query(sql, params);
    return rows;
  },

  async upsertProductoAsociado({ id_producto, id_proveedor, precio_referencial, observaciones }) {
    const { rows } = await query(
      `INSERT INTO producto_proveedor (id_producto, id_proveedor, precio_referencial, observaciones)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (id_producto, id_proveedor)
       DO UPDATE SET precio_referencial = EXCLUDED.precio_referencial, observaciones = EXCLUDED.observaciones
       RETURNING *`,
      [id_producto, id_proveedor, precio_referencial, observaciones]
    );
    return rows[0];
  },

  async removeProductoAsociado(id) {
    const { rowCount } = await query('DELETE FROM producto_proveedor WHERE id_producto_proveedor = $1', [id]);
    if (rowCount === 0) {
      throw new AppError(404, 'Asociación no encontrada');
    }
    return { message: 'Asociación eliminada correctamente.' };
  },
};
