import axiosInstance from '../api/axiosInstance';

export const authService = {
  async register(userData) {
    const response = await axiosInstance.post('/auth/register', userData);
    return response.data;
  },

  async login(email, password) {
    const response = await axiosInstance.post('/auth/login', {
      email,
      password
    });
    return response.data;
  },

  async getMe() {
    const response = await axiosInstance.get('/users/me');
    return response.data;
  }
};


