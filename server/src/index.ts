import Fastify from 'fastify';
import { config } from './config.js';
import { authPlugin } from './plugins/auth.js';
import { corsPlugin } from './plugins/cors.js';
import { authRoutes } from './routes/auth.js';
import { drawingRoutes } from './routes/drawings.js';
import { fileRoutes } from './routes/files.js';

async function start() {
  const app = Fastify({ logger: true });

  // Register plugins
  await app.register(corsPlugin);
  await app.register(authPlugin);

  // Register routes
  await app.register(authRoutes);
  await app.register(drawingRoutes);
  await app.register(fileRoutes);

  // Health check
  app.get('/health', async () => ({ status: 'ok' }));

  try {
    await app.listen({ port: config.port, host: config.host });
    console.log(`Server running on http://${config.host}:${config.port}`);
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
}

start();
