// ============================================================================
// SECCIÓN DEL MENÚ: PROVEEDORES Y ABASTECIMIENTO
// PANTALLA DEL FRONTEND: Ingreso de mercadería (/compras -> ComprasView.vue)
// BOTONES: "Registrar ingreso de mercadería", "Ver Detalle", "+ Agregar fila", "Confirmar ingreso"
// CAPA: Servicio -> inserta compra/detalle_compra, suma stock_actual y registra ENTRADA en Kardex
// ============================================================================
import { pool, query } from '../db.js';
import { AppError } from '../utils/http.js';

/** Servicio de compras e ingreso de mercadería (CU-16) */
export const comprasService = {
  async list({ id_proveedor, fecha_inicio, fecha_fin }) {
    let sql = `
      SELECT c.id_compra, c.fecha, c.total, c.estado,
             p.nombre AS proveedor_nombre, p.nit AS proveedor_nit,
             u.nombre AS usuario_nombre, u.apellido AS usuario_apellido,
             (SELECT COUNT(*) FROM detalle_compra dc WHERE dc.id_compra = c.id_compra) AS items_count
      FROM compra c
      INNER JOIN proveedor p ON c.id_proveedor = p.id_proveedor
      INNER JOIN usuario u ON c.id_usuario = u.id_usuario
      WHERE 1=1
    `;
    const params = [];

    if (id_proveedor) {
      params.push(id_proveedor);
      sql += ` AND c.id_proveedor = $${params.length}`;
    }
    if (fecha_inicio) {
      params.push(`${fecha_inicio} 00:00:00`);
      sql += ` AND c.fecha >= $${params.length}`;
    }
    if (fecha_fin) {
      params.push(`${fecha_fin} 23:59:59`);
      sql += ` AND c.fecha <= $${params.length}`;
    }

    sql += ' ORDER BY c.fecha DESC, c.id_compra DESC';
    const { rows } = await query(sql, params);
    return rows;
  },

  async getById(id) {
    const { rows: compraRows } = await query(
      `SELECT c.*, p.nombre AS proveedor_nombre, p.nit AS proveedor_nit, p.telefono AS proveedor_telefono,
              u.nombre AS usuario_nombre, u.apellido AS usuario_apellido
       FROM compra c
       INNER JOIN proveedor p ON c.id_proveedor = p.id_proveedor
       INNER JOIN usuario u ON c.id_usuario = u.id_usuario
       WHERE c.id_compra = $1`,
      [id]
    );
    if (compraRows.length === 0) {
      throw new AppError(404, 'Compra no encontrada');
    }

    const { rows: items } = await query(
      `SELECT dc.*, prod.codigo AS producto_codigo, prod.nombre AS producto_nombre
       FROM detalle_compra dc
       INNER JOIN producto prod ON dc.id_producto = prod.id_producto
       WHERE dc.id_compra = $1`,
      [id]
    );

    return {
      ...compraRows[0],
      detalles: items,
    };
  },

  /**
   * Registra una compra de reposición en transacción ACID (CU-16):
   * 1) Crea cabecera en tabla compra y líneas en detalle_compra.
   * 2) Incrementa stock_actual y actualiza precio_compra de cada autoparte.
   * 3) Asienta automáticamente un movimiento tipo ENTRADA en el Kardex.
   */
  async registrar({ id_proveedor, total, items }, idUsuario) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const { rows: compraResult } = await client.query(
        `INSERT INTO compra (id_proveedor, id_usuario, total, estado)
         VALUES ($1, $2, $3, 'REGISTRADA')
         RETURNING *`,
        [id_proveedor, idUsuario, total]
      );
      const newCompra = compraResult[0];

      for (const item of items) {
        await client.query(
          `INSERT INTO detalle_compra (id_compra, id_producto, cantidad, costo_unitario, subtotal)
           VALUES ($1, $2, $3, $4, $5)`,
          [newCompra.id_compra, item.id_producto, item.cantidad, item.costo_unitario, item.subtotal]
        );

        const { rows: pRows } = await client.query(
          'SELECT id_producto, stock_actual, nombre FROM producto WHERE id_producto = $1 FOR UPDATE',
          [item.id_producto]
        );
        if (pRows.length === 0) {
          throw new AppError(404, `Producto ID ${item.id_producto} no existe.`);
        }

        const stockAnterior = pRows[0].stock_actual;
        const stockNuevo = stockAnterior + item.cantidad;

        await client.query(
          `UPDATE producto SET stock_actual = $1, precio_compra = $2 WHERE id_producto = $3`,
          [stockNuevo, item.costo_unitario, item.id_producto]
        );

        await client.query(
          `INSERT INTO movimiento_inventario
           (id_producto, id_usuario, tipo_movimiento, cantidad, motivo, stock_anterior, stock_nuevo)
           VALUES ($1, $2, 'ENTRADA', $3, $4, $5, $6)`,
          [
            item.id_producto,
            idUsuario,
            item.cantidad,
            `Reposición de mercadería - Compra #${newCompra.id_compra}`,
            stockAnterior,
            stockNuevo,
          ]
        );
      }

      await client.query('COMMIT');
      return {
        message: 'Ingreso de mercadería registrado con éxito.',
        compra: newCompra,
      };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  },
};
