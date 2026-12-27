import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// 請將 'golf-mvp' 替換為你的 GitHub Repository 名稱
// 若部署於個人主站 (<username>.github.io)，請將 base 設為 '/'
export default defineConfig(({ command }) => ({
  plugins: [react()],
  base: command === 'build' ? '/golf-mvp/' : '/',
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
}));
