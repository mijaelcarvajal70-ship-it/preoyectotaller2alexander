<script setup lang="ts">
// SECCIÓN DEL MENÚ: CATÁLOGO Y VEHÍCULOS
// PANTALLA: Autopartes y compatibilidad / Buscar repuestos por compatibilidad (/catalogo)
// BOTONES: "Registrar autoparte", "Limpiar", "Mostrar dados de baja",
//          "<N> vehículos", "Editar", "Dar de baja" / "Activar",
//          "Guardar", "Asociar vehículo", "Quitar", "Cerrar"
// CONEXIÓN BACKEND:
//   - server/routes/productos.routes.js -> productos.controller.js -> productos.service.js
//   - server/routes/compatibilidades.routes.js -> compatibilidades.controller.js -> compatibilidades.service.js

import { ref, onMounted } from "vue";
import { api } from "@/services/api";
import { useAuthStore } from "@/stores/auth";
import { Plus, Search, Edit, Car } from "@lucide/vue";

const authStore = useAuthStore();

const productos = ref<any[]>([]);
const categorias = ref<any[]>([]);
const marcas = ref<any[]>([]);
const vehiculos = ref<any[]>([]);
const loading = ref(false);

const searchTexto = ref("");
const filterCategoria = ref("");
const vehiculoMarca = ref("");
const vehiculoModelo = ref("");
const vehiculoAnio = ref("");
const mostrarInactivos = ref(false);

const showModal = ref(false);
const isEditing = ref(false);
const form = ref<any>({
  id_producto: null,
  id_categoria: "",
  id_marca: "",
  codigo: "",
  codigo_barras: "",
  nombre: "",
  descripcion: "",
  precio_compra: 0,
  precio_venta: 0,
  stock_actual: 0,
  stock_minimo: 5,
});

const showCompatModal = ref(false);
const selectedProducto = ref<any>(null);
const compatibilidades = ref<any[]>([]);
const newCompat = ref({
  id_vehiculo: "",
  observaciones: "",
});

async function loadData() {
  loading.value = true;
  try {
    const [catRes, marcasRes, vehRes] = await Promise.all([
      api.get("/categorias"),
      api.get("/marcas"),
      api.get("/vehiculos"),
    ]);
    categorias.value = catRes.data;
    marcas.value = marcasRes.data;
    vehiculos.value = vehRes.data;

    await searchProductos();
  } catch (error) {
    console.error("Error al cargar catálogo:", error);
  } finally {
    loading.value = false;
  }
}

// [PANTALLA: Autopartes y compatibilidad] Filtra por compatibilidad o código/categoría/estado
async function searchProductos() {
  loading.value = true;
  try {
    if (vehiculoMarca.value || vehiculoModelo.value || vehiculoAnio.value) {
      const res = await api.get("/productos/buscar-compatibilidad", {
        params: {
          vehiculo_marca: vehiculoMarca.value,
          vehiculo_modelo: vehiculoModelo.value,
          vehiculo_anio: vehiculoAnio.value,
          id_categoria: filterCategoria.value,
          q: searchTexto.value,
        },
      });
      productos.value = res.data;
    } else {
      const res = await api.get("/productos", {
        params: {
          search: searchTexto.value,
          id_categoria: filterCategoria.value,
          solo_activos: authStore.isAlmacenero && mostrarInactivos.value ? "false" : "true",
        },
      });
      productos.value = res.data;
    }
  } catch (error) {
    console.error("Error al buscar repuestos:", error);
  } finally {
    loading.value = false;
  }
}

// [PANTALLA: Autopartes y compatibilidad] BOTÓN: "Limpiar" -> reinicia filtros de búsqueda
function clearFilters() {
  searchTexto.value = "";
  filterCategoria.value = "";
  vehiculoMarca.value = "";
  vehiculoModelo.value = "";
  vehiculoAnio.value = "";
  mostrarInactivos.value = false;
  searchProductos();
}

// [PANTALLA: Autopartes y compatibilidad] BOTÓN: "Registrar autoparte" -> abre modal vacío
function openCreateModal() {
  isEditing.value = false;
  form.value = {
    id_producto: null,
    id_categoria: categorias.value[0]?.id_categoria || "",
    id_marca: marcas.value[0]?.id_marca || "",
    codigo: "",
    codigo_barras: "",
    nombre: "",
    descripcion: "",
    precio_compra: 0,
    precio_venta: 0,
    stock_actual: 0,
    stock_minimo: 5,
  };
  showModal.value = true;
}

// [PANTALLA: Autopartes y compatibilidad] BOTÓN: "Editar" (autoparte) -> abre modal precargado
function openEditModal(prod: any) {
  isEditing.value = true;
  form.value = {
    id_producto: prod.id_producto,
    id_categoria: prod.id_categoria,
    id_marca: prod.id_marca,
    codigo: prod.codigo,
    codigo_barras: prod.codigo_barras || "",
    nombre: prod.nombre,
    descripcion: prod.descripcion || "",
    precio_compra: prod.precio_compra,
    precio_venta: prod.precio_venta,
    stock_actual: prod.stock_actual,
    stock_minimo: prod.stock_minimo,
  };
  showModal.value = true;
}

// [PANTALLA: Autopartes y compatibilidad] BOTÓN: "Guardar" (autoparte) -> POST /api/productos o PUT /api/productos/:id
async function saveProducto() {
  try {
    if (isEditing.value) {
      await api.put(`/productos/${form.value.id_producto}`, form.value);
    } else {
      await api.post("/productos", form.value);
    }
    showModal.value = false;
    await searchProductos();
  } catch (error: any) {
    alert(error.response?.data?.error || "Error al guardar producto");
  }
}

// [PANTALLA: Autopartes y compatibilidad] BOTÓN: "Dar de baja" / "Activar" -> PATCH /api/productos/:id/toggle
async function toggleEstado(prod: any) {
  if (!confirm(`¿Cambiar el estado de "${prod.nombre}"?`)) return;
  try {
    await api.patch(`/productos/${prod.id_producto}/toggle`);
    await searchProductos();
  } catch {
    alert("Error al cambiar estado");
  }
}

// [PANTALLA: Autopartes y compatibilidad] BOTÓN: "<N> vehículos" -> abre modal de compatibilidades
async function openCompatModal(prod: any) {
  selectedProducto.value = prod;
  newCompat.value = { id_vehiculo: "", observaciones: "" };
  try {
    const res = await api.get(`/compatibilidades/producto/${prod.id_producto}`);
    compatibilidades.value = res.data;
    showCompatModal.value = true;
  } catch {
    alert("Error al cargar compatibilidades");
  }
}

// [PANTALLA: Autopartes y compatibilidad] BOTÓN: "Asociar vehículo" -> POST /api/compatibilidades
async function addCompatibilidad() {
  if (!newCompat.value.id_vehiculo) {
    alert("Seleccione un vehículo");
    return;
  }
  try {
    await api.post("/compatibilidades", {
      id_producto: selectedProducto.value.id_producto,
      id_vehiculo: newCompat.value.id_vehiculo,
      observaciones: newCompat.value.observaciones,
    });
    const res = await api.get(`/compatibilidades/producto/${selectedProducto.value.id_producto}`);
    compatibilidades.value = res.data;
    newCompat.value = { id_vehiculo: "", observaciones: "" };
    await searchProductos();
  } catch (error: any) {
    alert(error.response?.data?.error || "Error al asignar compatibilidad");
  }
}

// [PANTALLA: Autopartes y compatibilidad] BOTÓN: "Quitar" (compatibilidad) -> DELETE /api/compatibilidades/:id
async function removeCompatibilidad(id: number) {
  if (!confirm("¿Eliminar esta compatibilidad vehicular?")) return;
  try {
    await api.delete(`/compatibilidades/${id}`);
    compatibilidades.value = compatibilidades.value.filter((c) => c.id_compatibilidad !== id);
    await searchProductos();
  } catch {
    alert("Error al eliminar compatibilidad");
  }
}

onMounted(() => {
  loadData();
});
</script>

<template>
  <div class="page-container">
    <!-- Cabecera del módulo: título y botón para registrar autoparte (solo Admin/Almacenero) -->
    <div class="page-header">
      <div>
        <h2 class="page-title">Gestionar catalogo de autopartes</h2>
        <p class="subtitle">Administración de repuestos y búsqueda por compatibilidad vehicular</p>
      </div>

      <!-- BOTÓN: "Registrar autoparte" -->
      <button v-if="authStore.isAlmacenero" class="btn btn-primary" @click="openCreateModal">
        <Plus :size="16" />
        <span>Registrar autoparte</span>
      </button>
    </div>

    <!-- Recuadro de filtros: Buscar por marca/modelo/año del vehículo, categoría, código o mostrar dados de baja -->
    <div class="card" style="margin-bottom: 1.25rem">
      <div class="card-header" style="background-color: #f8fafc; padding: 0.7rem 1rem">
        <span class="card-title" style="font-size: 0.9rem">
          <Search :size="15" />
          <span>Buscar repuestos por compatibilidad</span>
        </span>
        <div style="display: flex; align-items: center; gap: 0.75rem">
          <!-- CASILLA: "Mostrar dados de baja" (solo_activos=false) -->
          <label
            v-if="authStore.isAlmacenero"
            style="
              display: flex;
              align-items: center;
              gap: 0.35rem;
              font-size: 0.8rem;
              color: #475569;
              cursor: pointer;
            "
          >
            <input v-model="mostrarInactivos" type="checkbox" @change="searchProductos" />
            <span>Mostrar dados de baja</span>
          </label>
          <!-- BOTÓN: "Limpiar" (filtros) -->
          <button class="btn btn-sm btn-outline" @click="clearFilters">Limpiar</button>
        </div>
      </div>
      <div class="card-body" style="padding: 0.9rem 1rem">
        <div class="grid" style="grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 0.65rem">
          <div class="form-group" style="margin-bottom: 0">
            <label class="form-label">Marca Vehículo</label>
            <input
              v-model="vehiculoMarca"
              type="text"
              class="form-control"
              placeholder="Ej: Toyota"
              @input="searchProductos"
            />
          </div>
          <div class="form-group" style="margin-bottom: 0">
            <label class="form-label">Modelo Vehículo</label>
            <input
              v-model="vehiculoModelo"
              type="text"
              class="form-control"
              placeholder="Ej: Hilux"
              @input="searchProductos"
            />
          </div>
          <div class="form-group" style="margin-bottom: 0">
            <label class="form-label">Año</label>
            <input
              v-model="vehiculoAnio"
              type="number"
              class="form-control"
              placeholder="Ej: 2020"
              @input="searchProductos"
            />
          </div>
          <div class="form-group" style="margin-bottom: 0">
            <label class="form-label">Categoría</label>
            <select v-model="filterCategoria" class="form-select" @change="searchProductos">
              <option value="">Todas</option>
              <option v-for="c in categorias" :key="c.id_categoria" :value="c.id_categoria">
                {{ c.nombre }}
              </option>
            </select>
          </div>
          <div class="form-group" style="margin-bottom: 0">
            <label class="form-label">Código o Nombre</label>
            <input
              v-model="searchTexto"
              type="text"
              class="form-control"
              placeholder="Código, nombre..."
              @input="searchProductos"
            />
          </div>
        </div>
      </div>
    </div>

    <!-- Recuadro principal: Tabla de autopartes con vehículos compatibles, precio, stock, estado y acciones -->
    <div class="card">
      <div class="card-header">
        <h4 class="card-title">Autopartes ({{ productos.length }})</h4>
      </div>
      <div class="card-body" style="padding: 0">
        <div class="table-container">
          <table class="table">
            <thead>
              <tr>
                <th>Código</th>
                <th>Autoparte</th>
                <th>Categoría / Marca</th>
                <th>Vehículos Compatibles</th>
                <th>Precio Venta</th>
                <th>Stock</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="productos.length === 0">
                <td colspan="8" style="text-align: center; padding: 2rem; color: #64748b">
                  No se encontraron autopartes.
                </td>
              </tr>
              <tr v-for="p in productos" :key="p.id_producto">
                <td>
                  <strong>{{ p.codigo }}</strong>
                </td>
                <td>
                  <strong>{{ p.nombre }}</strong>
                </td>
                <td>
                  <div>{{ p.categoria_nombre }}</div>
                  <small style="color: #64748b">{{ p.marca_nombre }}</small>
                </td>
                <td style="max-width: 240px">
                  <div
                    v-if="p.vehiculos_compatibles"
                    style="font-size: 0.78rem; color: #0369a1; margin-bottom: 0.25rem"
                  >
                    {{ p.vehiculos_compatibles }}
                  </div>
                  <!-- BOTÓN: "<N> vehículos" (ver/asociar vehículos compatibles) -->
                  <button class="btn btn-sm btn-outline" @click="openCompatModal(p)">
                    <Car :size="13" />
                    <span>{{ p.cantidad_compatibles || 0 }} vehículos</span>
                  </button>
                </td>
                <td>
                  <strong style="color: #0284c7">Bs {{ Number(p.precio_venta).toFixed(2) }}</strong>
                </td>
                <td>
                  <span
                    class="badge"
                    :class="{
                      'badge-danger': p.stock_actual === 0,
                      'badge-warning': p.stock_actual > 0 && p.stock_actual <= p.stock_minimo,
                      'badge-success': p.stock_actual > p.stock_minimo,
                    }"
                  >
                    {{ p.stock_actual }} un.
                  </span>
                </td>
                <td>
                  <span class="badge" :class="p.estado ? 'badge-success' : 'badge-danger'">
                    {{ p.estado ? "Activo" : "Baja" }}
                  </span>
                </td>
                <td>
                  <div v-if="authStore.isAlmacenero" style="display: flex; gap: 0.35rem">
                    <!-- BOTÓN: "Editar" (autoparte) -->
                    <button class="btn btn-sm btn-outline" @click="openEditModal(p)">
                      <Edit :size="13" /> Editar
                    </button>
                    <!-- BOTÓN: "Dar de baja" / "Activar" (autoparte) -->
                    <button
                      class="btn btn-sm"
                      :class="p.estado ? 'btn-danger' : 'btn-success'"
                      @click="toggleEstado(p)"
                    >
                      {{ p.estado ? "Dar de baja" : "Activar" }}
                    </button>
                  </div>
                  <span v-else style="font-size: 0.75rem; color: #64748b">Solo consulta</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- Recuadro modal 1: Formulario para crear o modificar datos y precios de una autoparte (CU-07) -->
    <div v-if="showModal" class="modal-overlay" @click.self="showModal = false">
      <div class="modal-content modal-lg">
        <div class="modal-header">
          <h3 class="modal-title">{{ isEditing ? "Editar autoparte" : "Registrar autoparte" }}</h3>
          <button class="btn btn-outline btn-sm" @click="showModal = false">✕</button>
        </div>
        <form @submit.prevent="saveProducto">
          <div class="modal-body">
            <div class="grid grid-cols-2">
              <div class="form-group">
                <label class="form-label">Categoría *</label>
                <select v-model="form.id_categoria" class="form-select" required>
                  <option v-for="c in categorias" :key="c.id_categoria" :value="c.id_categoria">
                    {{ c.nombre }}
                  </option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Marca *</label>
                <select v-model="form.id_marca" class="form-select" required>
                  <option v-for="m in marcas" :key="m.id_marca" :value="m.id_marca">
                    {{ m.nombre }}
                  </option>
                </select>
              </div>
            </div>

            <div class="grid grid-cols-2">
              <div class="form-group">
                <label class="form-label">Código Único *</label>
                <input v-model="form.codigo" type="text" class="form-control" required />
              </div>
              <div class="form-group">
                <label class="form-label">Código de Barras (Opcional)</label>
                <input v-model="form.codigo_barras" type="text" class="form-control" />
              </div>
            </div>

            <div class="form-group">
              <label class="form-label">Nombre de la Autoparte *</label>
              <input v-model="form.nombre" type="text" class="form-control" required />
            </div>

            <div class="form-group">
              <label class="form-label">Descripción</label>
              <textarea v-model="form.descripcion" class="form-control"></textarea>
            </div>

            <div class="grid grid-cols-4">
              <div class="form-group">
                <label class="form-label">Precio Compra (Bs) *</label>
                <input
                  v-model.number="form.precio_compra"
                  type="number"
                  step="0.01"
                  min="0"
                  class="form-control"
                  required
                />
              </div>
              <div class="form-group">
                <label class="form-label">Precio Venta (Bs) *</label>
                <input
                  v-model.number="form.precio_venta"
                  type="number"
                  step="0.01"
                  min="0"
                  class="form-control"
                  required
                />
              </div>
              <div v-if="!isEditing" class="form-group">
                <label class="form-label">Stock Inicial</label>
                <input
                  v-model.number="form.stock_actual"
                  type="number"
                  min="0"
                  class="form-control"
                  required
                />
              </div>
              <div class="form-group">
                <label class="form-label">Stock Mínimo *</label>
                <input
                  v-model.number="form.stock_minimo"
                  type="number"
                  min="0"
                  class="form-control"
                  required
                />
              </div>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" @click="showModal = false">
              Cancelar
            </button>
            <button type="submit" class="btn btn-primary">Guardar</button>
          </div>
        </form>
      </div>
    </div>

    <!-- Recuadro modal 2: Gestión de compatibilidad vehicular asociada a la autoparte seleccionada -->
    <div
      v-if="showCompatModal && selectedProducto"
      class="modal-overlay"
      @click.self="showCompatModal = false"
    >
      <div class="modal-content modal-lg">
        <div class="modal-header">
          <h3 class="modal-title">Compatibilidad vehicular — {{ selectedProducto.nombre }}</h3>
          <button class="btn btn-outline btn-sm" @click="showCompatModal = false">✕</button>
        </div>
        <div class="modal-body">
          <div
            v-if="authStore.isAlmacenero"
            class="card"
            style="padding: 0.9rem; margin-bottom: 1rem; background-color: #f8fafc"
          >
            <div class="grid grid-cols-3" style="gap: 0.5rem; align-items: flex-end">
              <div class="form-group" style="margin-bottom: 0">
                <label class="form-label">Vehículo</label>
                <select v-model="newCompat.id_vehiculo" class="form-select">
                  <option value="">-- Seleccionar --</option>
                  <option v-for="v in vehiculos" :key="v.id_vehiculo" :value="v.id_vehiculo">
                    {{ v.marca }} {{ v.modelo }} {{ v.anio ? `(${v.anio})` : "" }}
                  </option>
                </select>
              </div>
              <div class="form-group" style="margin-bottom: 0">
                <label class="form-label">Observaciones</label>
                <input
                  v-model="newCompat.observaciones"
                  type="text"
                  class="form-control"
                  placeholder="Ej: Eje delantero"
                />
              </div>
              <!-- BOTÓN: "Asociar vehículo" -->
              <button type="button" class="btn btn-success" @click="addCompatibilidad">
                Asociar vehículo
              </button>
            </div>
          </div>

          <table class="table">
            <thead>
              <tr>
                <th>Vehículo</th>
                <th>Versión / Motor</th>
                <th>Observaciones</th>
                <th v-if="authStore.isAlmacenero">Acción</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="compatibilidades.length === 0">
                <td colspan="4" style="text-align: center; color: #64748b; padding: 1.25rem">
                  Sin vehículos asociados.
                </td>
              </tr>
              <tr v-for="c in compatibilidades" :key="c.id_compatibilidad">
                <td>
                  <strong>{{ c.vehiculo_marca }} {{ c.vehiculo_modelo }}</strong> ({{
                    c.vehiculo_anio || "-"
                  }})
                </td>
                <td>{{ c.vehiculo_version || "" }} {{ c.vehiculo_motorizacion || "" }}</td>
                <td>{{ c.observaciones || "-" }}</td>
                <td v-if="authStore.isAlmacenero">
                  <button
                    class="btn btn-sm btn-danger"
                    @click="removeCompatibilidad(c.id_compatibilidad)"
                  >
                    Quitar
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary" @click="showCompatModal = false">Cerrar</button>
        </div>
      </div>
    </div>
  </div>
</template>
