import api from './client.js';

export const adminApi = {
  async getStats() {
    const { data } = await api.get('/admin/stats');
    return data.data;
  },
  async getRegistrations(params = {}) {
    const { data } = await api.get('/admin/registrations', { params });
    return data.data;
  },
  async verifyTicket(payload) {
    const { data } = await api.post('/admin/tickets/verify', payload);
    return data;
  },
  async checkInTicket(payload) {
    const { data } = await api.post('/admin/tickets/check-in', payload);
    return data;
  },
  async releaseExpired() {
    const { data } = await api.post('/admin/reservations/release-expired');
    return data;
  },
};
