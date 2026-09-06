import { defineConfig, loadEnv } from 'vite';
import laravel from 'laravel-vite-plugin';
import { bunny } from 'laravel-vite-plugin/fonts';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
    // Membaca file .env sesuai mode (development / production)
    const env = loadEnv(mode, process.cwd(), '');

    // Jika VITE_ROUTER_BASE diset (misal '/kantin'), base menjadi '/kantin/build/'
    // Jika tidak diset atau '/', default tetap 'build/'
    const baseFolder = env.VITE_ROUTER_BASE && env.VITE_ROUTER_BASE !== '/'
        ? `${env.VITE_ROUTER_BASE.replace(/^\/|\/$/g, '')}/build/`
        : 'build/';

    return {
        base: `/${baseFolder}`,
        plugins: [
            laravel({
                input: ['resources/css/app.css', 'resources/js/app.jsx'],
                refresh: true,
                fonts: [
                    bunny('Instrument Sans', {
                        weights: [400, 500, 600],
                    }),
                ],
            }),
            tailwindcss(),
            react(),
        ],
        server: {
            watch: {
                ignored: ['**/storage/framework/views/**'],
            },
        },
    };
});