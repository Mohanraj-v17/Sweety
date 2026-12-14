import { defineConfig } from 'vitest/config';

export default defineConfig({
  esbuild: {
    jsx: 'automatic',
  },
  test: {
    environment: 'node',
    globals: true,
    include: ['src/tests/**/*.test.{js,jsx}'],
    setupFiles: ['./src/tests/setup.js'],
  },
});
