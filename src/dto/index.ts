// Objetos de Transferencia de Datos (DTO) compartidos entre el frontend Vue y la API REST

export interface UsuarioDTO {
  id_usuario: number;
  nombre: string;
  apellido: string;
  username: string;
  id_rol: number;
  rol_nombre: string;
  rol_descripcion?: string;
  estado?: boolean;
}

export interface LoginRequestDTO {
  username: string;
  password: string;
}

export interface LoginResponseDTO {
  message: string;
  token: string;
  user: UsuarioDTO;
}

export interface RolDTO {
  id_rol: number;
  nombre: string;
  descripcion: string | null;
  estado: boolean;
}

export interface CategoriaDTO {
  id_categoria: number;
  nombre: string;
  descripcion: string | null;
  estado: boolean;
}

export interface MarcaDTO {
  id_marca: number;
  nombre: string;
  descripcion: string | null;
  estado: boolean;
}

export interface VehiculoDTO {
  id_vehiculo: number;
  marca: string;
  modelo: string;
  anio: number | null;
  version: string | null;
  motorizacion: string | null;
}

export interface CompatibilidadDTO {
  id_compatibilidad?: number;
  id_producto: number;
  id_vehiculo: number;
  observaciones: string | null;
  marca?: string;
  modelo?: string;
  anio?: number | null;
  version?: string | null;
  motorizacion?: string | null;
}

export interface ProductoDTO {
  id_producto: number;
  id_categoria: number;
  id_marca: number;
  codigo: string;
  codigo_barras: string | null;
  nombre: string;
  descripcion: string | null;
  precio_compra: number;
  precio_venta: number;
  stock_actual: number;
  stock_minimo: number;
  estado: boolean;
  categoria_nombre?: string;
  marca_nombre?: string;
  vehiculos_compatibles?: string | null;
  cantidad_compatibles?: number;
}

export interface MovimientoInventarioDTO {
  id_movimiento: number;
  id_producto: number;
  id_usuario: number;
  tipo_movimiento: 'ENTRADA' | 'SALIDA' | 'AJUSTE' | 'DEVOLUCION';
  cantidad: number;
  fecha: string;
  motivo: string | null;
  stock_anterior: number;
  stock_nuevo: number;
}

export interface ProveedorDTO {
  id_proveedor: number;
  nombre: string;
  nit: string | null;
  telefono: string | null;
  direccion: string | null;
  correo: string | null;
  estado: boolean;
}

export interface ClienteDTO {
  id_cliente: number;
  nombre: string;
  nit_ci: string | null;
  telefono: string | null;
  direccion: string | null;
  correo: string | null;
}

export interface VentaItemRequestDTO {
  id_producto: number;
  cantidad: number;
  precio_unitario?: number;
  descuento?: number;
}

export interface RegistrarVentaRequestDTO {
  id_cliente: number | null;
  id_metodo_pago: number;
  descuento: number;
  items: VentaItemRequestDTO[];
}
