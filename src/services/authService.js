import axiosInstance from '../api/axiosInstance';

export const authService = {
  /**
   * Login user via POST /api/login
   * @param {Object} credentials - { email, password }
   */
  login: async ({ email, password }) => {
    return await axiosInstance.post('/login', { email, password });
  },

  /**
   * Register user via POST /api/register
   * @param {Object} payload - { name, email, password, phone?, address? }
   */
  register: async ({ name, email, password, phone, address }) => {
    return await axiosInstance.post('/register', {
      name,
      email,
      password,
      phone: phone || null,
      address: address || null,
    });
  },

  /**
   * Fetch logged-in user profile via GET /api/get_profile
   */
  getProfile: async () => {
    return await axiosInstance.get('/get_profile');
  },
};

export default authService;
