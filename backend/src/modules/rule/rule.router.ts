import { Router } from 'express';
import { ok } from '../../utils/http.js';
import { validateBody } from '../../middlewares/validate.js';
import { createRule, deleteRule, listRules, updateRule } from './rule.service.js';
import { ruleCreateSchema, ruleEditSchema } from './rule.schema.js';

export const ruleRouter = Router();

ruleRouter.get('/', async (req, res, next) => {
  try {
    const rows = await listRules(req.authUser!.userId);
    res.json(ok(rows));
  } catch (error) {
    next(error);
  }
});

ruleRouter.post('/', validateBody(ruleCreateSchema), async (req, res, next) => {
  try {
    const result = await createRule(req.authUser!.userId, req.body);
    res.json(ok(result, '规则已创建'));
  } catch (error) {
    next(error);
  }
});

ruleRouter.patch('/:ruleId', validateBody(ruleEditSchema), async (req, res, next) => {
  try {
    const result = await updateRule(req.authUser!.userId, String(req.params.ruleId), req.body);
    res.json(ok(result, '规则已更新'));
  } catch (error) {
    next(error);
  }
});

ruleRouter.delete('/:ruleId', async (req, res, next) => {
  try {
    await deleteRule(req.authUser!.userId, String(req.params.ruleId));
    res.json(ok(true, '规则已删除'));
  } catch (error) {
    next(error);
  }
});
