import { createRouter, createWebHistory } from 'vue-router';
import { useAuthStore } from '@/stores/auth';

import LoginView from '@/views/LoginView.vue';
import CatalogoView from '@/views/CatalogoView.vue';
import VehiculosView from '@/views/VehiculosView.vue';
import CategoriasMarcasView from '@/views/CategoriasMarcasView.vue';
import InventarioView from '@/views/InventarioView.vue';
import KardexView from '@/views/KardexView.vue';
import ProveedoresView from '@/views/ProveedoresView.vue';
import ComprasView from '@/views/ComprasView.vue';
import ClientesView from '@/views/ClientesView.vue';
import PuntoVentaView from '@/views/PuntoVentaView.vue';
import VentasHistorialView from '@/views/VentasHistorialView.vue';
import CajaDiariaView from '@/views/CajaDiariaView.vue';
import ReportesView from '@/views/ReportesView.vue';
import UsuariosView from '@/views/UsuariosView.vue';

export function getHomeRouteForRole(role: string): string {
  if (role === 'Almacenero') return '/inventario';
  return '/punto-venta';
}

// Mapa de rutas (URLs) del Frontend conectadas a cada pantalla del menú lateral
const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    // PANTALLA: Iniciar sesión (CU-01)
    {
      path: '/login',
      name: 'login',
      component: LoginView,
      meta: { public: true, title: 'Iniciar sesión' },
    },
    {
      path: '/',
      redirect: () => {
        const authStore = useAuthStore();
        return authStore.isAuthenticated ? getHomeRouteForRole(authStore.roleName) : '/login';
      },
    },
    // SECCIÓN: SEGURIDAD Y ACCESO | PANTALLA: Gestionar usuarios y roles
    {
      path: '/usuarios',
      name: 'usuarios',
      component: UsuariosView,
      meta: {
        roles: ['Administrador'],
        title: 'Gestionar usuarios y roles',
      },
    },
    // SECCIÓN: CATÁLOGO Y VEHÍCULOS | PANTALLA: Gestionar categorías de productos
    {
      path: '/categorias-marcas',
      name: 'categorias-marcas',
      component: CategoriasMarcasView,
      meta: {
        roles: ['Administrador', 'Almacenero'],
        title: 'Gestionar categorías de productos',
      },
    },
    // SECCIÓN: CATÁLOGO Y VEHÍCULOS | PANTALLA: Gestionar catálogo de vehículos
    {
      path: '/vehiculos',
      name: 'vehiculos',
      component: VehiculosView,
      meta: {
        roles: ['Administrador', 'Almacenero'],
        title: 'Gestionar catálogo de vehículos',
      },
    },
    // SECCIÓN: CATÁLOGO Y VEHÍCULOS | PANTALLA: Autopartes y compatibilidad
    {
      path: '/catalogo',
      name: 'catalogo',
      component: CatalogoView,
      meta: {
        title: 'Autopartes y compatibilidad',
      },
    },
    // SECCIÓN: INVENTARIOS Y ALMACÉN | PANTALLA: Existencias y movimientos
    {
      path: '/inventario',
      name: 'inventario',
      component: InventarioView,
      meta: {
        roles: ['Administrador', 'Almacenero'],
        title: 'Existencias y movimientos',
      },
    },
    // SECCIÓN: INVENTARIOS Y ALMACÉN | PANTALLA: Historial de movimientos (Kardex)
    {
      path: '/kardex',
      name: 'kardex',
      component: KardexView,
      meta: {
        roles: ['Administrador', 'Almacenero'],
        title: 'Historial de movimientos (Kardex)',
      },
    },
    // SECCIÓN: PROVEEDORES Y ABASTECIMIENTO | PANTALLA: Proveedores y autopartes
    {
      path: '/proveedores',
      name: 'proveedores',
      component: ProveedoresView,
      meta: {
        roles: ['Administrador', 'Almacenero'],
        title: 'Proveedores y autopartes',
      },
    },
    // SECCIÓN: PROVEEDORES Y ABASTECIMIENTO | PANTALLA: Ingreso de mercadería
    {
      path: '/compras',
      name: 'compras',
      component: ComprasView,
      meta: {
        roles: ['Administrador', 'Almacenero'],
        title: 'Ingreso de mercadería',
      },
    },
    // SECCIÓN: CLIENTES | PANTALLA: Gestionar clientes
    {
      path: '/clientes',
      name: 'clientes',
      component: ClientesView,
      meta: {
        roles: ['Administrador', 'Vendedor'],
        title: 'Gestionar clientes',
      },
    },
    // SECCIÓN: VENTAS, FACTURACIÓN Y CAJA | PANTALLA: Carrito y registrar venta
    {
      path: '/punto-venta',
      name: 'punto-venta',
      component: PuntoVentaView,
      meta: {
        roles: ['Administrador', 'Vendedor'],
        title: 'Carrito y registrar venta',
      },
    },
    // SECCIÓN: VENTAS, FACTURACIÓN Y CAJA | PANTALLA: Historial de transacciones
    {
      path: '/ventas',
      name: 'ventas',
      component: VentasHistorialView,
      meta: {
        roles: ['Administrador', 'Vendedor'],
        title: 'Historial de transacciones',
      },
    },
    // SECCIÓN: VENTAS, FACTURACIÓN Y CAJA | PANTALLA: Consultar flujo de caja diario
    {
      path: '/caja-diaria',
      name: 'caja-diaria',
      component: CajaDiariaView,
      meta: {
        roles: ['Administrador', 'Vendedor'],
        title: 'Consultar flujo de caja diario',
      },
    },
    // SECCIÓN: REPORTES Y EXPORTACIÓN | PANTALLA: Generar y exportar reportes
    {
      path: '/reportes',
      name: 'reportes',
      component: ReportesView,
      meta: {
        roles: ['Administrador', 'Almacenero'],
        title: 'Generar y exportar reportes',
      },
    },
    {
      path: '/:pathMatch(.*)*',
      redirect: () => {
        const authStore = useAuthStore();
        return authStore.isAuthenticated ? getHomeRouteForRole(authStore.roleName) : '/login';
      },
    },
  ],
});

router.beforeEach((to, from, next) => {
  const authStore = useAuthStore();
  const isPublic = to.meta.public;

  if (!isPublic && !authStore.isAuthenticated) {
    return next('/login');
  }

  if (to.path === '/login' && authStore.isAuthenticated) {
    return next(getHomeRouteForRole(authStore.roleName));
  }

  if (to.meta.roles && Array.isArray(to.meta.roles)) {
    const userRole = authStore.roleName;
    if (!to.meta.roles.includes(userRole) && userRole !== 'Administrador') {
      alert(`Acceso no autorizado para el rol "${userRole}".`);
      return next(from.path || getHomeRouteForRole(userRole));
    }
  }

  next();
});

export default router;
