import axios from 'axios';

export const TOKEN_KEY = 'jobhub_token';

/** Instanța Axios a aplicației; adresa API-ului vine din VITE_API_URL. */
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:4000/api',
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(undefined, (error) => {
  // sesiune expirată: anunțăm AuthContext să delogheze utilizatorul
  if (error.response?.status === 401 && localStorage.getItem(TOKEN_KEY)) {
    window.dispatchEvent(new Event('session-expired'));
  }
  return Promise.reject(error);
});

export const errorMessage = (error) =>
  error.response?.data?.message ?? 'Serverul nu răspunde. Încercați din nou.';
