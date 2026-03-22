import dotenv from 'dotenv';
import path from 'node:path';

dotenv.config();

const required = ['MONGO_URI', 'JWT_SECRET', 'ADMIN_EMAIL', 'ADMIN_PASSWORD'] as const;
for (const key of required) {
  if (!process.env[key]) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
}

export const env = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: Number(process.env.PORT ?? 8080),
  mongoUri: process.env.MONGO_URI as string,
  jwtSecret: process.env.JWT_SECRET as string,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '7d',
  adminEmail: process.env.ADMIN_EMAIL as string,
  adminPassword: process.env.ADMIN_PASSWORD as string,
  mailFrom: process.env.MAIL_FROM ?? 'no-reply@Payback.com',
  mailjetApiKey: process.env.MAILJET_API_KEY,
  mailjetApiSecret: process.env.MAILJET_API_SECRET,
  smtpHost: process.env.SMTP_HOST,
  smtpPort: Number(process.env.SMTP_PORT ?? 587),
  smtpUser: process.env.SMTP_USER,
  smtpPass: process.env.SMTP_PASS,
  etherscanApiKey: process.env.ETHERSCAN_API_KEY,
  backendPublicUrl: (process.env.BACKEND_PUBLIC_URL ?? '').trim().replace(/\/+$/, ''),
  frontendUrl: process.env.FRONTEND_URL ?? 'http://localhost:5173',
  uploadsDir: process.env.UPLOADS_DIR ?? path.resolve(process.cwd(), 'uploads'),
  reportsDir: process.env.REPORTS_DIR ?? path.resolve(process.cwd(), 'reports'),
  frontendOrigins: Array.from(
    new Set([
      'http://localhost:5173',
      'http://localhost:4173',
      'https://payback.cam',
      'https://paybacks.vercel.app',
      ...(process.env.FRONTEND_URL ?? '')
        .split(',')
        .map((origin) => origin.trim().replace(/^['\"]|['\"]$/g, '').replace(/\/+$/, ''))
        .filter(Boolean),
    ])
  ),
  maxFileSizeMb: Number(process.env.MAX_FILE_SIZE_MB ?? 10),
};
