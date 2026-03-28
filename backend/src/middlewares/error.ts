import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { logger } from '../utils/logger.js';
import { BizError } from '../utils/http.js';

export function notFound(_req: Request, _res: Response, next: NextFunction) {
  next(new BizError('请求地址不存在', 404));
}

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof ZodError) {
    res.status(422).json({
      code: 422,
      message: err.issues[0]?.message ?? '提交内容格式不正确',
    });
    return;
  }

  if (err instanceof BizError) {
    res.status(err.statusCode).json({
      code: err.statusCode,
      message: err.message,
    });
    return;
  }

  logger.error({ err }, '接口处理失败');
  res.status(500).json({
    code: 500,
    message: '服务暂时不可用，请稍后再试',
  });
}
