<script setup lang="ts">

// SECCIÓN DEL MENÚ: VENTAS, FACTURACIÓN Y CAJA
// PANTALLA: Carrito y registrar venta (/punto-venta)
// BOTONES: "Añadir", "Vaciar", "+ Nuevo cliente", "-", "+", "Quitar",
//          "Registrar venta y emitir recibo", "Guardar", "Cancelar"
// CONEXIÓN BACKEND:
//   - server/routes/ventas.routes.js -> POST /api/ventas y GET /api/metodos-pago
//   - server/routes/productos.routes.js -> GET /api/productos y /buscar-compatibilidad
//   - server/routes/clientes.routes.js -> GET /api/clientes y POST /api/clientes

import { ref, onMounted, computed } from 'vue';
import { api } from '@/services/api';
import { useAuthStore } from '@/stores/auth';
import ReciboVentaModal from '@/components/ReciboVentaModal.vue';
import { ShoppingCart, Plus, Search, Printer } from '@lucide/vue';

const authStore = useAuthStore();

const productos = ref<any[]>([]);
const clientes = ref<any[]>([]);
const metodosPago = ref<any[]>([]);
const loading = ref(false);

const searchTexto = ref('');
const vehiculoMarca = ref('');
const vehiculoModelo = ref('');
const vehiculoAnio = ref('');

interface CartItem {
  id_producto: number;
  codigo: string;
  nombre: string;
  precio_unitario: number;
  stock_actual: number;
  cantidad: number;
  descuento: number;
  subtotal: number;
}
const carrito = ref<CartItem[]>([]);

const selectedClienteId = ref<any>('1');
const selectedMetodoPagoId = ref<any>('1');
const descuentoGlobal = ref(0);
const montoRecibido = ref<number | null>(null);

const showReciboModal = ref(false);
const ventaCompletada = ref<any>(null);

const showQuickClienteModal = ref(false);
const quickCliente = ref({
  nombre: '',
  nit_ci: '',
  telefono: '',
});

const subtotalCarrito = computed(() => {
  return carrito.value.reduce((acc, item) => acc + (item.cantidad * item.precio_unitario - item.descuento), 0);
});

const totalFinal = computed(() => {
  const total = subtotalCarrito.value - (Number(descuentoGlobal.value) || 0);
  return total > 0 ? total : 0;
});

const cambio = computed(() => {
  if (!montoRecibido.value || montoRecibido.value < totalFinal.value) return 0;
  return montoRecibido.value - totalFinal.value;
});

async function loadInitialData() {
  loading.value = true;
  try {
    const [prodRes, cliRes, mpRes] = await Promise.all([
      api.get('/productos'),
      api.get('/clientes'),
      api.get('/metodos-pago'),
    ]);
    productos.value = prodRes.data;
    clientes.value = cliRes.data;
    metodosPago.value = mpRes.data;

    if (metodosPago.value.length > 0) {
      selectedMetodoPagoId.value = metodosPago.value[0].id_metodo_pago;
    }
    if (clientes.value.length > 0) {
      selectedClienteId.value = clientes.value[0].id_cliente;
    }
  } catch (error) {
    console.error('Error cargando datos para ventas:', error);
  } finally {
    loading.value = false;
  }
}

async function searchProductos() {
  try {
    if (vehiculoMarca.value || vehiculoModelo.value || vehiculoAnio.value) {
      const res = await api.get('/productos/buscar-compatibilidad', {
        params: {
          vehiculo_marca: vehiculoMarca.value,
          vehiculo_modelo: vehiculoModelo.value,
          vehiculo_anio: vehiculoAnio.value,
          q: searchTexto.value,
        },
      });
      productos.value = res.data;
    } else {
      const res = await api.get('/productos', {
        params: { search: searchTexto.value },
      });
      productos.value = res.data;
    }
  } catch (error) {
    console.error('Error buscando productos:', error);
  }
}

// [PANTALLA: Carrito y registrar venta] BOTÓN: "Añadir" -> agrega producto al carrito validando stock
function addToCart(prod: any) {
  if (prod.stock_actual <= 0) {
    alert(`Sin stock disponible para "${prod.nombre}".`);
    return;
  }

  const existing = carrito.value.find((i) => i.id_producto === prod.id_producto);
  if (existing) {
    if (existing.cantidad + 1 > prod.stock_actual) {
      alert(`Stock máximo disponible: ${prod.stock_actual} un.`);
      return;
    }
    existing.cantidad += 1;
    existing.subtotal = existing.cantidad * existing.precio_unitario - existing.descuento;
  } else {
    carrito.value.push({
      id_producto: prod.id_producto,
      codigo: prod.codigo,
      nombre: prod.nombre,
      precio_unitario: Number(prod.precio_venta),
      stock_actual: prod.stock_actual,
      cantidad: 1,
      descuento: 0,
      subtotal: Number(prod.precio_venta),
    });
  }
}

function updateQuantity(item: CartItem, delta: number) {
  const newQty = item.cantidad + delta;
  if (newQty <= 0) {
    removeFromCart(item.id_producto);
    return;
  }
  if (newQty > item.stock_actual) {
    alert(`Stock insuficiente. Disponible: ${item.stock_actual} un.`);
    return;
  }
  item.cantidad = newQty;
  item.subtotal = item.cantidad * item.precio_unitario - item.descuento;
}

function onQuantityInput(item: CartItem) {
  if (item.cantidad < 1) item.cantidad = 1;
  if (item.cantidad > item.stock_actual) {
    alert(`Stock insuficiente. Ajustado a ${item.stock_actual}.`);
    item.cantidad = item.stock_actual;
  }
  item.subtotal = item.cantidad * item.precio_unitario - item.descuento;
}

// [PANTALLA: Carrito y registrar venta] BOTÓN: "Quitar" -> elimina producto del carrito
function removeFromCart(id_producto: number) {
  carrito.value = carrito.value.filter((i) => i.id_producto !== id_producto);
}

// [PANTALLA: Carrito y registrar venta] BOTÓN: "Vaciar" -> limpia todo el carrito
function clearCart() {
  if (carrito.value.length === 0) return;
  if (confirm('¿Vaciar carrito de compras?')) {
    carrito.value = [];
  }
}

// [PANTALLA: Carrito y registrar venta] BOTÓN: "Registrar venta y emitir recibo" -> POST /api/ventas
async function registrarVenta() {
  if (carrito.value.length === 0) {
    alert('El carrito está vacío.');
    return;
  }

  const descGlobalVal = Number(descuentoGlobal.value) || 0;
  if (descGlobalVal < 0) {
    alert('El descuento global no puede ser negativo.');
    return;
  }
  if (descGlobalVal > subtotalCarrito.value) {
    alert('El descuento global no puede superar el subtotal de la venta.');
    return;
  }

  if (
    Number(selectedMetodoPagoId.value) === 1 &&
    montoRecibido.value !== null &&
    (montoRecibido.value as any) !== '' &&
    Number(montoRecibido.value) < totalFinal.value
  ) {
    alert(`El efectivo recibido (Bs ${Number(montoRecibido.value).toFixed(2)}) es menor al total a pagar (Bs ${totalFinal.value.toFixed(2)}).`);
    return;
  }

  try {
    const payload = {
      id_cliente: selectedClienteId.value ? parseInt(selectedClienteId.value) : null,
      id_metodo_pago: parseInt(selectedMetodoPagoId.value),
      descuento: Number(descuentoGlobal.value) || 0,
      items: carrito.value.map((i) => ({
        id_producto: i.id_producto,
        cantidad: i.cantidad,
        precio_unitario: i.precio_unitario,
        descuento: i.descuento,
      })),
    };

    const res = await api.post('/ventas', payload);
    const idVenta = res.data.id_venta;

    const vRes = await api.get(`/ventas/${idVenta}`);
    ventaCompletada.value = vRes.data;
    showReciboModal.value = true;

    carrito.value = [];
    descuentoGlobal.value = 0;
    montoRecibido.value = null;
    await searchProductos();
  } catch (error: any) {
    alert(error.response?.data?.error || 'Error al registrar venta');
  }
}

// [PANTALLA: Carrito y registrar venta] BOTÓN: "Guardar" (modal "+ Nuevo cliente") -> POST /api/clientes
async function saveQuickCliente() {
  if (!quickCliente.value.nombre.trim()) {
    alert('Ingrese el nombre del cliente');
    return;
  }
  try {
    const res = await api.post('/clientes', quickCliente.value);
    clientes.value.push(res.data);
    selectedClienteId.value = res.data.id_cliente;
    showQuickClienteModal.value = false;
    quickCliente.value = { nombre: '', nit_ci: '', telefono: '' };
  } catch (error: any) {
    alert(error.response?.data?.error || 'Error al crear cliente');
  }
}

onMounted(() => {
  loadInitialData();
});
</script>

<template>
  <div class="page-container">
    <!-- Cabecera del módulo Punto de Venta (POS): título y vendedor que atiende la sesión -->
    <div class="page-header">
      <div>
        <h2 class="page-title">Registrar venta</h2>
        <p class="subtitle">Buscar repuestos por compatibilidad, gestionar carrito de compras y emitir recibo</p>
      </div>
      <div style="font-size: 0.84rem; color: #475569; font-weight: 600;">
        Atendido por: {{ authStore.userName }}
      </div>
    </div>

    <!-- Distribución en 2 columnas: Izquierda (buscador y catálogo) | Derecha (carrito y cobro) -->
    <div class="grid" style="grid-template-columns: 1fr 410px; gap: 1.25rem; align-items: flex-start;">
      <!-- Columna izquierda: Búsqueda de repuestos y lista de existencias disponibles -->
      <div>
        <!-- Recuadro superior izquierdo: Filtros para buscar repuestos por compatibilidad (Marca, Modelo, Año) o Código -->
        <div class="card" style="margin-bottom: 1rem;">
          <div class="card-header" style="background-color: #f8fafc; padding: 0.65rem 1rem;">
            <span class="card-title" style="font-size: 0.88rem;">
              <Search :size="15" />
              <span>Buscar repuestos por compatibilidad</span>
            </span>
          </div>
          <div class="card-body" style="padding: 0.85rem 1rem;">
            <div class="grid grid-cols-4" style="gap: 0.55rem;">
              <input
                v-model="vehiculoMarca"
                type="text"
                class="form-control"
                placeholder="Marca (Ej: Toyota)"
                @input="searchProductos"
              />
              <input
                v-model="vehiculoModelo"
                type="text"
                class="form-control"
                placeholder="Modelo (Ej: Hilux)"
                @input="searchProductos"
              />
              <input
                v-model="vehiculoAnio"
                type="number"
                class="form-control"
                placeholder="Año (Ej: 2020)"
                @input="searchProductos"
              />
              <input
                v-model="searchTexto"
                type="text"
                class="form-control"
                placeholder="Código o nombre..."
                @input="searchProductos"
              />
            </div>
          </div>
        </div>

        <!-- Recuadro inferior izquierdo: Tabla de existencias en tiempo real para añadir productos al carrito -->
        <div class="card">
          <div class="card-header" style="padding: 0.75rem 1rem;">
            <h4 class="card-title" style="font-size: 0.92rem;">
              Consultar existencias en tiempo real ({{ productos.length }})
            </h4>
          </div>
          <div class="card-body" style="padding: 0; max-height: 540px; overflow-y: auto;">
            <div class="table-container">
              <table class="table">
                <thead>
                  <tr>
                    <th>Código</th>
                    <th>Autoparte y Compatibilidad</th>
                    <th>Stock</th>
                    <th>Precio</th>
                    <th>Agregar</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-if="productos.length === 0">
                    <td colspan="5" style="text-align: center; padding: 2rem; color: #64748b;">
                      No se encontraron repuestos.
                    </td>
                  </tr>
                  <tr v-for="p in productos" :key="p.id_producto">
                    <td><strong>{{ p.codigo }}</strong></td>
                    <td>
                      <strong>{{ p.nombre }}</strong>
                      <div v-if="p.vehiculos_compatibles" style="font-size: 0.72rem; color: #0369a1;">
                        {{ p.vehiculos_compatibles }}
                      </div>
                    </td>
                    <td>
                      <span
                        class="badge"
                        :class="p.stock_actual === 0 ? 'badge-danger' : (p.stock_actual <= p.stock_minimo ? 'badge-warning' : 'badge-success')"
                      >
                        {{ p.stock_actual }} un.
                      </span>
                    </td>
                    <td><strong style="color: #0284c7;">Bs {{ Number(p.precio_venta).toFixed(2) }}</strong></td>
                    <td>
                      <!-- BOTÓN: "Añadir" (agrega repuesto al carrito) -->
                      <button class="btn btn-sm btn-primary" :disabled="p.stock_actual <= 0" @click="addToCart(p)">
                        <Plus :size="13" /> Añadir
                      </button>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      <!-- Recuadro derecho: Carrito de compras, selección de cliente, pago, cálculo de cambio y confirmación (CU-20, CU-21) -->
      <div class="card" style="box-shadow: var(--shadow-md); position: sticky; top: 74px;">
        <!-- Cabecera oscura del carrito: contador de productos y botón Vaciar -->
        <div class="card-header" style="background-color: #0f172a; color: #ffffff;">
          <h4 class="card-title" style="color: #ffffff; font-size: 0.95rem;">
            <ShoppingCart :size="17" />
            <span>Gestionar carrito de compras ({{ carrito.length }})</span>
          </h4>
          <!-- BOTÓN: "Vaciar" (carrito) -->
          <button
            v-if="carrito.length > 0"
            class="btn btn-sm btn-outline"
            style="background: transparent; color: #fca5a5; border-color: #fca5a5;"
            @click="clearCart"
          >
            Vaciar
          </button>
        </div>

        <div class="card-body" style="padding: 1rem;">
          <!-- Bloque selector de cliente + botón rápido "+ Nuevo cliente" -->
          <div class="form-group" style="margin-bottom: 0.75rem;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.2rem;">
              <label class="form-label" style="margin-bottom: 0;">Cliente:</label>
              <!-- BOTÓN: "+ Nuevo cliente" -->
              <button type="button" class="btn btn-sm btn-outline" style="padding: 0.15rem 0.5rem; font-size: 0.72rem;" @click="showQuickClienteModal = true">
                + Nuevo cliente
              </button>
            </div>
            <select v-model="selectedClienteId" class="form-select">
              <option v-for="c in clientes" :key="c.id_cliente" :value="c.id_cliente">
                {{ c.nombre }} {{ c.nit_ci ? `(${c.nit_ci})` : '' }}
              </option>
            </select>
          </div>

          <!-- Sub-recuadro de ítems del carrito: lista de repuestos con botones -/+ de cantidad, subtotal y quitar -->
          <div class="cart-items-box">
            <div v-if="carrito.length === 0" class="empty-cart-text">
              Carrito vacío. Añada repuestos desde la lista.
            </div>
            <div v-for="item in carrito" :key="item.id_producto" class="cart-item-row">
              <div style="flex: 1; min-width: 0;">
                <div style="font-weight: 700; font-size: 0.82rem;">{{ item.nombre }}</div>
                <div style="font-size: 0.7rem; color: #64748b;">
                  {{ item.codigo }} · Bs {{ item.precio_unitario.toFixed(2) }} c/u
                </div>
              </div>

              <div class="cart-qty-controls">
                <button type="button" class="qty-btn" @click="updateQuantity(item, -1)">-</button>
                <input
                  v-model.number="item.cantidad"
                  type="number"
                  min="1"
                  :max="item.stock_actual"
                  class="qty-input"
                  @change="onQuantityInput(item)"
                />
                <button type="button" class="qty-btn" @click="updateQuantity(item, 1)">+</button>
              </div>

              <div style="text-align: right; min-width: 72px;">
                <div style="font-weight: 800; font-size: 0.85rem; color: #0284c7;">
                  Bs {{ item.subtotal.toFixed(2) }}
                </div>
                <button type="button" class="remove-btn" @click="removeFromCart(item.id_producto)">Quitar</button>
              </div>
            </div>
          </div>

          <!-- Bloque forma de pago y descuento global -->
          <div class="form-group" style="margin-top: 0.85rem; margin-bottom: 0.5rem;">
            <label class="form-label">Forma de Pago:</label>
            <select v-model="selectedMetodoPagoId" class="form-select">
              <option v-for="mp in metodosPago" :key="mp.id_metodo_pago" :value="mp.id_metodo_pago">
                {{ mp.nombre }}
              </option>
            </select>
          </div>

          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.5rem;">
            <label class="form-label" style="margin-bottom: 0;">Descuento (Bs):</label>
            <input
              v-model.number="descuentoGlobal"
              type="number"
              min="0"
              class="form-control"
              style="width: 100px; text-align: right; padding: 0.3rem 0.5rem;"
            />
          </div>

          <!-- Sub-recuadro de resumen económico: subtotal, descuento, total final y cálculo de cambio en efectivo -->
          <div class="cart-summary">
            <div class="summary-line">
              <span>Subtotal:</span>
              <span>Bs {{ subtotalCarrito.toFixed(2) }}</span>
            </div>
            <div v-if="descuentoGlobal > 0" class="summary-line" style="color: #dc2626;">
              <span>Descuento:</span>
              <span>- Bs {{ Number(descuentoGlobal).toFixed(2) }}</span>
            </div>
            <div class="summary-line total-box">
              <span>TOTAL A PAGAR:</span>
              <span class="total-amount">Bs {{ totalFinal.toFixed(2) }}</span>
            </div>

            <div v-if="selectedMetodoPagoId == 1" style="margin-top: 0.65rem; border-top: 1px dashed #cbd5e1; padding-top: 0.5rem;">
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.3rem;">
                <span style="font-size: 0.8rem; font-weight: 600;">Efectivo Recibido:</span>
                <input
                  v-model.number="montoRecibido"
                  type="number"
                  min="0"
                  step="0.5"
                  placeholder="0.00"
                  class="form-control"
                  style="width: 105px; text-align: right; padding: 0.25rem 0.5rem;"
                />
              </div>
              <div
                v-if="montoRecibido !== null && (montoRecibido as any) !== '' && Number(montoRecibido) < totalFinal"
                style="display: flex; justify-content: space-between; font-weight: 700; color: #dc2626; font-size: 0.82rem;"
              >
                <span>Monto insuficiente (falta):</span>
                <span>Bs {{ (totalFinal - Number(montoRecibido)).toFixed(2) }}</span>
              </div>
              <div
                v-else-if="montoRecibido !== null && (montoRecibido as any) !== '' && Number(montoRecibido) >= totalFinal"
                style="display: flex; justify-content: space-between; font-weight: 800; color: #059669; font-size: 0.9rem;"
              >
                <span>Cambio:</span>
                <span>Bs {{ cambio.toFixed(2) }}</span>
              </div>
            </div>
          </div>

          <!-- Botón principal para guardar la venta en BD, descontar stock y emitir recibo -->
          <button
            class="btn btn-success btn-lg"
            style="width: 100%; margin-top: 0.85rem;"
            :disabled="carrito.length === 0"
            @click="registrarVenta"
          >
            <Printer :size="18" />
            <span>Registrar venta y emitir recibo</span>
          </button>
        </div>
      </div>
    </div>

    <!-- Recuadro modal 1: Emisión e impresión del comprobante al confirmar la venta (CU-22) -->
    <ReciboVentaModal :show="showReciboModal" :venta="ventaCompletada" @close="showReciboModal = false" />

    <!-- Recuadro modal 2: Registro rápido de un cliente nuevo sin salir del Punto de Venta -->
    <div v-if="showQuickClienteModal" class="modal-overlay" @click.self="showQuickClienteModal = false">
      <div class="modal-content">
        <div class="modal-header">
          <h3 class="modal-title">Registrar cliente</h3>
          <button class="btn btn-outline btn-sm" @click="showQuickClienteModal = false">✕</button>
        </div>
        <form @submit.prevent="saveQuickCliente">
          <div class="modal-body">
            <div class="form-group">
              <label class="form-label">Nombre / Razón Social *</label>
              <input v-model="quickCliente.nombre" type="text" class="form-control" required />
            </div>
            <div class="form-group">
              <label class="form-label">CI / NIT</label>
              <input v-model="quickCliente.nit_ci" type="text" class="form-control" />
            </div>
            <div class="form-group">
              <label class="form-label">Teléfono</label>
              <input v-model="quickCliente.telefono" type="text" class="form-control" />
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" @click="showQuickClienteModal = false">Cancelar</button>
            <button type="submit" class="btn btn-primary">Guardar</button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<style scoped>
.cart-items-box {
  min-height: 160px;
  max-height: 240px;
  overflow-y: auto;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: #ffffff;
  padding: 0.45rem;
}

.empty-cart-text {
  height: 145px;
  display: flex;
  align-items: center;
  justify-content: center;
  text-align: center;
  color: #94a3b8;
  font-size: 0.84rem;
}

.cart-item-row {
  display: flex;
  align-items: center;
  gap: 0.45rem;
  padding: 0.45rem 0.25rem;
  border-bottom: 1px solid #f1f5f9;
}

.cart-qty-controls {
  display: flex;
  align-items: center;
  gap: 0.15rem;
}

.qty-btn {
  width: 24px;
  height: 24px;
  border: 1px solid #cbd5e1;
  background: #f8fafc;
  border-radius: 4px;
  cursor: pointer;
  font-weight: 700;
}

.qty-input {
  width: 36px;
  text-align: center;
  font-size: 0.84rem;
  border: 1px solid #cbd5e1;
  border-radius: 4px;
  padding: 0.15rem 0;
}

.remove-btn {
  background: none;
  border: none;
  color: #ef4444;
  font-size: 0.7rem;
  cursor: pointer;
  text-decoration: underline;
}

.cart-summary {
  background: #f8fafc;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  padding: 0.8rem;
  margin-top: 0.65rem;
}

.summary-line {
  display: flex;
  justify-content: space-between;
  font-size: 0.84rem;
  margin-bottom: 0.3rem;
}

.total-box {
  font-size: 1.08rem;
  font-weight: 800;
  color: #0f172a;
  border-top: 1px solid #cbd5e1;
  padding-top: 0.45rem;
  margin-top: 0.45rem;
}

.total-amount {
  color: #0284c7;
}
</style>
