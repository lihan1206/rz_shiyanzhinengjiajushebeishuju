import { Router } from 'express';
import { ok } from '../../utils/http.js';
import { validateBody } from '../../middlewares/validate.js';
import { loginSchema, registerSchema } from './auth.schema.js';
import { loginUser, registerUser } from './auth.service.js';

export const authRouter = Router();

authRouter.post('/register', validateBody(registerSchema), async (req, res, next) => {
  try {
    const result = await registerUser(req.body);
    res.json(ok(result, '注册成功'));
  } catch (error) {
    next(error);
  }
});

authRouter.post('/login', validateBody(loginSchema), async (req, res, next) => {
  try {
    const result = await loginUser(req.body);
    res.json(ok(result, '登录成功'));
  } catch (error) {
    next(error);
  }
});
