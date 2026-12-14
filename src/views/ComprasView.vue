<script setup lang="ts">

// SECCIÓN DEL MENÚ: PROVEEDORES Y ABASTECIMIENTO
// PANTALLA: Ingreso de mercadería (/compras)
// BOTONES: "Registrar ingreso de mercadería", "Ver Detalle", "+ Agregar fila",
//          "Confirmar ingreso", "Cancelar", "Cerrar"
// CONEXIÓN BACKEND: server/routes/compras.routes.js -> compras.controller.js -> compras.service.js

import { ref, onMounted, computed } from 'vue';
import { api } from '@/services/api';
import { useAuthStore } from '@/stores/auth';
import { Plus, Eye } from '@lucide/vue';

const authStore = useAuthStore();
const compras = ref<any[]>([]);
const proveedores = ref<any[]>([]);
const productos = ref<any[]>([]);
const asociaciones = ref<any[]>([]);
const loading = ref(false);

const showModal = ref(false);
const idProveedor = ref<any>('');
const itemsCompra = ref<any[]>([
  { id_producto: '', cantidad: 5, costo_unitario: 0 },
]);

const showDetalleModal = ref(false);
const compraSeleccionada = ref<any>(null);

const totalCompra = computed(() => {
  return itemsCompra.value.reduce((acc, item) => {
    const cant = parseInt(item.cantidad) || 0;
    const costo = Number(item.costo_unitario) || 0;
    return acc + cant * costo;
  }, 0);
});

async function loadData() {
  loading.value = true;
  try {
    const [compRes, provRes, prodRes, assocRes] = await Promise.all([
      api.get('/compras'),
      api.get('/proveedores'),
      api.get('/productos'),
      api.get('/proveedores/productos'),
    ]);
    compras.value = compRes.data;
    proveedores.value = provRes.data;
    productos.value = prodRes.data;
    asociaciones.value = assocRes.data;
  } catch (error) {
    console.error('Error al cargar datos de compras:', error);
  } finally {
    loading.value = false;
  }
}

function getCostoReferencial(idProd: number) {
  const assoc = asociaciones.value.find(
    (a) => a.id_proveedor == idProveedor.value && a.id_producto == idProd
  );
  if (assoc) return Number(assoc.precio_referencial);
  const p = productos.value.find((prod) => prod.id_producto === idProd);
  return p ? Number(p.precio_compra) : 0;
}

// [PANTALLA: Ingreso de mercadería] BOTÓN: "Registrar ingreso de mercadería" -> abre modal
function openCreateModal() {
  idProveedor.value = proveedores.value[0]?.id_proveedor || '';
  const firstProdId = productos.value[0]?.id_producto || '';
  itemsCompra.value = [
    { id_producto: firstProdId, cantidad: 5, costo_unitario: getCostoReferencial(firstProdId) },
  ];
  showModal.value = true;
}

function onProveedorChange() {
  itemsCompra.value.forEach((item) => {
    if (item.id_producto) {
      item.costo_unitario = getCostoReferencial(item.id_producto);
    }
  });
}

function onProductoChange(index: number) {
  const prodId = itemsCompra.value[index].id_producto;
  itemsCompra.value[index].costo_unitario = getCostoReferencial(prodId);
}

// [PANTALLA: Ingreso de mercadería] BOTÓN: "+ Agregar fila" -> agrega nueva autoparte al ingreso
function addItemRow() {
  const firstProdId = productos.value[0]?.id_producto || '';
  itemsCompra.value.push({
    id_producto: firstProdId,
    cantidad: 1,
    costo_unitario: getCostoReferencial(firstProdId),
  });
}

function removeItemRow(index: number) {
  if (itemsCompra.value.length > 1) {
    itemsCompra.value.splice(index, 1);
  }
}

// [PANTALLA: Ingreso de mercadería] BOTÓN: "Confirmar ingreso" -> POST /api/compras (aumenta stock y asienta Kardex)
async function submitCompra() {
  if (!idProveedor.value) {
    alert('Seleccione un proveedor.');
    return;
  }

  for (const item of itemsCompra.value) {
    if (!item.id_producto || item.cantidad <= 0 || item.costo_unitario < 0) {
      alert('Verifique que todos los productos tengan cantidad mayor a 0 y costo válido.');
      return;
    }
  }

  try {
    await api.post('/compras', {
      id_proveedor: idProveedor.value,
      items: itemsCompra.value,
    });
    showModal.value = false;
    await loadData();
  } catch (error: any) {
    alert(error.response?.data?.error || 'Error al registrar ingreso de mercadería');
  }
}

// [PANTALLA: Ingreso de mercadería] BOTÓN: "Ver Detalle" -> GET /api/compras/:id
async function verDetalle(compra: any) {
  try {
    const res = await api.get(`/compras/${compra.id_compra}`);
    compraSeleccionada.value = res.data;
    showDetalleModal.value = true;
  } catch {
    alert('Error al cargar detalle de compra');
  }
}

onMounted(() => {
  loadData();
});
</script>

<template>
  <div class="page-container">
    <!-- Cabecera del módulo: título y botón para registrar una nueva compra/reposición -->
    <div class="page-header">
      <div>
        <h2 class="page-title">Registrar ingreso de mercadería por reposición</h2>
        <p class="subtitle">Recepción de lotes desde proveedores con incremento automático de existencias</p>
      </div>

      <!-- BOTÓN: "Registrar ingreso de mercadería" -->
      <button v-if="authStore.isAlmacenero" class="btn btn-primary" @click="openCreateModal">
        <Plus :size="16" />
        <span>Registrar ingreso de mercadería</span>
      </button>
    </div>

    <!-- Recuadro principal: Tabla de compras e ingresos de mercadería ya registrados (CU-16) -->
    <div class="card">
      <div class="card-header">
        <h4 class="card-title">Ingresos registrados ({{ compras.length }})</h4>
      </div>
      <div class="card-body" style="padding: 0;">
        <div class="table-container">
          <table class="table">
            <thead>
              <tr>
                <th>N° Compra</th>
                <th>Fecha</th>
                <th>Proveedor</th>
                <th>Responsable</th>
                <th>Items</th>
                <th>Total</th>
                <th>Estado</th>
                <th>Acción</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="compras.length === 0">
                <td colspan="8" style="text-align: center; padding: 2rem; color: #64748b;">
                  No hay ingresos de mercadería registrados todavía.
                </td>
              </tr>
              <tr v-for="c in compras" :key="c.id_compra">
                <td><strong>CMP-{{ String(c.id_compra).padStart(5, '0') }}</strong></td>
                <td>{{ new Date(c.fecha).toLocaleString() }}</td>
                <td><strong>{{ c.proveedor_nombre }}</strong></td>
                <td>{{ c.usuario_nombre }} {{ c.usuario_apellido }}</td>
                <td>{{ c.items_count }} repuestos</td>
                <td><strong style="color: #059669;">Bs {{ Number(c.total).toFixed(2) }}</strong></td>
                <td><span class="badge badge-success">{{ c.estado }}</span></td>
                <td>
                  <!-- BOTÓN: "Ver Detalle" -->
                  <button class="btn btn-sm btn-outline" @click="verDetalle(c)">
                    <Eye :size="14" /> Ver Detalle
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- Recuadro modal 1: Formulario de ingreso de mercadería (elige proveedor, lista productos y total) -->
    <div v-if="showModal" class="modal-overlay" @click.self="showModal = false">
      <div class="modal-content modal-xl">
        <div class="modal-header">
          <h3 class="modal-title">Registrar ingreso de mercadería</h3>
          <button class="btn btn-outline btn-sm" @click="showModal = false">✕</button>
        </div>
        <form @submit.prevent="submitCompra">
          <div class="modal-body">
            <div class="form-group" style="margin-bottom: 1rem;">
              <label class="form-label">Proveedor Distribuidor *</label>
              <select v-model="idProveedor" class="form-select" required @change="onProveedorChange">
                <option v-for="p in proveedores" :key="p.id_proveedor" :value="p.id_proveedor">
                  {{ p.nombre }} {{ p.nit ? `(NIT: ${p.nit})` : '' }}
                </option>
              </select>
            </div>

            <!-- Sub-recuadro dentro del modal: Tabla editable de autopartes recibidas, cantidad y costo -->
            <div class="card" style="padding: 1rem; background-color: #f8fafc;">
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.75rem;">
                <h5 style="font-weight: 700;">Productos recibidos</h5>
                <button type="button" class="btn btn-sm btn-outline" @click="addItemRow">+ Agregar fila</button>
              </div>

              <div class="table-container">
                <table class="table" style="background: #ffffff;">
                  <thead>
                    <tr>
                      <th style="width: 45%;">Autoparte</th>
                      <th style="width: 20%;">Cantidad</th>
                      <th style="width: 20%;">Costo Unitario (Bs)</th>
                      <th style="width: 15%;">Subtotal</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="(item, idx) in itemsCompra" :key="idx">
                      <td>
                        <select v-model="item.id_producto" class="form-select" @change="onProductoChange(idx)" required>
                          <option v-for="prod in productos" :key="prod.id_producto" :value="prod.id_producto">
                            [{{ prod.codigo }}] {{ prod.nombre }} (Stock: {{ prod.stock_actual }})
                          </option>
                        </select>
                      </td>
                      <td>
                        <input v-model.number="item.cantidad" type="number" min="1" class="form-control" required />
                      </td>
                      <td>
                        <input v-model.number="item.costo_unitario" type="number" step="0.01" min="0" class="form-control" required />
                      </td>
                      <td style="font-weight: 700; color: #0284c7;">
                        Bs {{ ((parseInt(item.cantidad) || 0) * (Number(item.costo_unitario) || 0)).toFixed(2) }}
                      </td>
                      <td>
                        <button
                          type="button"
                          class="btn btn-sm btn-danger"
                          :disabled="itemsCompra.length <= 1"
                          @click="removeItemRow(idx)"
                        >
                          ✕
                        </button>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div style="display: flex; justify-content: flex-end; margin-top: 1rem; font-size: 1.1rem; font-weight: 800;">
                <span>Total Compra: &nbsp;</span>
                <span style="color: #059669;">Bs {{ totalCompra.toFixed(2) }}</span>
              </div>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" @click="showModal = false">Cancelar</button>
            <button type="submit" class="btn btn-primary">Confirmar ingreso</button>
          </div>
        </form>
      </div>
    </div>

    <!-- Recuadro modal 2: Visualización detallada de los productos ingresados en una compra -->
    <div v-if="showDetalleModal && compraSeleccionada" class="modal-overlay" @click.self="showDetalleModal = false">
      <div class="modal-content modal-lg">
        <div class="modal-header">
          <h3 class="modal-title">Detalle compra CMP-{{ String(compraSeleccionada.id_compra).padStart(5, '0') }}</h3>
          <button class="btn btn-outline btn-sm" @click="showDetalleModal = false">✕</button>
        </div>
        <div class="modal-body">
          <div class="grid grid-cols-2" style="margin-bottom: 1rem; background-color: #f8fafc; padding: 0.9rem; border-radius: var(--radius-sm);">
            <div>
              <p><strong>Proveedor:</strong> {{ compraSeleccionada.proveedor_nombre }}</p>
              <p><strong>NIT:</strong> {{ compraSeleccionada.proveedor_nit || '-' }}</p>
            </div>
            <div>
              <p><strong>Fecha:</strong> {{ new Date(compraSeleccionada.fecha).toLocaleString() }}</p>
              <p><strong>Responsable:</strong> {{ compraSeleccionada.usuario_nombre }} {{ compraSeleccionada.usuario_apellido }}</p>
            </div>
          </div>

          <table class="table">
            <thead>
              <tr>
                <th>Código</th>
                <th>Autoparte</th>
                <th>Cantidad</th>
                <th>Costo Unit.</th>
                <th>Subtotal</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="d in compraSeleccionada.detalles" :key="d.id_detalle_compra">
                <td><strong>{{ d.producto_codigo }}</strong></td>
                <td>{{ d.producto_nombre }}</td>
                <td>{{ d.cantidad }} un.</td>
                <td>Bs {{ Number(d.costo_unitario).toFixed(2) }}</td>
                <td><strong>Bs {{ Number(d.subtotal).toFixed(2) }}</strong></td>
              </tr>
            </tbody>
          </table>
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary" @click="showDetalleModal = false">Cerrar</button>
        </div>
      </div>
    </div>
  </div>
</template>
