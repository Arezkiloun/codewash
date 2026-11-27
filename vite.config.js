import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Dev only: Vite injects an inline script that the CSP meta tag blocks.
// The production build keeps the CSP.
const devWithoutCsp = () => ({
    name: 'dev-without-csp',
    apply: 'serve',
    transformIndexHtml(html) {
        return html.replace(/<meta\s+http-equiv="Content-Security-Policy"[\s\S]*?\/>/, '');
    },
});

// https://vite.dev/config/
export default defineConfig({
    plugins: [react(), devWithoutCsp()],
    base: './', // Use relative paths for Electron compatibility
    resolve: {
        alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) }, // Tests import src as @/...
    },
    test: {
        environment: 'jsdom',
        setupFiles: ['./tests/setup.js'],
        include: ['tests/**/*.test.{js,jsx}'],
        reporters: ['default', './tests/reporter.js'], // Adds the success rate and coverage summary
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
