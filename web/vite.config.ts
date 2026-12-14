import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Avoid a development-server reload on the first Word or PDF download.
  optimizeDeps: { include: ['docx', 'pdfmake/build/pdfmake', 'pdfmake/build/vfs_fonts'] },
  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: true,
    proxy: { '/api': 'http://127.0.0.1:5260' },
  },
})
