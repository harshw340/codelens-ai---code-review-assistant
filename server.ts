import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { connectDB } from './server/src/config/db.js';
import { env, hasMongoUri } from './server/src/config/env.js';
import { createApiApp } from './server/src/app.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer(): Promise<void> {
  if (hasMongoUri()) {
    try {
      await connectDB();
      console.log('Connected to MongoDB Atlas');
    } catch (err) {
      console.error('MongoDB Atlas connection failed:', err);
      process.exit(1);
    }
  } else {
    console.log('Running in preview memory mode (set MONGO_URI to connect MongoDB Atlas)');
  }

  const app = createApiApp();
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = env.PORT || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
