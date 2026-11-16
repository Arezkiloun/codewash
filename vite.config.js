import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vite.dev/config/
export default defineConfig({
    plugins: [react()],
    base: './', // Use relative paths for Electron compatibility
    test: {
        environment: 'jsdom',
        setupFiles: ['./src/test/setup.js'],
        include: ['src/**/*.test.{js,jsx}'],
        coverage: {
            provider: 'v8',
            include: ['src/**/*.{js,jsx}'],
            exclude: ['src/**/*.test.{js,jsx}', 'src/test/**', 'src/main.jsx'],
            reporter: ['text-summary', 'html', 'lcov', 'cobertura', 'json-summary'],
            reportsDirectory: 'coverage',
            // Ratchet: raise these after each batch of tests, never lower them without a DEBT entry
            thresholds: {
                lines: 86,
                functions: 49,
                branches: 76,
                statements: 86,
            },
        },
    },
});
