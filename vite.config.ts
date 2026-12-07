import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  // https://kwonbbo.github.io/my-assets-app/
  base: '/my-assets-app/',
  plugins: [react(), tailwindcss()],
})
