import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'jsdom',
    include: [
      'tests/unit/**/*.test.js',
      'tests/property/**/*.test.js',
      'tests/smoke/**/*.test.js',
    ],
    globals: true,
  },
});
