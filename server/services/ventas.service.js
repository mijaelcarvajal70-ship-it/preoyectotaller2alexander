// ============================================================================
// SECCIÓN DEL MENÚ: VENTAS, FACTURACIÓN Y CAJA
// PANTALLAS DEL FRONTEND:
//   - Carrito y registrar venta (/punto-venta -> PuntoVentaView.vue)
//   - Historial de transacciones (/ventas -> VentasHistorialView.vue)
// BOTONES: "Registrar venta y emitir recibo", "Emitir recibo", "Anular venta" -> "Confirmar anulación"
// CAPA: Servicio -> transacciones ACID en venta, detalle_venta, producto, metodo_pago y Kardex
// ============================================================================
import { pool, query } from '../db.js';
import { AppError } from '../utils/http.js';
import { toComprobanteVentaDTO } from '../dto/ventas.dto.js';

/** Servicio de métodos de pago habilitados */
export const metodosPagoService = {
  async listActivos() {
    const { rows } = await query('SELECT * FROM metodo_pago WHERE estado = true ORDER BY id_metodo_pago ASC');
    return rows;
  },
};

/** Servicio transaccional de ventas, comprobantes y anulaciones (CU-21, CU-22, CU-23, CU-24) */
export const ventasService = {
  async list({ id_venta, id_cliente, id_usuario, estado, fecha_inicio, fecha_fin }) {
    let sql = `
      SELECT v.id_venta, v.fecha, v.total, v.descuento, v.estado,
             c.nombre AS cliente_nombre, c.nit_ci AS cliente_nit_ci,
             u.nombre AS vendedor_nombre, u.apellido AS vendedor_apellido,
             mp.nombre AS metodo_pago_nombre,
             (SELECT COUNT(*) FROM detalle_venta dv WHERE dv.id_venta = v.id_venta) AS total_items
      FROM venta v
      LEFT JOIN cliente c ON v.id_cliente = c.id_cliente
      INNER JOIN usuario u ON v.id_usuario = u.id_usuario
      INNER JOIN metodo_pago mp ON v.id_metodo_pago = mp.id_metodo_pago
      WHERE 1=1
    `;
    const params = [];

    if (id_venta) {
      params.push(id_venta);
      sql += ` AND v.id_venta = $${params.length}`;
    }
    if (id_cliente) {
      params.push(id_cliente);
      sql += ` AND v.id_cliente = $${params.length}`;
    }
    if (id_usuario) {
      params.push(id_usuario);
      sql += ` AND v.id_usuario = $${params.length}`;
    }
    if (estado) {
      params.push(estado);
      sql += ` AND v.estado = $${params.length}`;
    }
    if (fecha_inicio) {
      params.push(`${fecha_inicio} 00:00:00`);
      sql += ` AND v.fecha >= $${params.length}`;
    }
    if (fecha_fin) {
      params.push(`${fecha_fin} 23:59:59`);
      sql += ` AND v.fecha <= $${params.length}`;
    }

    sql += ' ORDER BY v.fecha DESC, v.id_venta DESC';
    const { rows } = await query(sql, params);
    return rows;
  },

  async getComprobanteById(id) {
    const { rows: vRows } = await query(
      `SELECT v.*,
              c.nombre AS cliente_nombre, c.nit_ci AS cliente_nit_ci, c.telefono AS cliente_telefono, c.direccion AS cliente_direccion,
              u.nombre AS vendedor_nombre, u.apellido AS vendedor_apellido,
              mp.nombre AS metodo_pago_nombre
       FROM venta v
       LEFT JOIN cliente c ON v.id_cliente = c.id_cliente
       INNER JOIN usuario u ON v.id_usuario = u.id_usuario
       INNER JOIN metodo_pago mp ON v.id_metodo_pago = mp.id_metodo_pago
       WHERE v.id_venta = $1`,
      [id]
    );
    if (vRows.length === 0) {
      throw new AppError(404, 'Venta no encontrada');
    }

    const { rows: items } = await query(
      `SELECT dv.*, prod.codigo AS producto_codigo, prod.nombre AS producto_nombre,
              cat.nombre AS categoria_nombre, m.nombre AS marca_nombre
       FROM detalle_venta dv
       INNER JOIN producto prod ON dv.id_producto = prod.id_producto
       INNER JOIN categoria cat ON prod.id_categoria = cat.id_categoria
       INNER JOIN marca m ON prod.id_marca = m.id_marca
       WHERE dv.id_venta = $1
       ORDER BY dv.id_detalle_venta ASC`,
      [id]
    );

    return toComprobanteVentaDTO(vRows[0], items);
  },

  /**
   * Registra una venta en mostrador dentro de una transacción ACID (CU-21, RNF-09):
   * 1) Bloquea filas de producto con FOR UPDATE y valida stock disponible.
   * 2) Valida descuentos por producto y descuento global.
   * 3) Inserta cabecera en tabla venta y líneas en detalle_venta.
   * 4) Descuenta stock_actual y registra SALIDA en movimiento_inventario (Kardex).
   */
  async registrar({ id_cliente, id_metodo_pago, descuento, items }, idUsuario) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      let subtotalGeneral = 0;
      const processedItems = [];

      // Bloque 1: Verificar existencias y bloquear filas para evitar ventas simultáneas sin stock
      for (const item of items) {
        const { rows: prodRows } = await client.query(
          'SELECT id_producto, nombre, codigo, precio_venta, stock_actual FROM producto WHERE id_producto = $1 FOR UPDATE',
          [item.id_producto]
        );
        if (prodRows.length === 0) {
          throw new AppError(404, `El producto ID ${item.id_producto} no fue encontrado.`);
        }

        const prod = prodRows[0];
        if (prod.stock_actual < item.cantidad) {
          throw new AppError(
            400,
            `Stock insuficiente para "${prod.nombre}" (Código: ${prod.codigo}). Disponible: ${prod.stock_actual}, solicitado: ${item.cantidad}`
          );
        }

        const unitPrice = Number(prod.precio_venta);
        const lineBruto = item.cantidad * unitPrice;
        if (item.descuento > lineBruto) {
          throw new AppError(
            400,
            `El descuento para "${prod.nombre}" (Bs ${item.descuento.toFixed(2)}) no puede superar su subtotal (Bs ${lineBruto.toFixed(2)}).`
          );
        }

        const itemSubtotal = lineBruto - item.descuento;
        subtotalGeneral += itemSubtotal;

        processedItems.push({
          id_producto: prod.id_producto,
          stock_anterior: prod.stock_actual,
          cantidad: item.cantidad,
          precio_unitario: unitPrice,
          descuento: item.descuento,
          subtotal: itemSubtotal,
        });
      }

      // Bloque 2: Verificar que el descuento global no supere el subtotal de la venta
      if (descuento > subtotalGeneral) {
        throw new AppError(
          400,
          `El descuento general (Bs ${descuento.toFixed(2)}) no puede superar el subtotal de la venta (Bs ${subtotalGeneral.toFixed(2)}).`
        );
      }

      const totalVenta = Number((subtotalGeneral - descuento).toFixed(2));

      // Bloque 3: Insertar la cabecera de venta en estado REGISTRADA
      const { rows: vResult } = await client.query(
        `INSERT INTO venta (id_cliente, id_usuario, id_metodo_pago, total, descuento, estado)
         VALUES ($1, $2, $3, $4, $5, 'REGISTRADA')
         RETURNING *`,
        [id_cliente, idUsuario, id_metodo_pago, totalVenta, descuento]
      );
      const newVenta = vResult[0];

      // Bloque 4: Insertar detalles, descontar stock y registrar salida automática en el Kardex
      for (const item of processedItems) {
        await client.query(
          `INSERT INTO detalle_venta (id_venta, id_producto, cantidad, precio_unitario, descuento, subtotal)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [newVenta.id_venta, item.id_producto, item.cantidad, item.precio_unitario, item.descuento, item.subtotal]
        );

        const stockNuevo = item.stock_anterior - item.cantidad;
        await client.query('UPDATE producto SET stock_actual = $1 WHERE id_producto = $2', [stockNuevo, item.id_producto]);

        await client.query(
          `INSERT INTO movimiento_inventario
           (id_producto, id_usuario, tipo_movimiento, cantidad, motivo, stock_anterior, stock_nuevo)
           VALUES ($1, $2, 'SALIDA', $3, $4, $5, $6)`,
          [
            item.id_producto,
            idUsuario,
            item.cantidad,
            `Venta en mostrador #${newVenta.id_venta}`,
            item.stock_anterior,
            stockNuevo,
          ]
        );
      }

      await client.query('COMMIT');
      return {
        message: 'Venta registrada con éxito.',
        id_venta: newVenta.id_venta,
        numero_comprobante: `VTA-${String(newVenta.id_venta).padStart(6, '0')}`,
        total: totalVenta,
      };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  },

  /**
   * Anula una venta existente (CU-24, solo Administrador):
   * - Evita doble anulación bloqueando la fila de venta.
   * - Devuelve todas las cantidades vendidas al stock_actual del producto.
   * - Asienta el ingreso de retorno en el Kardex con el motivo obligatorio.
   */
  async anular(id, { motivo }, idUsuario) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const { rows: vRows } = await client.query(
        'SELECT id_venta, estado, total FROM venta WHERE id_venta = $1 FOR UPDATE',
        [id]
      );
      if (vRows.length === 0) {
        throw new AppError(404, 'Venta no encontrada');
      }
      if (vRows[0].estado === 'ANULADA') {
        throw new AppError(400, 'Esta venta ya se encuentra anulada.');
      }

      const { rows: items } = await client.query(
        'SELECT id_producto, cantidad FROM detalle_venta WHERE id_venta = $1',
        [id]
      );

      for (const item of items) {
        const { rows: pRows } = await client.query(
          'SELECT id_producto, stock_actual FROM producto WHERE id_producto = $1 FOR UPDATE',
          [item.id_producto]
        );
        if (pRows.length > 0) {
          const stockAnterior = pRows[0].stock_actual;
          const stockNuevo = stockAnterior + item.cantidad;

          await client.query('UPDATE producto SET stock_actual = $1 WHERE id_producto = $2', [stockNuevo, item.id_producto]);

          await client.query(
            `INSERT INTO movimiento_inventario
             (id_producto, id_usuario, tipo_movimiento, cantidad, motivo, stock_anterior, stock_nuevo)
             VALUES ($1, $2, 'ENTRADA', $3, $4, $5, $6)`,
            [item.id_producto, idUsuario, item.cantidad, `Anulación de Venta #${id}: ${motivo}`, stockAnterior, stockNuevo]
          );
        }
      }

      await client.query("UPDATE venta SET estado = 'ANULADA' WHERE id_venta = $1", [id]);

      await client.query('COMMIT');
      return { message: `Venta #${id} anulada correctamente y productos devueltos al stock.` };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  },
};
