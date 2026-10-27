import axios from 'axios';
import { clearAuth } from '../utils/auth';

const api = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL || '/api/v1', // sesuaikan dengan URL backend Laravel kamu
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

// Flag untuk mencegah multi-redirect jika terdapat beberapa request bersamaan yang 401
let isRedirecting = false;

// Interceptor response: otomatis redirect ke /login saat token tidak valid atau kadaluarsa (HTTP 401)
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response && error.response.status === 401) {
            // Abaikan jika error 401 berasal dari form submit login (karena username/password salah)
            const isLoginRequest = error.config?.url?.includes('/login');

            if (!isLoginRequest) {
                // Bersihkan token & data user dari localStorage
                clearAuth();

                // Cegah spam redirect jika sudah di /login atau sedang dalam proses redirect
                if (!isRedirecting && !window.location.pathname.includes('/login')) {
                    isRedirecting = true;
                    sessionStorage.setItem('auth_message', 'Sesi login Anda telah berakhir atau token sudah tidak valid. Silakan masuk kembali.');
                    const rawBase = (import.meta.env.VITE_ROUTER_BASE || '').trim();
                    const cleanBase = (rawBase === '/' || !rawBase) ? '' : `/${rawBase.replace(/^\/+|\/+$/g, '')}`;
                    window.location.href = `${cleanBase}/login`;
                }
            }
        }

        return Promise.reject(error);
    }
);

export default api;