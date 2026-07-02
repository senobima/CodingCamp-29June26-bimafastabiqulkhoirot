<<<<<<< HEAD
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
=======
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
>>>>>>> dc941aa20d5e0a686ec3a949718d36feb86f3c7f
