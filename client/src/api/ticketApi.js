import api from './client.js';

export const ticketApi = {
  async getMyTickets() {
    const { data } = await api.get('/tickets/my');
    return data.data;
  },
  async getTicketByCode(ticketCode) {
    const { data } = await api.get(`/tickets/${encodeURIComponent(ticketCode)}`);
    return data.data;
  },
  async createPaymentOrder(eventId) {
    const { data } = await api.post('/payments/create-order', { eventId });
    return data.data;
  },
  async verifyPayment(payload) {
    const { data } = await api.post('/payments/verify', payload);
    return data.data;
  },
  async failPayment(razorpay_order_id) {
    const { data } = await api.post('/payments/fail', { razorpay_order_id });
    return data;
  },
  async emailTicket(ticketCode) {
    const { data } = await api.post(`/tickets/${encodeURIComponent(ticketCode)}/email`);
    return data;
  },
  async cancelEnrollment(ticketCode) {
    const { data } = await api.post(`/tickets/${encodeURIComponent(ticketCode)}/cancel`);
    return data;
  },
};
