import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import path from 'node:path';

// Testes automatizados do front-end (Parte 29 do Plano de Atualizações 2).
// Lógica pura roda em node; componentes rodam em jsdom (o ambiente é escolhido por arquivo,
// com o comentário `// @vitest-environment jsdom` na primeira linha).
export default defineConfig({
  plugins: [react()],
  resolve: { alias: { '@': path.resolve(__dirname, 'src') } },
  test: {
    environment: 'node',
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['./vitest.setup.ts'],
    css: false,
  },
});
