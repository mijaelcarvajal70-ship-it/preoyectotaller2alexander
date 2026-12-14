<script setup lang="ts">

// SECCIÓN DEL MENÚ: CATÁLOGO Y VEHÍCULOS
// PANTALLA: Gestionar catálogo de vehículos (/vehiculos)
// BOTONES: "Registrar vehículo", "Editar", Eliminar (ícono), "Guardar", "Cancelar"
// CONEXIÓN BACKEND: server/routes/vehiculos.routes.js -> vehiculos.controller.js -> vehiculos.service.js

import { ref, onMounted } from 'vue';
import { api } from '@/services/api';
import { useAuthStore } from '@/stores/auth';
import { Plus, Edit, Trash2, Search } from '@lucide/vue';

const authStore = useAuthStore();
const vehiculos = ref<any[]>([]);
const loading = ref(false);
const searchMarca = ref('');
const searchModelo = ref('');

const showModal = ref(false);
const isEditing = ref(false);
const form = ref<any>({
  id_vehiculo: null,
  marca: '',
  modelo: '',
  anio: new Date().getFullYear(),
  version: '',
  motorizacion: '',
});

// [PANTALLA: Gestionar catálogo de vehículos] Busca por Marca y Modelo -> GET /api/vehiculos
async function loadVehiculos() {
  loading.value = true;
  try {
    const res = await api.get('/vehiculos', {
      params: {
        marca: searchMarca.value,
        modelo: searchModelo.value,
      },
    });
    vehiculos.value = res.data;
  } catch (error) {
    console.error('Error al listar vehículos:', error);
  } finally {
    loading.value = false;
  }
}

// [PANTALLA: Gestionar catálogo de vehículos] BOTÓN: "Registrar vehículo" -> abre modal vacío
function openCreateModal() {
  isEditing.value = false;
  form.value = {
    id_vehiculo: null,
    marca: '',
    modelo: '',
    anio: new Date().getFullYear(),
    version: '',
    motorizacion: '',
  };
  showModal.value = true;
}

// [PANTALLA: Gestionar catálogo de vehículos] BOTÓN: "Editar" -> abre modal precargado
function openEditModal(v: any) {
  isEditing.value = true;
  form.value = { ...v };
  showModal.value = true;
}

// [PANTALLA: Gestionar catálogo de vehículos] BOTÓN: "Guardar" -> POST /api/vehiculos o PUT /api/vehiculos/:id
async function saveVehiculo() {
  try {
    if (isEditing.value) {
      await api.put(`/vehiculos/${form.value.id_vehiculo}`, form.value);
    } else {
      await api.post('/vehiculos', form.value);
    }
    showModal.value = false;
    await loadVehiculos();
  } catch (error: any) {
    alert(error.response?.data?.error || 'Error al guardar vehículo');
  }
}

// [PANTALLA: Gestionar catálogo de vehículos] BOTÓN: Eliminar (ícono papelera) -> DELETE /api/vehiculos/:id
async function deleteVehiculo(v: any) {
  if (!confirm(`¿Eliminar vehículo ${v.marca} ${v.modelo} (${v.anio})?`)) return;
  try {
    await api.delete(`/vehiculos/${v.id_vehiculo}`);
    await loadVehiculos();
  } catch (error: any) {
    alert(error.response?.data?.error || 'Error al eliminar vehículo');
  }
}

onMounted(() => {
  loadVehiculos();
});
</script>

<template>
  <div class="page-container">
    <!-- Cabecera del módulo: título y botón para registrar un nuevo vehículo -->
    <div class="page-header">
      <div>
        <h2 class="page-title">Gestionar catalogo de vehiculos</h2>
        <p class="subtitle">Marca, modelo, año, versión y motorización para compatibilidad de autopartes</p>
      </div>

      <!-- BOTÓN: "Registrar vehículo" -->
      <button v-if="authStore.isAlmacenero" class="btn btn-primary" @click="openCreateModal">
        <Plus :size="16" />
        <span>Registrar autoo</span>
      </button>
    </div>

    <!-- Recuadro de búsqueda: Filtrar vehículos en tiempo real por marca o modelo -->
    <div class="card" style="margin-bottom: 1.25rem;">
      <div class="card-body" style="padding: 0.9rem 1.15rem;">
        <div class="grid grid-cols-2" style="gap: 0.75rem;">
          <div class="form-group" style="margin-bottom: 0;">
            <label class="form-label">Buscar por Marca</label>
            <input
              v-model="searchMarca"
              type="text"
              class="form-control"
              placeholder="Ej: Toyota, Nissan, Suzuki..."
              @input="loadVehiculos"
            />
          </div>
          <div class="form-group" style="margin-bottom: 0;">
            <label class="form-label">Buscar por Modelo</label>
            <input
              v-model="searchModelo"
              type="text"
              class="form-control"
              placeholder="Ej: Hilux, Corolla, Frontier..."
              @input="loadVehiculos"
            />
          </div>
        </div>
      </div>
    </div>

    <!-- Recuadro principal: Tabla del catálogo de vehículos para asociar compatibilidades -->
    <div class="card">
      <div class="card-header">
        <h4 class="card-title">
          <Search :size="16" />
          <span>Vehículos registrados ({{ vehiculos.length }})</span>
        </h4>
      </div>
      <div class="card-body" style="padding: 0;">
        <div class="table-container">
          <table class="table">
            <thead>
              <tr>
                <th>Marca</th>
                <th>Modelo</th>
                <th>Año</th>
                <th>Versión</th>
                <th>Motorización</th>
                <th v-if="authStore.isAlmacenero">Acciones</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="vehiculos.length === 0">
                <td colspan="6" style="text-align: center; padding: 2rem; color: #64748b;">
                  No se encontraron vehículos registrados.
                </td>
              </tr>
              <tr v-for="v in vehiculos" :key="v.id_vehiculo">
                <td><strong>{{ v.marca }}</strong></td>
                <td>{{ v.modelo }}</td>
                <td>{{ v.anio || 'Cualquiera' }}</td>
                <td>{{ v.version || '-' }}</td>
                <td>{{ v.motorizacion || '-' }}</td>
                <td v-if="authStore.isAlmacenero">
                  <div style="display: flex; gap: 0.4rem;">
                    <!-- BOTÓN: "Editar" (vehículo) -->
                    <button class="btn btn-sm btn-outline" @click="openEditModal(v)">
                      <Edit :size="14" /> Editar
                    </button>
                    <!-- BOTÓN: Eliminar vehículo -->
                    <button class="btn btn-sm btn-danger" @click="deleteVehiculo(v)">
                      <Trash2 :size="14" />
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- Recuadro modal: Formulario para crear o modificar datos del vehículo (año >= 1900) -->
    <div v-if="showModal" class="modal-overlay" @click.self="showModal = false">
      <div class="modal-content">
        <div class="modal-header">
          <h3 class="modal-title">{{ isEditing ? 'Editar vehículo' : 'Registrar vehículo' }}</h3>
          <button class="btn btn-outline btn-sm" @click="showModal = false">✕</button>
        </div>
        <form @submit.prevent="saveVehiculo">
          <div class="modal-body">
            <div class="grid grid-cols-2">
              <div class="form-group">
                <label class="form-label">Marca *</label>
                <input v-model="form.marca" type="text" class="form-control" placeholder="Ej: Toyota" required />
              </div>
              <div class="form-group">
                <label class="form-label">Modelo *</label>
                <input v-model="form.modelo" type="text" class="form-control" placeholder="Ej: Hilux" required />
              </div>
            </div>
            <div class="grid grid-cols-2">
              <div class="form-group">
                <label class="form-label">Año</label>
                <input v-model.number="form.anio" type="number" min="1900" max="2035" class="form-control" />
              </div>
              <div class="form-group">
                <label class="form-label">Versión</label>
                <input v-model="form.version" type="text" class="form-control" placeholder="Ej: 4x4 Doble Cabina" />
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">Motorización</label>
              <input v-model="form.motorizacion" type="text" class="form-control" placeholder="Ej: 2.8 Turbo Diésel" />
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
