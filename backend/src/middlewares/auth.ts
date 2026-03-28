import type { NextFunction, Request, Response } from 'express';
import { BizError } from '../utils/http.js';
import { verifyToken } from '../utils/jwt.js';

declare global {
  namespace Express {
    interface Request {
      authUser?: {
        userId: string;
        account: string;
        name: string;
        role: 'ADMIN' | 'OPERATOR';
      };
    }
  }
}

export function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const token = req.headers.authorization?.replace('Bearer ', '').trim();

  if (!token) {
    next(new BizError('请先登录后再继续操作', 401));
    return;
  }

  try {
    req.authUser = verifyToken(token);
    next();
  } catch {
    next(new BizError('登录状态已失效，请重新登录', 401));
  }
}

export function requireAdmin(req: Request, _res: Response, next: NextFunction) {
  if (req.authUser?.role !== 'ADMIN') {
    next(new BizError('当前账号没有管理权限', 403));
    return;
  }

  next();
}
