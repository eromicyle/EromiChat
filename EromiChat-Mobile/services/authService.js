import api from './api';

export const authService = {
  register: (data) =>
    api.post('/auth/register', data),

  verifyEmail: (token) =>
    api.get(`/auth/verify/${token}`),

  login: (data) =>
    api.post('/auth/login', data),

  refreshToken: (refreshToken) =>
    api.post('/auth/refresh', { refreshToken }),

  logout: () =>
    api.post('/auth/logout'),
};
