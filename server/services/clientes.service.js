// ============================================================================
// SECCIÓN DEL MENÚ: CLIENTES
// PANTALLA DEL FRONTEND: Gestionar clientes (/clientes -> ClientesView.vue) y "+ Nuevo cliente" en Carrito
// BOTONES: "Registrar cliente", "+ Nuevo cliente", "Historial de compras", "Editar", "Guardar"
// CAPA: Servicio -> consultas SQL en tabla cliente e historial de ventas asociadas
// ============================================================================
import { query } from '../db.js';
import { AppError } from '../utils/http.js';

/** Servicio de gestión e historial de clientes (CU-17, CU-18, CU-19) */
export const clientesService = {
  async list({ search }) {
    let sql = 'SELECT * FROM cliente WHERE 1=1';
    const params = [];

    if (search) {
      params.push(`%${search}%`);
      sql += ` AND (
        LOWER(nombre) LIKE LOWER($${params.length}) OR
        LOWER(COALESCE(nit_ci, '')) LIKE LOWER($${params.length}) OR
        LOWER(COALESCE(telefono, '')) LIKE LOWER($${params.length})
      )`;
    }

    sql += ' ORDER BY id_cliente ASC';
    const { rows } = await query(sql, params);
    return rows;
  },

  async getByIdWithHistorial(id) {
    const { rows: clientRows } = await query('SELECT * FROM cliente WHERE id_cliente = $1', [id]);
    if (clientRows.length === 0) {
      throw new AppError(404, 'Cliente no encontrado');
    }

    const { rows: comprasCliente } = await query(
      `SELECT v.id_venta, v.fecha, v.total, v.descuento, v.estado,
              mp.nombre AS metodo_pago,
              u.nombre AS vendedor_nombre, u.apellido AS vendedor_apellido,
              (SELECT COUNT(*) FROM detalle_venta dv WHERE dv.id_venta = v.id_venta) AS total_items
       FROM venta v
       INNER JOIN metodo_pago mp ON v.id_metodo_pago = mp.id_metodo_pago
       INNER JOIN usuario u ON v.id_usuario = u.id_usuario
       WHERE v.id_cliente = $1
       ORDER BY v.fecha DESC`,
      [id]
    );

    return {
      cliente: clientRows[0],
      historial_compras: comprasCliente,
    };
  },

  async create({ nombre, nit_ci, telefono, direccion, correo }) {
    const { rows } = await query(
      `INSERT INTO cliente (nombre, nit_ci, telefono, direccion, correo)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [nombre, nit_ci, telefono, direccion, correo]
    );
    return rows[0];
  },

  async update(id, { nombre, nit_ci, telefono, direccion, correo }) {
    const { rows } = await query(
      `UPDATE cliente SET nombre = $1, nit_ci = $2, telefono = $3, direccion = $4, correo = $5
       WHERE id_cliente = $6 RETURNING *`,
      [nombre, nit_ci, telefono, direccion, correo, id]
    );
    if (rows.length === 0) {
      throw new AppError(404, 'Cliente no encontrado');
    }
    return rows[0];
  },
};
