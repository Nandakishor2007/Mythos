import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

function decodeAudioUriComponent() {
  const middleware = (req, _res, next) => {
    if (req.url && req.url.startsWith('/audio/')) {
      try {
        const [pathname, search = ''] = req.url.split('?');
        const decodedPath = decodeURIComponent(pathname);
        req.url = search ? `${encodeURI(decodedPath)}?${search}` : encodeURI(decodedPath);
      } catch {
        // Leave req.url untouched on malformed URI
      }
    }
    next();
  };

  return {
    name: 'decode-audio-uri-component',
    configureServer(server) {
      server.middlewares.use(middleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware);
    },
  };
}

export default defineConfig({
  plugins: [react(), decodeAudioUriComponent()],
});
