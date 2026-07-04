import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Base path matches the GitHub Pages URL for this repository.
export default defineConfig({
  plugins: [react()],
  base: '/Large-Matrix-Multiplication-Algorithms/',
})
