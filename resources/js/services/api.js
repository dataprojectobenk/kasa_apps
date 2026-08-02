import axios from 'axios';

const api = axios.create({
    baseURL: '/api/v1', // sesuaikan dengan URL backend Laravel kamu
    headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
    },
});

// Interceptor untuk otomatis menyisipkan Token Sanctum
api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('token');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => Promise.reject(error)
);

export default api;