import { Router } from 'express';
import { requireAdmin } from '../../middlewares/auth.js';
import { validateBody } from '../../middlewares/validate.js';
import { ok } from '../../utils/http.js';
import { createUser, getUsers, resetUserPassword, updateUser } from './user.service.js';
import { resetPasswordSchema, userCreateSchema, userEditSchema } from './user.schema.js';

export const userRouter = Router();

userRouter.use(requireAdmin);

userRouter.get('/', async (_req, res, next) => {
  try {
    const rows = await getUsers();
    res.json(ok(rows));
  } catch (error) {
    next(error);
  }
});

userRouter.post('/', validateBody(userCreateSchema), async (req, res, next) => {
  try {
    const result = await createUser(req.body);
    res.json(ok(result, '用户已创建'));
  } catch (error) {
    next(error);
  }
});

userRouter.patch('/:userId', validateBody(userEditSchema), async (req, res, next) => {
  try {
    const result = await updateUser(String(req.params.userId), req.body);
    res.json(ok(result, '用户信息已更新'));
  } catch (error) {
    next(error);
  }
});

userRouter.post('/:userId/reset-password', validateBody(resetPasswordSchema), async (req, res, next) => {
  try {
    await resetUserPassword(String(req.params.userId), req.body.password);
    res.json(ok(true, '密码已重置'));
  } catch (error) {
    next(error);
  }
});
