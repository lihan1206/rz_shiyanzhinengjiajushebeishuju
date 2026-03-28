import { env } from './config/env.js';
import { createApp } from './app.js';
import { logger } from './utils/logger.js';
import { prisma } from './lib/prisma.js';

const app = createApp();

async function boot() {
  await prisma.$connect();
  app.listen(env.PORT, '0.0.0.0', () => {
    logger.info({ port: env.PORT }, '服务启动完成');
  });
}

boot().catch((error) => {
  logger.error({ err: error }, '服务启动失败');
  process.exit(1);
});
