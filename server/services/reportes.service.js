// ============================================================================
// SECCIÓN DEL MENÚ: REPORTES Y EXPORTACIÓN
// PANTALLA DEL FRONTEND: Generar y exportar reportes (/reportes -> ReportesView.vue)
// PESTAÑAS Y BOTONES: "Generar reporte de ventas", "Generar reporte de inventarios",
//                     "Generar reporte de flujo y rotación de productos", "Filtrar", "Actualizar", "Calcular"
// CAPA: Servicio -> consultas analíticas de ventas, valorización de inventario y rotación
// ============================================================================
import { query } from '../db.js';

/** Servicio de generación de reportes estadísticos (CU-26, CU-27, CU-28) */
export const reportesService = {
  async getVentas({ fecha_inicio, fecha_fin, id_usuario, id_cliente }) {
    let sql = `
      SELECT v.id_venta, v.fecha, v.total, v.descuento, v.estado,
             c.nombre AS cliente_nombre, c.nit_ci AS cliente_nit_ci,
             u.nombre AS vendedor_nombre, u.apellido AS vendedor_apellido,
             mp.nombre AS metodo_pago,
             (SELECT COUNT(*) FROM detalle_venta dv WHERE dv.id_venta = v.id_venta) AS items_vendidos
      FROM venta v
      LEFT JOIN cliente c ON v.id_cliente = c.id_cliente
      INNER JOIN usuario u ON v.id_usuario = u.id_usuario
      INNER JOIN metodo_pago mp ON v.id_metodo_pago = mp.id_metodo_pago
      WHERE 1=1
    `;
    const params = [];

    if (id_usuario) {
      params.push(id_usuario);
      sql += ` AND v.id_usuario = $${params.length}`;
    }
    if (id_cliente) {
      params.push(id_cliente);
      sql += ` AND v.id_cliente = $${params.length}`;
    }
    if (fecha_inicio) {
      params.push(`${fecha_inicio} 00:00:00`);
      sql += ` AND v.fecha >= $${params.length}`;
    }
    if (fecha_fin) {
      params.push(`${fecha_fin} 23:59:59`);
      sql += ` AND v.fecha <= $${params.length}`;
    }

    sql += ' ORDER BY v.fecha DESC';
    const { rows } = await query(sql, params);

    const registradas = rows.filter((r) => r.estado === 'REGISTRADA');
    const totalVentas = registradas.reduce((acc, curr) => acc + Number(curr.total), 0);
    const totalDescuentos = registradas.reduce((acc, curr) => acc + Number(curr.descuento), 0);

    return {
      resumen: {
        total_ingresos: totalVentas,
        total_descuentos: totalDescuentos,
        total_transacciones: rows.length,
        ventas_validas: registradas.length,
        ventas_anuladas: rows.filter((r) => r.estado === 'ANULADA').length,
      },
      ventas: rows,
    };
  },

  async getInventarios({ id_categoria, filtro_estado }) {
    let sql = `
      SELECT p.id_producto, p.codigo, p.codigo_barras, p.nombre, p.descripcion,
             p.precio_compra, p.precio_venta, p.stock_actual, p.stock_minimo, p.estado,
             c.nombre AS categoria_nombre, m.nombre AS marca_nombre,
             (p.stock_actual * p.precio_compra) AS valor_costo_total,
             (p.stock_actual * p.precio_venta) AS valor_venta_total,
             CASE
               WHEN p.stock_actual = 0 THEN 'Agotado'
               WHEN p.stock_actual <= p.stock_minimo THEN 'Bajo Mínimo'
               ELSE 'Normal'
             END AS estado_existencia
      FROM producto p
      INNER JOIN categoria c ON p.id_categoria = c.id_categoria
      INNER JOIN marca m ON p.id_marca = m.id_marca
      WHERE p.estado = true
    `;
    const params = [];

    if (id_categoria) {
      params.push(id_categoria);
      sql += ` AND p.id_categoria = $${params.length}`;
    }
    if (filtro_estado === 'bajo_minimo') {
      sql += ' AND p.stock_actual <= p.stock_minimo AND p.stock_actual > 0';
    } else if (filtro_estado === 'agotados') {
      sql += ' AND p.stock_actual = 0';
    }

    sql += ' ORDER BY p.stock_actual ASC, p.nombre ASC';
    const { rows } = await query(sql, params);

    const valorCostoTotal = rows.reduce((acc, curr) => acc + Number(curr.valor_costo_total), 0);
    const valorVentaTotal = rows.reduce((acc, curr) => acc + Number(curr.valor_venta_total), 0);
    const totalUnidades = rows.reduce((acc, curr) => acc + parseInt(curr.stock_actual, 10), 0);

    return {
      resumen: {
        total_items: rows.length,
        total_unidades_fisicas: totalUnidades,
        valor_total_costo: valorCostoTotal,
        valor_total_venta: valorVentaTotal,
        margen_estimado: valorVentaTotal - valorCostoTotal,
      },
      productos: rows,
    };
  },

  async getRotacion({ fecha_inicio, fecha_fin, limite }) {
    let dateFilter = '';
    const params = [];

    if (fecha_inicio) {
      params.push(`${fecha_inicio} 00:00:00`);
      dateFilter += ` AND v.fecha >= $${params.length}`;
    }
    if (fecha_fin) {
      params.push(`${fecha_fin} 23:59:59`);
      dateFilter += ` AND v.fecha <= $${params.length}`;
    }

    const baseSelect = `
      SELECT p.id_producto, p.codigo, p.nombre, c.nombre AS categoria, m.nombre AS marca,
             p.stock_actual, p.precio_venta,
             COALESCE(SUM(dv.cantidad), 0) AS unidades_vendidas,
             COALESCE(SUM(dv.subtotal), 0) AS ingresos_generados
      FROM producto p
      INNER JOIN categoria c ON p.id_categoria = c.id_categoria
      INNER JOIN marca m ON p.id_marca = m.id_marca
      LEFT JOIN detalle_venta dv ON p.id_producto = dv.id_producto
      LEFT JOIN venta v ON dv.id_venta = v.id_venta AND v.estado = 'REGISTRADA' ${dateFilter}
      WHERE p.estado = true
      GROUP BY p.id_producto, p.codigo, p.nombre, c.nombre, m.nombre, p.stock_actual, p.precio_venta
    `;

    params.push(limite);
    const limitParam = `$${params.length}`;

    const { rows: masVendidos } = await query(
      `${baseSelect} ORDER BY unidades_vendidas DESC, ingresos_generados DESC LIMIT ${limitParam}`,
      params
    );
    const { rows: menosVendidos } = await query(
      `${baseSelect} ORDER BY unidades_vendidas ASC, p.stock_actual DESC LIMIT ${limitParam}`,
      params
    );

    return {
      mas_vendidos: masVendidos,
      menos_vendidos: menosVendidos,
    };
  },
};
