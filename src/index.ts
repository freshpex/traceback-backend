import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import path from 'node:path';
import { connectDb } from './config/db.js';
import { env } from './config/env.js';
import { apiRouter } from './routes/index.js';
import { globalRateLimit } from './middleware/rateLimit.js';

const app = express();

app.set('trust proxy', 1);
app.use(
  helmet({
    crossOriginEmbedderPolicy: false,
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        imgSrc: ["'self'", 'data:', 'https:'],
        styleSrc: ["'self'", "'unsafe-inline'"],
        scriptSrc: ["'self'"],
      },
    },
  })
);
app.use(
  cors({
    origin(origin, callback) {
      if (!origin) {
        callback(null, true);
        return;
      }

      const normalized = origin.toLowerCase().replace(/\/+$/, '');
      const explicitMatch = env.frontendOrigins.some((allowed) => allowed.toLowerCase().replace(/\/+$/, '') === normalized);
      const isVercelPreview = normalized.endsWith('.vercel.app');

      if (explicitMatch || isVercelPreview) {
        callback(null, true);
        return;
      }

      callback(null, false);
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(globalRateLimit);
app.use(morgan('combined'));
app.use('/uploads', express.static(path.resolve(process.cwd(), 'uploads')));
app.use('/reports', express.static(path.resolve(process.cwd(), 'reports')));

app.use('/api', apiRouter);

app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  // eslint-disable-next-line no-console
  console.error(err);
  res.status(500).json({ message: 'Internal server error', error: err.message });
});

const bootstrap = async (): Promise<void> => {
  await connectDb();
  app.listen(env.port, () => {
    // eslint-disable-next-line no-console
    console.log(`[server] running at http://localhost:${env.port}`);
  });
};

bootstrap().catch((error) => {
  // eslint-disable-next-line no-console
  console.error('Fatal startup error', error);
  process.exit(1);
});