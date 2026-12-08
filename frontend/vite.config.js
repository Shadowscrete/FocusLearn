import { defineConfig } from 'vite';

export default defineConfig({
  server: {
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8080',
        changeOrigin: true,
        configure(proxy) {
          proxy.on('error', (_error, _request, response) => {
            if (typeof response?.writeHead !== 'function' || response.headersSent || response.writableEnded) return;
            response.writeHead(503, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }).end(
              JSON.stringify({ message: 'The FocusLearn backend is unavailable. Check the startup terminal and try again.' }),
            );
          });
        },
      },
    },
  },
});
