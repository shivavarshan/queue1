import axiosInstance from '../api/axiosInstance';

export const ticketService = {
  async createTicket(ticketData) {
    const response = await axiosInstance.post('/tickets', ticketData);
    return response.data;
  },

  async getTickets(params = {}) {
    const response = await axiosInstance.get('/tickets', { params });
    return response.data;
  },

  async getTicketById(ticketId) {
    const response = await axiosInstance.get(`/tickets/${ticketId}`);
    return response.data;
  },

  async claimTicket(ticketId) {
    const response = await axiosInstance.post(`/tickets/${ticketId}/claim`);
    return response.data;
  },

  async resolveTicket(ticketId, resolution) {
    const response = await axiosInstance.post(`/tickets/${ticketId}/resolve`, {
      resolution
    });
    return response.data;
  },

  async cancelTicket(ticketId) {
    const response = await axiosInstance.delete(`/tickets/${ticketId}`);
    return response.data;
  }
};


