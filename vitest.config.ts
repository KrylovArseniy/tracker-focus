import { defineConfig } from 'vitest/config';

// Отдельный конфиг для тестов
export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    testTimeout: 15000,
  },
});
