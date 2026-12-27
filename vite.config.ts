import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { cpSync } from 'node:fs'

export default defineConfig(({ command, isPreview }) => {
  cpSync('node_modules/@mediapipe/tasks-vision/wasm', 'public/vision', { recursive: true })
  return {
    plugins: [react(),tailwindcss()],
    base: command === 'build' || isPreview ? '/Golf_Stimulator/' : '/',
    build: { outDir:'dist', sourcemap:false },
  }
})
