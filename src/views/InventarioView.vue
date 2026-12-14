<script setup lang="ts">

// SECCIÓN DEL MENÚ: INVENTARIOS Y ALMACÉN
// PANTALLA: Existencias y movimientos (/inventario)
// BOTONES: "Registrar ingreso de mercadería", "Visualizar alertas de stock mínimo",
//          "Configurar umbral" (ícono engranaje), "Registrar movimiento", "Kardex", "Guardar", "Cancelar"
// CONEXIÓN BACKEND:
//   - server/routes/inventario.routes.js -> inventario.controller.js -> inventario.service.js
//   - server/routes/productos.routes.js -> PUT /api/productos/:id/stock-minimo

import { ref, onMounted, watch } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { api } from '@/services/api';
import { useAuthStore } from '@/stores/auth';
import { ArrowLeftRight, History, AlertTriangle, Settings } from '@lucide/vue';

const router = useRouter();
const route = useRoute();
const authStore = useAuthStore();

const productos = ref<any[]>([]);
const resumen = ref<any>(null);
const loading = ref(false);

const filterSearch = ref('');
const filterAlerta = ref(false);

const showMovModal = ref(false);
const selectedProd = ref<any>(null);
const movForm = ref({
  tipo_movimiento: 'ENTRADA',
  cantidad: 1,
  motivo: '',
});

const showUmbralModal = ref(false);
const umbralValue = ref(5);

// [PANTALLA: Existencias y movimientos] Carga existencias (GET /api/productos) y resumen (GET /api/inventario/resumen)
async function loadInventario() {
  loading.value = true;
  try {
    const [prodRes, resRes] = await Promise.all([
      api.get('/productos', {
        params: {
          search: filterSearch.value,
          alerta_stock: filterAlerta.value ? 'true' : undefined,
        },
      }),
      api.get('/inventario/resumen'),
    ]);
    productos.value = prodRes.data;
    resumen.value = resRes.data;
  } catch (error) {
    console.error('Error al cargar inventario:', error);
  } finally {
    loading.value = false;
  }
}

// [PANTALLA: Existencias y movimientos] BOTÓN: "Registrar movimiento" -> abre modal
function openMovimientoModal(p: any) {
  selectedProd.value = p;
  movForm.value = {
    tipo_movimiento: 'ENTRADA',
    cantidad: 1,
    motivo: '',
  };
  showMovModal.value = true;
}

// [PANTALLA: Existencias y movimientos] BOTÓN: "Guardar" (movimiento) -> POST /api/inventario/movimiento
async function submitMovimiento() {
  if (!movForm.value.motivo.trim()) {
    alert('Debe ingresar un motivo obligatorio para el movimiento.');
    return;
  }
  try {
    await api.post('/inventario/movimiento', {
      id_producto: selectedProd.value.id_producto,
      tipo_movimiento: movForm.value.tipo_movimiento,
      cantidad: movForm.value.cantidad,
      motivo: movForm.value.motivo,
    });
    showMovModal.value = false;
    await loadInventario();
  } catch (error: any) {
    alert(error.response?.data?.error || 'Error al registrar movimiento');
  }
}

// [PANTALLA: Existencias y movimientos] BOTÓN: Ícono engranaje -> abre modal umbral mínimo
function openUmbralModal(p: any) {
  selectedProd.value = p;
  umbralValue.value = p.stock_minimo;
  showUmbralModal.value = true;
}

// [PANTALLA: Existencias y movimientos] BOTÓN: "Guardar" (umbral) -> PUT /api/productos/:id/stock-minimo
async function submitUmbral() {
  try {
    await api.put(`/productos/${selectedProd.value.id_producto}/stock-minimo`, {
      stock_minimo: umbralValue.value,
    });
    showUmbralModal.value = false;
    await loadInventario();
  } catch (error: any) {
    alert(error.response?.data?.error || 'Error al actualizar umbral');
  }
}

watch(
  () => route.query.alertas,
  (val) => {
    filterAlerta.value = val === 'true';
    loadInventario();
  },
  { immediate: true }
);

onMounted(() => {
  loadInventario();
});
</script>

<template>
  <div class="page-container">
    <!-- Cabecera del módulo: título y botón de acceso rápido al ingreso de mercadería -->
    <div class="page-header">
      <div>
        <h2 class="page-title">Control de inventarios y almacén</h2>
        <p class="subtitle">Existencias en tiempo real, movimientos de inventario, umbrales y alertas de stock mínimo</p>
      </div>

      <!-- BOTÓN: "Registrar ingreso de mercadería" (navega a /compras) -->
      <button class="btn btn-primary" @click="router.push('/compras')">
        Registrar ingreso de mercadería
      </button>
    </div>

    <!-- Recuadros superiores de resumen: Totales de productos, stock normal, bajo mínimo y agotados -->
    <div class="grid grid-cols-4" style="margin-bottom: 1.25rem;">
      <!-- Recuadro 1: Cantidad total de autopartes activas -->
      <div class="card" style="padding: 0.9rem 1rem;">
        <p style="font-size: 0.72rem; color: #64748b; font-weight: 700;">TOTAL PRODUCTOS</p>
        <h3 style="font-size: 1.35rem; font-weight: 800;">{{ resumen?.total_productos || 0 }}</h3>
      </div>
      <!-- Recuadro 2: Productos con stock por encima del mínimo -->
      <div class="card" style="padding: 0.9rem 1rem; border-left: 4px solid #10b981;">
        <p style="font-size: 0.72rem; color: #059669; font-weight: 700;">STOCK NORMAL</p>
        <h3 style="font-size: 1.35rem; font-weight: 800; color: #059669;">{{ resumen?.productos_stock_normal || 0 }}</h3>
      </div>
      <!-- Recuadro 3: Productos en alerta por estar igual o debajo del mínimo -->
      <div class="card" style="padding: 0.9rem 1rem; border-left: 4px solid #f59e0b;">
        <p style="font-size: 0.72rem; color: #d97706; font-weight: 700;">BAJO MÍNIMO</p>
        <h3 style="font-size: 1.35rem; font-weight: 800; color: #d97706;">{{ resumen?.productos_bajo_minimo || 0 }}</h3>
      </div>
      <!-- Recuadro 4: Productos con 0 unidades disponibles -->
      <div class="card" style="padding: 0.9rem 1rem; border-left: 4px solid #ef4444;">
        <p style="font-size: 0.72rem; color: #dc2626; font-weight: 700;">AGOTADOS</p>
        <h3 style="font-size: 1.35rem; font-weight: 800; color: #dc2626;">{{ resumen?.productos_agotados || 0 }}</h3>
      </div>
    </div>

    <!-- Recuadro de búsqueda y alerta: filtrar por código/nombre o mostrar solo alertas de stock mínimo (CU-13) -->
    <div class="card" style="margin-bottom: 1.25rem;">
      <div class="card-body" style="padding: 0.85rem 1rem;">
        <div style="display: flex; gap: 1rem; align-items: center; flex-wrap: wrap;">
          <input
            v-model="filterSearch"
            type="text"
            class="form-control"
            style="flex: 1; min-width: 220px;"
            placeholder="Buscar existencias por código o nombre..."
            @input="loadInventario"
          />
          <label style="display: flex; align-items: center; gap: 0.45rem; cursor: pointer; font-size: 0.84rem; font-weight: 600;">
            <input type="checkbox" v-model="filterAlerta" @change="loadInventario" />
            <AlertTriangle :size="15" style="color: #d97706;" />
            <span>Visualizar alertas de stock mínimo</span>
          </label>
        </div>
      </div>
    </div>

    <!-- Recuadro principal: Tabla de existencias físicas con botón de ajuste/movimiento, umbral y Kardex (CU-09) -->
    <div class="card">
      <div class="card-header">
        <h4 class="card-title">Consultar existencias en tiempo real ({{ productos.length }})</h4>
      </div>
      <div class="card-body" style="padding: 0;">
        <div class="table-container">
          <table class="table">
            <thead>
              <tr>
                <th>Código</th>
                <th>Autoparte</th>
                <th>Stock Actual</th>
                <th>Stock Mínimo</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="p in productos" :key="p.id_producto">
                <td><strong>{{ p.codigo }}</strong></td>
                <td>
                  <strong>{{ p.nombre }}</strong>
                  <div style="font-size: 0.74rem; color: #64748b;">{{ p.categoria_nombre }}</div>
                </td>
                <td><strong>{{ p.stock_actual }} un.</strong></td>
                <td>
                  <div style="display: flex; align-items: center; gap: 0.4rem;">
                    <span>{{ p.stock_minimo }} un.</span>
                    <button
                      v-if="authStore.isAlmacenero"
                      class="btn btn-sm btn-outline"
                      style="padding: 0.2rem 0.45rem;"
                      title="Configurar umbral de stock mínimo"
                      @click="openUmbralModal(p)"
                    >
                      <Settings :size="12" />
                    </button>
                  </div>
                </td>
                <td>
                  <span v-if="p.stock_actual === 0" class="badge badge-danger">Agotado</span>
                  <span v-else-if="p.stock_actual <= p.stock_minimo" class="badge badge-warning">Alerta Mínimo</span>
                  <span v-else class="badge badge-success">Normal</span>
                </td>
                <td>
                  <div style="display: flex; gap: 0.4rem;">
                    <!-- BOTÓN: "Registrar movimiento" -->
                    <button
                      v-if="authStore.isAlmacenero"
                      class="btn btn-sm btn-primary"
                      @click="openMovimientoModal(p)"
                    >
                      <ArrowLeftRight :size="13" />
                      <span>Registrar movimiento</span>
                    </button>
                    <!-- BOTÓN: "Kardex" (navega a Historial de movimientos (Kardex) de este producto) -->
                    <button
                      class="btn btn-sm btn-secondary"
                      @click="router.push(`/kardex?producto=${p.id_producto}`)"
                    >
                      <History :size="13" />
                      <span>Kardex</span>
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- Recuadro modal 1: Formulario para registrar Entrada, Salida, Ajuste físico o Devolución (CU-10) -->
    <div v-if="showMovModal && selectedProd" class="modal-overlay" @click.self="showMovModal = false">
      <div class="modal-content">
        <div class="modal-header">
          <h3 class="modal-title">Registrar movimiento de inventario</h3>
          <button class="btn btn-outline btn-sm" @click="showMovModal = false">✕</button>
        </div>
        <form @submit.prevent="submitMovimiento">
          <div class="modal-body">
            <div class="alert alert-info">
              <strong>{{ selectedProd.nombre }}</strong> · Stock actual: <strong>{{ selectedProd.stock_actual }} un.</strong>
            </div>
            <div class="form-group">
              <label class="form-label">Tipo de Operación *</label>
              <select v-model="movForm.tipo_movimiento" class="form-select" required>
                <option value="ENTRADA">ENTRADA (Sumar unidades)</option>
                <option value="SALIDA">SALIDA (Restar por merma o uso interno)</option>
                <option value="AJUSTE">AJUSTE (Fijar conteo físico exacto)</option>
                <option value="DEVOLUCION">DEVOLUCIÓN (Reintegro al almacén)</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">
                {{ movForm.tipo_movimiento === 'AJUSTE' ? 'Stock Físico Final *' : 'Cantidad *' }}
              </label>
              <input
                v-model.number="movForm.cantidad"
                type="number"
                :min="movForm.tipo_movimiento === 'AJUSTE' ? 0 : 1"
                class="form-control"
                required
              />
            </div>
            <div class="form-group">
              <label class="form-label">Motivo Obligatorio *</label>
              <textarea
                v-model="movForm.motivo"
                class="form-control"
                placeholder="Ej: Ajuste por conteo físico mensual"
                required
              ></textarea>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" @click="showMovModal = false">Cancelar</button>
            <button type="submit" class="btn btn-primary">Guardar</button>
          </div>
        </form>
      </div>
    </div>

    <!-- Recuadro modal 2: Formulario para configurar el umbral mínimo de alerta del producto (CU-12) -->
    <div v-if="showUmbralModal && selectedProd" class="modal-overlay" @click.self="showUmbralModal = false">
      <div class="modal-content">
        <div class="modal-header">
          <h3 class="modal-title">Configurar umbral de stock mínimo</h3>
          <button class="btn btn-outline btn-sm" @click="showUmbralModal = false">✕</button>
        </div>
        <form @submit.prevent="submitUmbral">
          <div class="modal-body">
            <p style="margin-bottom: 0.9rem; font-size: 0.88rem;">
              Producto: <strong>{{ selectedProd.nombre }}</strong>
            </p>
            <div class="form-group">
              <label class="form-label">Stock Mínimo Permitido</label>
              <input v-model.number="umbralValue" type="number" min="0" class="form-control" required />
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" @click="showUmbralModal = false">Cancelar</button>
            <button type="submit" class="btn btn-primary">Guardar</button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>
