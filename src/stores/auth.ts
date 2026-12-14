import { defineStore } from 'pinia';
import { api } from '@/services/api';
import type { UsuarioDTO } from '@/dto';

export type User = UsuarioDTO;

export const useAuthStore = defineStore('auth', {
  state: () => ({
    token: localStorage.getItem('token') || '',
    user: JSON.parse(localStorage.getItem('user') || 'null') as User | null,
    loading: false,
    error: '',
  }),

  getters: {
    isAuthenticated: (state) => !!state.token && !!state.user,
    isAdmin: (state) => state.user?.rol_nombre === 'Administrador',
    isVendedor: (state) => state.user?.rol_nombre === 'Vendedor' || state.user?.rol_nombre === 'Administrador',
    isAlmacenero: (state) => state.user?.rol_nombre === 'Almacenero' || state.user?.rol_nombre === 'Administrador',
    userName: (state) => (state.user ? `${state.user.nombre} ${state.user.apellido}` : ''),
    roleName: (state) => state.user?.rol_nombre || '',
  },

  actions: {
    async login(username: string, password: string) {
      this.loading = true;
      this.error = '';
      try {
        const response = await api.post('/auth/login', { username, password });
        this.token = response.data.token;
        this.user = response.data.user;

        localStorage.setItem('token', this.token);
        localStorage.setItem('user', JSON.stringify(this.user));

        return true;
      } catch (err: any) {
        this.error = err.response?.data?.error || 'Error al iniciar sesión.';
        return false;
      } finally {
        this.loading = false;
      }
    },

    logout(reason?: string) {
      this.token = '';
      this.user = null;
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      if (reason === 'timeout') {
        window.location.href = '/login?timeout=1';
      } else if (reason === 'expired') {
        window.location.href = '/login?expired=1';
      } else {
        window.location.href = '/login';
      }
    },

    async checkAuth() {
      if (!this.token) return false;
      try {
        const response = await api.get('/auth/me');
        this.user = response.data;
        localStorage.setItem('user', JSON.stringify(this.user));
        return true;
      } catch {
        this.logout('expired');
        return false;
      }
    },
  },
});
