import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vite.dev/config/
export default defineConfig({
    plugins: [react()],
    base: './', // Use relative paths for Electron compatibility
    resolve: {
        alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) }, // Tests import src as @/...
    },
    test: {
        environment: 'jsdom',
        setupFiles: ['./tests/setup.js'],
        include: ['tests/**/*.test.{js,jsx}'],
        testTimeout: 20000, // Characterization tests render the whole game and pass 5 s on a loaded machine
        coverage: {
            provider: 'v8',
            include: ['src/**/*.{js,jsx}'],
            exclude: ['src/app/main.jsx'],
            reporter: ['text-summary', 'html', 'lcov', 'cobertura', 'json-summary'],
            reportsDirectory: 'coverage',
            // Ratchet: raise these after each batch of tests, never lower them without a DEBT entry
            thresholds: {
                lines: 86,
                functions: 60,
                branches: 79,
                statements: 86,
            },
        },
    },
});
