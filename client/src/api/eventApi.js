import api from './client.js';

export const eventApi = {
  async getEvents(params = {}) {
    const { data } = await api.get('/events', { params });
    return data.data;
  },
  async getEventById(id) {
    const { data } = await api.get(`/events/${id}`);
    return data.data;
  },
  async registerFree(eventId) {
    const { data } = await api.post('/registrations/free', { eventId });
    return data.data;
  },
  async createEvent(payload) {
    const isFormData = payload instanceof FormData;
    const { data } = await api.post(
      '/events',
      payload,
      isFormData
        ? { headers: { 'Content-Type': 'multipart/form-data' } }
        : undefined
    );
    return data.data;
  },
  async updateEvent(id, payload) {
    const isFormData = payload instanceof FormData;
    const { data } = await api.put(
      `/events/${id}`,
      payload,
      isFormData
        ? { headers: { 'Content-Type': 'multipart/form-data' } }
        : undefined
    );
    return data.data;
  },
  async deleteEvent(id) {
    const { data } = await api.delete(`/events/${id}`);
    return data;
  },
};
