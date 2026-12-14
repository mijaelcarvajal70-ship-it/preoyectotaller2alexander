import { pool } from './db.js';
import bcrypt from 'bcryptjs';

export async function runSeed() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // 1. Roles
    const { rows: existingRoles } = await client.query('SELECT count(*) FROM rol');
    if (parseInt(existingRoles[0].count) === 0) {
      console.log('Seeding roles...');
      await client.query(`
        INSERT INTO rol (id_rol, nombre, descripcion, estado) VALUES
        (1, 'Administrador', 'Control total de la tienda Autopartes El Javi, configuraciones, usuarios y reportes', true),
        (2, 'Vendedor', 'Atención en mostrador, ventas por catálogo y emisión de comprobantes', true),
        (3, 'Almacenero', 'Gestión de catálogo, almacén, compras e inventario físico', true)
        ON CONFLICT (id_rol) DO NOTHING;
      `);
      await client.query(`SELECT setval('rol_id_rol_seq', (SELECT MAX(id_rol) FROM rol));`);
    }

    // 2. Usuarios
    const { rows: existingUsers } = await client.query('SELECT count(*) FROM usuario');
    if (parseInt(existingUsers[0].count) === 0) {
      console.log('Seeding users...');
      const adminPass = await bcrypt.hash('admin', 10);
      const vendedorPass = await bcrypt.hash('vendedor123', 10);
      const almacenPass = await bcrypt.hash('almacen123', 10);

      await client.query(`
        INSERT INTO usuario (id_usuario, id_rol, nombre, apellido, username, password, estado) VALUES
        (1, 1, 'Javier', 'Almazan', 'admin', $1, true),
        (2, 2, 'Carlos', 'Rojas', 'vendedor', $2, true),
        (3, 3, 'Roberto', 'Gutiérrez', 'almacenero', $3, true)
        ON CONFLICT (username) DO NOTHING;
      `, [adminPass, vendedorPass, almacenPass]);
      await client.query(`SELECT setval('usuario_id_usuario_seq', (SELECT MAX(id_usuario) FROM usuario));`);
    }

    // 3. Metodos de pago
    const { rows: existingMetodos } = await client.query('SELECT count(*) FROM metodo_pago');
    if (parseInt(existingMetodos[0].count) === 0) {
      console.log('Seeding metodos de pago...');
      await client.query(`
        INSERT INTO metodo_pago (id_metodo_pago, nombre, descripcion, estado) VALUES
        (1, 'Efectivo', 'Pago en efectivo de mostrador en Bolivianos', true),
        (2, 'QR / Simple', 'Pago rápido mediante código QR interoperable', true),
        (3, 'Transferencia Bancaria', 'Transferencia directa a cuenta de la tienda', true),
        (4, 'Tarjeta de Débito/Crédito', 'Cobro POS tarjeta VISA/Mastercard', true)
        ON CONFLICT (id_metodo_pago) DO NOTHING;
      `);
      await client.query(`SELECT setval('metodo_pago_id_metodo_pago_seq', (SELECT MAX(id_metodo_pago) FROM metodo_pago));`);
    }

    // 4. Categorias
    const { rows: existingCategorias } = await client.query('SELECT count(*) FROM categoria');
    if (parseInt(existingCategorias[0].count) === 0) {
      console.log('Seeding categorias...');
      await client.query(`
        INSERT INTO categoria (id_categoria, nombre, descripcion, estado) VALUES
        (1, 'Frenos', 'Pastillas, discos, balatas, tambores y líquido de frenos', true),
        (2, 'Suspensión y Dirección', 'Amortiguadores, terminales, muñones, cremalleras y bujes', true),
        (3, 'Motor y Encendido', 'Bujías, bobinas, correas de distribución, pistones y empaques', true),
        (4, 'Filtros', 'Filtros de aceite, aire de motor, combustible y cabina', true),
        (5, 'Transmisión y Embrague', 'Discos de embrague, prensa, collarín y crucetas', true),
        (6, 'Sistema Eléctrico', 'Alternadores, motores de arranque, focos y fusibles', true)
        ON CONFLICT (id_categoria) DO NOTHING;
      `);
      await client.query(`SELECT setval('categoria_id_categoria_seq', (SELECT MAX(id_categoria) FROM categoria));`);
    }

    // 5. Marcas de repuestos
    const { rows: existingMarcas } = await client.query('SELECT count(*) FROM marca');
    if (parseInt(existingMarcas[0].count) === 0) {
      console.log('Seeding marcas...');
      await client.query(`
        INSERT INTO marca (id_marca, nombre, descripcion, estado) VALUES
        (1, 'Bosch', 'Repuestos y sistemas de encendido y frenado de procedencia alemana', true),
        (2, 'Brembo', 'Especialista de alto rendimiento en frenos y discos', true),
        (3, 'Denso', 'Equipo original japonés para encendido, sensores y filtros', true),
        (4, 'Monroe', 'Líder en amortiguadores y sistemas de suspensión', true),
        (5, 'Valeo', 'Fabricante premium de embragues e iluminación', true),
        (6, 'NGK', 'Bujías y cables de encendido de alta durabilidad', true),
        (7, 'Mann-Filter', 'Filtros de alta eficiencia para automoción', true)
        ON CONFLICT (id_marca) DO NOTHING;
      `);
      await client.query(`SELECT setval('marca_id_marca_seq', (SELECT MAX(id_marca) FROM marca));`);
    }

    // 6. Vehículos (para compatibilidad vehicular)
    const { rows: existingVehiculos } = await client.query('SELECT count(*) FROM vehiculo');
    if (parseInt(existingVehiculos[0].count) === 0) {
      console.log('Seeding vehiculos...');
      await client.query(`
        INSERT INTO vehiculo (id_vehiculo, marca, modelo, anio, version, motorizacion) VALUES
        (1, 'Toyota', 'Hilux', 2020, 'Doble Cabina 4x4', '2.8 Turbo Diesel (1GD)'),
        (2, 'Toyota', 'Corolla', 2018, 'GLI Sedán', '1.8 Dual VVT-i (2ZR)'),
        (3, 'Nissan', 'Frontier NP300', 2019, '4x4 Manual', '2.5 Diesel (YD25)'),
        (4, 'Suzuki', 'Grand Vitara', 2015, 'SZ 4x4', '2.4 Nafta (J24B)'),
        (5, 'Hyundai', 'Tucson', 2021, 'GLS 4x2', '2.0 MPI (Nu)'),
        (6, 'Chevrolet', 'Aveo', 2016, 'LT Sedán', '1.6 DOHC (F16D3)')
        ON CONFLICT (id_vehiculo) DO NOTHING;
      `);
      await client.query(`SELECT setval('vehiculo_id_vehiculo_seq', (SELECT MAX(id_vehiculo) FROM vehiculo));`);
    }

    // 7. Proveedores
    const { rows: existingProveedores } = await client.query('SELECT count(*) FROM proveedor');
    if (parseInt(existingProveedores[0].count) === 0) {
      console.log('Seeding proveedores...');
      await client.query(`
        INSERT INTO proveedor (id_proveedor, nombre, nit, telefono, direccion, correo, estado) VALUES
        (1, 'Distribuidora Japonesa S.R.L.', '1029384019', '78945612', 'Av. 6 de Agosto #1420', 'ventas@distrijaponesa.com', true),
        (2, 'Repuestos del Valle Mayoristas', '2039485011', '71234567', 'Calle Murillo #850', 'contacto@valleparts.com', true),
        (3, 'Importadora Global Autopartes', '3049586022', '76543210', 'Parque Industrial Lote 12', 'info@globalautopartes.com', true)
        ON CONFLICT (id_proveedor) DO NOTHING;
      `);
      await client.query(`SELECT setval('proveedor_id_proveedor_seq', (SELECT MAX(id_proveedor) FROM proveedor));`);
    }

    // 8. Clientes
    const { rows: existingClientes } = await client.query('SELECT count(*) FROM cliente');
    if (parseInt(existingClientes[0].count) === 0) {
      console.log('Seeding clientes...');
      await client.query(`
        INSERT INTO cliente (id_cliente, nombre, nit_ci, telefono, direccion, correo) VALUES
        (1, 'Cliente Mostrador / Sin Nombre', '0000000', '0000000', 'Tienda Mostrador', 'mostrador@autopartesjavi.com'),
        (2, 'Taller Mecánico El Tuercas', '4920192015', '71002233', 'Av. Las Américas esq. Sucre', 'eltuercas@gmail.com'),
        (3, 'Juan Carlos Pérez Ramos', '6839201', '72345678', 'Zona Central calle Potosí #302', 'juan.perez@hotmail.com'),
        (4, 'Transportes Andinos S.A.', '1009823028', '77889900', 'Carretera al Norte Km 5', 'logistica@transandinos.com')
        ON CONFLICT (id_cliente) DO NOTHING;
      `);
      await client.query(`SELECT setval('cliente_id_cliente_seq', (SELECT MAX(id_cliente) FROM cliente));`);
    }

    // 9. Productos
    const { rows: existingProductos } = await client.query('SELECT count(*) FROM producto');
    if (parseInt(existingProductos[0].count) === 0) {
      console.log('Seeding productos...');
      await client.query(`
        INSERT INTO producto (id_producto, id_categoria, id_marca, codigo, codigo_barras, nombre, descripcion, precio_compra, precio_venta, stock_actual, stock_minimo, estado) VALUES
        (1, 1, 1, 'PST-BOS-001', '7891234567890', 'Juego de Pastillas de Freno Delanteras Bosch', 'Pastillas semi-metálicas de alto frenado y bajo desgaste', 140.00, 220.00, 18, 5, true),
        (2, 1, 2, 'DSC-BRM-002', '7891234567891', 'Disco de Freno Ventilado Delantero Brembo', 'Disco con recubrimiento anticorrosión UV de alta disipación térmica', 210.00, 340.00, 12, 4, true),
        (3, 4, 7, 'FLT-MAN-003', '7891234567892', 'Filtro de Aceite Blindado Mann-Filter W712', 'Filtro de máxima retención de micropartículas para motor', 35.00, 65.00, 32, 10, true),
        (4, 4, 3, 'FLT-DEN-004', '7891234567893', 'Filtro de Aire Motor Denso Elemento', 'Filtro de aire de alto flujo y sellado hermético', 45.00, 85.00, 15, 6, true),
        (5, 3, 6, 'BUJ-NGK-005', '7891234567894', 'Bujía de Iridio NGK Laser Iridium (Juego x4)', 'Bujías de punta ultrafina de iridio para encendido eficiente', 110.00, 180.00, 25, 8, true),
        (6, 2, 4, 'AMO-MON-006', '7891234567895', 'Amortiguador Delantero a Gas Monroe OESpectrum', 'Amortiguador presurizado de respuesta rápida a baches', 280.00, 420.00, 8, 4, true),
        (7, 5, 5, 'EMB-VAL-007', '7891234567896', 'Kit de Embrague Completo Valeo (Prensa + Disco + Rodamiento)', 'Kit original para transmisión manual suave y duradera', 550.00, 850.00, 6, 2, true),
        (8, 4, 7, 'FLT-COM-008', '7891234567897', 'Filtro de Combustible Diésel con Trampa de Agua', 'Protección crítica para inyectores common rail', 75.00, 130.00, 3, 5, true)
        ON CONFLICT (id_producto) DO NOTHING;
      `);
      await client.query(`SELECT setval('producto_id_producto_seq', (SELECT MAX(id_producto) FROM producto));`);

      // Movimientos iniciales para Kardex
      await client.query(`
        INSERT INTO movimiento_inventario (id_producto, id_usuario, tipo_movimiento, cantidad, fecha, motivo, stock_anterior, stock_nuevo)
        VALUES
        (1, 1, 'ENTRADA', 18, NOW() - interval '2 days', 'Inventario inicial de apertura de tienda', 0, 18),
        (2, 1, 'ENTRADA', 12, NOW() - interval '2 days', 'Inventario inicial de apertura de tienda', 0, 12),
        (3, 1, 'ENTRADA', 32, NOW() - interval '2 days', 'Inventario inicial de apertura de tienda', 0, 32),
        (4, 1, 'ENTRADA', 15, NOW() - interval '2 days', 'Inventario inicial de apertura de tienda', 0, 15),
        (5, 1, 'ENTRADA', 25, NOW() - interval '2 days', 'Inventario inicial de apertura de tienda', 0, 25),
        (6, 1, 'ENTRADA', 8, NOW() - interval '2 days', 'Inventario inicial de apertura de tienda', 0, 8),
        (7, 1, 'ENTRADA', 6, NOW() - interval '2 days', 'Inventario inicial de apertura de tienda', 0, 6),
        (8, 1, 'ENTRADA', 3, NOW() - interval '2 days', 'Inventario inicial - Nivel bajo para prueba de alerta', 0, 3);
      `);
    }

    // 10. Compatibilidades (Autoparte <-> Vehículo)
    const { rows: existingCompat } = await client.query('SELECT count(*) FROM compatibilidad');
    if (parseInt(existingCompat[0].count) === 0) {
      console.log('Seeding compatibilidades vehiculares...');
      await client.query(`
        INSERT INTO compatibilidad (id_producto, id_vehiculo, observaciones) VALUES
        (1, 1, 'Compatible con eje delantero Toyota Hilux 2016-2022 motor 2.8 D-4D'),
        (1, 3, 'Compatible con mordaza delantera Nissan Frontier NP300'),
        (2, 1, 'Disco 318mm ventilado para Toyota Hilux Doble Cabina'),
        (3, 1, 'Filtro roscado tipo cartucho para Toyota Hilux 1GD'),
        (3, 2, 'Filtro aceite para Toyota Corolla 1.8 2ZR-FE'),
        (4, 2, 'Filtro de aire panel para caja filtro Corolla'),
        (5, 2, 'Bujías rosca larga para Corolla Dual VVT-i'),
        (5, 4, 'Bujías térmicas para Grand Vitara 2.4'),
        (5, 6, 'Bujías encendido rápido Aveo 1.6'),
        (6, 1, 'Amortiguador delantero reforzado para Toyota Hilux'),
        (6, 5, 'Amortiguador gas delantero Hyundai Tucson'),
        (7, 1, 'Kit de embrague 275mm 21 estrías para Hilux 2.8'),
        (8, 1, 'Filtro de combustible decantador diésel Hilux'),
        (8, 3, 'Filtro combustible Frontier NP300 diésel')
        ON CONFLICT (id_producto, id_vehiculo) DO NOTHING;
      `);
    }

    // 11. Asociación Autoparte - Proveedor (CU-15, RF-15)
    await client.query(`
      CREATE TABLE IF NOT EXISTS producto_proveedor (
        id_producto_proveedor SERIAL PRIMARY KEY,
        id_producto INTEGER NOT NULL REFERENCES producto(id_producto) ON DELETE CASCADE,
        id_proveedor INTEGER NOT NULL REFERENCES proveedor(id_proveedor) ON DELETE CASCADE,
        precio_referencial NUMERIC(10, 2) NOT NULL DEFAULT 0,
        observaciones VARCHAR(255),
        CONSTRAINT uq_producto_proveedor UNIQUE (id_producto, id_proveedor)
      );
    `);

    const { rows: existingProdProv } = await client.query('SELECT count(*) FROM producto_proveedor');
    if (parseInt(existingProdProv[0].count) === 0) {
      console.log('Seeding producto_proveedor (CU-15)...');
      await client.query(`
        INSERT INTO producto_proveedor (id_producto, id_proveedor, precio_referencial, observaciones) VALUES
        (1, 1, 140.00, 'Entrega inmediata en 24h'),
        (2, 1, 210.00, 'Importación directa'),
        (3, 2, 35.00, 'Descuento por caja de 12 unidades'),
        (4, 1, 45.00, 'Stock permanente'),
        (5, 3, 110.00, 'Juego x4 unidades'),
        (6, 2, 280.00, 'Garantía de fábrica 1 año'),
        (7, 3, 550.00, 'Kit original sellado'),
        (8, 1, 75.00, 'Prioridad de reposición')
        ON CONFLICT (id_producto, id_proveedor) DO NOTHING;
      `);
    }

    await client.query('COMMIT');
    console.log('Database seeding successfully finished!');
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error during database seed:', error);
    throw error;
  } finally {
    client.release();
  }
}

// If run directly
if (process.argv[1] && process.argv[1].endsWith('seed.js')) {
  runSeed().then(() => process.exit(0)).catch(() => process.exit(1));
}
