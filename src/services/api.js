import axios from 'axios';

let apiHost = import.meta.env.VITE_API_URL;
if (!apiHost || apiHost.includes('YOUR_LOCAL_IP') || apiHost.includes('your_local_ip')) {
  apiHost = import.meta.env.PROD
    ? '/api'
    : `http://${window.location.hostname}:5000/api`;
}

const API_URL = apiHost.endsWith('/api') ? apiHost : `${apiHost}/api`;

const api = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  },
  (error) => Promise.reject(error)
);

// Auth services
export const registerUser = (userData) => api.post('/auth/register', userData);
export const loginUser = (credentials) => api.post('/auth/login', credentials);
export const getCurrentUser = () => api.get('/auth/me');

// User services
export const getUserProfile = (userId) => api.get(`/users/${userId}`);
export const updateUserProfile = (userId, data) => api.patch(`/users/${userId}`, data);
export const getUserStats = (userId) => api.get(`/users/${userId}/stats`);
export const updateUserStats = (userId, data) => api.patch(`/users/${userId}/stats`, data);
export const getUserAchievements = (userId) => api.get(`/users/${userId}/achievements`);
export const addUserXP = (amount) => api.post('/users/xp', { amount });
export const importGuestProgress = (payload) => api.post('/users/import-guest', payload);

// Game services
export const getAllGames = (filters) => api.get('/games', { params: filters });
export const getGame = (gameId) => api.get(`/games/${gameId}`);
export const getGameContent = (gameId, filters) => api.get(`/games/${gameId}/content`, { params: filters });
export const submitGameResults = (gameId, results) => api.post(`/games/${gameId}/results`, results);

// Leaderboard services
export const getGlobalLeaderboard = (params) => api.get('/leaderboards/global', { params });
export const getGameLeaderboard = (gameId, params) => api.get(`/leaderboards/games/${gameId}`, { params });

export default api;
