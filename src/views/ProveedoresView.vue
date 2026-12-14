<script setup lang="ts">

// SECCIÓN DEL MENÚ: PROVEEDORES Y ABASTECIMIENTO
// PANTALLA: Proveedores y autopartes (/proveedores)
// PESTAÑAS Y BOTONES: "Registrar proveedor", "Gestionar proveedores",
//                     "Asociar autopartes a proveedores", "Editar", "Desactivar" / "Activar",
//                     "Asociar", "Quitar", "Guardar", "Cancelar"
// CONEXIÓN BACKEND: server/routes/proveedores.routes.js -> proveedores.controller.js -> proveedores.service.js

import { ref, onMounted, watch } from 'vue';
import { useRoute } from 'vue-router';
import { api } from '@/services/api';
import { useAuthStore } from '@/stores/auth';
import { Plus, Edit, Truck, Link2, Trash2 } from '@lucide/vue';

const route = useRoute();
const authStore = useAuthStore();
const activeTab = ref<'proveedores' | 'asociaciones'>('proveedores');

const proveedores = ref<any[]>([]);
const productos = ref<any[]>([]);
const asociaciones = ref<any[]>([]);
const filterProveedorId = ref('');
const loading = ref(false);

const showModal = ref(false);
const isEditing = ref(false);
const form = ref<any>({
  id_proveedor: null,
  nombre: '',
  nit: '',
  telefono: '',
  direccion: '',
  correo: '',
});

const assocForm = ref<any>({
  id_proveedor: '',
  id_producto: '',
  precio_referencial: 0,
  observaciones: '',
});

async function loadProveedores() {
  loading.value = true;
  try {
    const [provRes, prodRes] = await Promise.all([
      api.get('/proveedores?todos=true'),
      api.get('/productos'),
    ]);
    proveedores.value = provRes.data;
    productos.value = prodRes.data;

    if (!assocForm.value.id_proveedor && proveedores.value.length > 0) {
      assocForm.value.id_proveedor = proveedores.value[0].id_proveedor;
    }
    if (!assocForm.value.id_producto && productos.value.length > 0) {
      assocForm.value.id_producto = productos.value[0].id_producto;
      assocForm.value.precio_referencial = Number(productos.value[0].precio_compra) || 0;
    }

    await loadAsociaciones();
  } catch (error) {
    console.error('Error al listar proveedores:', error);
  } finally {
    loading.value = false;
  }
}

async function loadAsociaciones() {
  try {
    const res = await api.get('/proveedores/productos', {
      params: { id_proveedor: filterProveedorId.value || undefined },
    });
    asociaciones.value = res.data;
  } catch (error) {
    console.error('Error al cargar asociaciones:', error);
  }
}

function onSelectProductoAssoc() {
  const prod = productos.value.find((p) => p.id_producto === assocForm.value.id_producto);
  if (prod) {
    assocForm.value.precio_referencial = Number(prod.precio_compra) || 0;
  }
}

// [PANTALLA: Proveedores y autopartes] BOTÓN: "Asociar" -> POST /api/proveedores/productos
async function saveAsociacion() {
  try {
    await api.post('/proveedores/productos', assocForm.value);
    assocForm.value.observaciones = '';
    await loadAsociaciones();
  } catch (error: any) {
    alert(error.response?.data?.error || 'Error al asociar autoparte con proveedor');
  }
}

// [PANTALLA: Proveedores y autopartes] BOTÓN: "Quitar" (asociación) -> DELETE /api/proveedores/productos/:id
async function deleteAsociacion(id: number) {
  if (!confirm('¿Quitar esta asociación autoparte-proveedor?')) return;
  try {
    await api.delete(`/proveedores/productos/${id}`);
    await loadAsociaciones();
  } catch {
    alert('Error al eliminar asociación');
  }
}

// [PANTALLA: Proveedores y autopartes] BOTÓN: "Registrar proveedor" -> abre modal vacío
function openCreateModal() {
  isEditing.value = false;
  form.value = {
    id_proveedor: null,
    nombre: '',
    nit: '',
    telefono: '',
    direccion: '',
    correo: '',
  };
  showModal.value = true;
}

// [PANTALLA: Proveedores y autopartes] BOTÓN: "Editar" (proveedor) -> abre modal precargado
function openEditModal(p: any) {
  isEditing.value = true;
  form.value = { ...p };
  showModal.value = true;
}

// [PANTALLA: Proveedores y autopartes] BOTÓN: "Guardar" (proveedor) -> POST /api/proveedores o PUT /api/proveedores/:id
async function saveProveedor() {
  try {
    if (isEditing.value) {
      await api.put(`/proveedores/${form.value.id_proveedor}`, form.value);
    } else {
      await api.post('/proveedores', form.value);
    }
    showModal.value = false;
    await loadProveedores();
  } catch (error: any) {
    alert(error.response?.data?.error || 'Error al guardar proveedor');
  }
}

// [PANTALLA: Proveedores y autopartes] BOTÓN: "Desactivar" / "Activar" -> PATCH /api/proveedores/:id/toggle
async function toggleEstado(p: any) {
  if (!confirm(`¿Cambiar el estado de ${p.nombre}?`)) return;
  try {
    await api.patch(`/proveedores/${p.id_proveedor}/toggle`);
    await loadProveedores();
  } catch {
    alert('Error al cambiar estado');
  }
}

watch(
  () => route.query.tab,
  (tab) => {
    if (tab === 'asociaciones') activeTab.value = 'asociaciones';
    else activeTab.value = 'proveedores';
  },
  { immediate: true }
);

onMounted(() => {
  loadProveedores();
});
</script>

<template>
  <div class="page-container">
    <!-- Cabecera del módulo: título y botón para registrar un nuevo proveedor -->
    <div class="page-header">
      <div>
        <h2 class="page-title">Gestionar proveedores y asociar autopartes</h2>
        <p class="subtitle">Directorio de proveedores y vinculación de autopartes con precio referencial de compra</p>
      </div>

      <!-- BOTÓN: "Registrar proveedor" -->
      <button v-if="authStore.isAlmacenero && activeTab === 'proveedores'" class="btn btn-primary" @click="openCreateModal">
        <Plus :size="16" />
        <span>Registrar proveedor</span>
      </button>
    </div>

    <!-- Recuadro de pestañas: Alternar entre el directorio de Proveedores y las Asociaciones autoparte-proveedor -->
    <div class="tabs-bar">
      <!-- PESTAÑA: "Gestionar proveedores" -->
      <button class="tab-btn" :class="{ active: activeTab === 'proveedores' }" @click="activeTab = 'proveedores'">
        <Truck :size="16" />
        <span>Gestionar proveedores ({{ proveedores.length }})</span>
      </button>
      <!-- PESTAÑA: "Asociar autopartes a proveedores" -->
      <button class="tab-btn" :class="{ active: activeTab === 'asociaciones' }" @click="activeTab = 'asociaciones'">
        <Link2 :size="16" />
        <span>Asociar autopartes a proveedores ({{ asociaciones.length }})</span>
      </button>
    </div>

    <!-- Recuadro pestaña 1: Tabla de proveedores registrados con edición y baja lógica (CU-14) -->
    <div v-if="activeTab === 'proveedores'" class="card">
      <div class="card-body" style="padding: 0;">
        <div class="table-container">
          <table class="table">
            <thead>
              <tr>
                <th>Razón Social</th>
                <th>NIT</th>
                <th>Teléfono</th>
                <th>Dirección</th>
                <th>Correo</th>
                <th>Estado</th>
                <th v-if="authStore.isAlmacenero">Acciones</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="p in proveedores" :key="p.id_proveedor">
                <td><strong>{{ p.nombre }}</strong></td>
                <td>{{ p.nit || '-' }}</td>
                <td>{{ p.telefono || '-' }}</td>
                <td>{{ p.direccion || '-' }}</td>
                <td>{{ p.correo || '-' }}</td>
                <td>
                  <span class="badge" :class="p.estado ? 'badge-success' : 'badge-danger'">
                    {{ p.estado ? 'Activo' : 'Inactivo' }}
                  </span>
                </td>
                <td v-if="authStore.isAlmacenero">
                  <div style="display: flex; gap: 0.4rem;">
                    <button class="btn btn-sm btn-outline" @click="openEditModal(p)">
                      <Edit :size="14" /> Editar
                    </button>
                    <button
                      class="btn btn-sm"
                      :class="p.estado ? 'btn-danger' : 'btn-success'"
                      @click="toggleEstado(p)"
                    >
                      {{ p.estado ? 'Desactivar' : 'Activar' }}
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- Recuadro pestaña 2: Asociación de autopartes con proveedores y precio referencial (CU-15) -->
    <div v-if="activeTab === 'asociaciones'">
      <!-- Sub-recuadro superior: Formulario rápido para vincular proveedor + autoparte + precio referencial -->
      <div v-if="authStore.isAlmacenero" class="card" style="margin-bottom: 1.25rem;">
        <div class="card-header" style="background-color: #f8fafc;">
          <h4 class="card-title">Asociar autoparte a proveedor</h4>
        </div>
        <div class="card-body">
          <form @submit.prevent="saveAsociacion">
            <div class="grid" style="grid-template-columns: 1.2fr 1.5fr 0.8fr 1.2fr auto; gap: 0.65rem; align-items: flex-end;">
              <div class="form-group" style="margin-bottom: 0;">
                <label class="form-label">Proveedor *</label>
                <select v-model="assocForm.id_proveedor" class="form-select" required>
                  <option v-for="prov in proveedores.filter(x => x.estado)" :key="prov.id_proveedor" :value="prov.id_proveedor">
                    {{ prov.nombre }}
                  </option>
                </select>
              </div>
              <div class="form-group" style="margin-bottom: 0;">
                <label class="form-label">Autoparte *</label>
                <select v-model="assocForm.id_producto" class="form-select" required @change="onSelectProductoAssoc">
                  <option v-for="prod in productos" :key="prod.id_producto" :value="prod.id_producto">
                    [{{ prod.codigo }}] {{ prod.nombre }}
                  </option>
                </select>
              </div>
              <div class="form-group" style="margin-bottom: 0;">
                <label class="form-label">Precio Ref. Compra (Bs) *</label>
                <input v-model.number="assocForm.precio_referencial" type="number" step="0.01" min="0" class="form-control" required />
              </div>
              <div class="form-group" style="margin-bottom: 0;">
                <label class="form-label">Observación</label>
                <input v-model="assocForm.observaciones" type="text" class="form-control" placeholder="Ej: Entrega 24h" />
              </div>
              <button type="submit" class="btn btn-primary">
                <Plus :size="15" /> Asociar
              </button>
            </div>
          </form>
        </div>
      </div>

      <!-- Sub-recuadro inferior: Tabla de autopartes asociadas filtrable por proveedor -->
      <div class="card">
        <div class="card-header">
          <h4 class="card-title">Autopartes asociadas a proveedores ({{ asociaciones.length }})</h4>
          <select v-model="filterProveedorId" class="form-select" style="width: 260px;" @change="loadAsociaciones">
            <option value="">-- Todos los proveedores --</option>
            <option v-for="prov in proveedores" :key="prov.id_proveedor" :value="prov.id_proveedor">
              {{ prov.nombre }}
            </option>
          </select>
        </div>
        <div class="card-body" style="padding: 0;">
          <div class="table-container">
            <table class="table">
              <thead>
                <tr>
                  <th>Proveedor</th>
                  <th>Código</th>
                  <th>Autoparte</th>
                  <th>Precio Ref. Compra</th>
                  <th>Stock Actual</th>
                  <th>Observaciones</th>
                  <th v-if="authStore.isAlmacenero">Acción</th>
                </tr>
              </thead>
              <tbody>
                <tr v-if="asociaciones.length === 0">
                  <td colspan="7" style="text-align: center; padding: 2rem; color: #64748b;">
                    No hay asociaciones registradas.
                  </td>
                </tr>
                <tr v-for="a in asociaciones" :key="a.id_producto_proveedor">
                  <td><strong>{{ a.proveedor_nombre }}</strong></td>
                  <td><code>{{ a.producto_codigo }}</code></td>
                  <td>{{ a.producto_nombre }}</td>
                  <td><strong style="color: #059669;">Bs {{ Number(a.precio_referencial).toFixed(2) }}</strong></td>
                  <td>{{ a.stock_actual }} un.</td>
                  <td>{{ a.observaciones || '-' }}</td>
                  <td v-if="authStore.isAlmacenero">
                    <button class="btn btn-sm btn-danger" @click="deleteAsociacion(a.id_producto_proveedor)">
                      <Trash2 :size="13" /> Quitar
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>

    <!-- Recuadro modal: Formulario para crear o modificar los datos de un proveedor -->
    <div v-if="showModal" class="modal-overlay" @click.self="showModal = false">
      <div class="modal-content">
        <div class="modal-header">
          <h3 class="modal-title">{{ isEditing ? 'Editar proveedor' : 'Registrar proveedor' }}</h3>
          <button class="btn btn-outline btn-sm" @click="showModal = false">✕</button>
        </div>
        <form @submit.prevent="saveProveedor">
          <div class="modal-body">
            <div class="form-group">
              <label class="form-label">Razón Social *</label>
              <input v-model="form.nombre" type="text" class="form-control" required />
            </div>
            <div class="grid grid-cols-2">
              <div class="form-group">
                <label class="form-label">NIT</label>
                <input v-model="form.nit" type="text" class="form-control" />
              </div>
              <div class="form-group">
                <label class="form-label">Teléfono</label>
                <input v-model="form.telefono" type="text" class="form-control" />
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">Dirección</label>
              <input v-model="form.direccion" type="text" class="form-control" />
            </div>
            <div class="form-group">
              <label class="form-label">Correo Electrónico</label>
              <input v-model="form.correo" type="email" class="form-control" />
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" @click="showModal = false">Cancelar</button>
            <button type="submit" class="btn btn-primary">Guardar</button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>
