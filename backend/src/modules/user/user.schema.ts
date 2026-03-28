import { z } from 'zod';

export const userCreateSchema = z.object({
  account: z.string().email('请输入正确的邮箱地址'),
  name: z.string().min(2, '姓名至少 2 个字').max(20, '姓名不能超过 20 个字'),
  password: z.string().min(6, '密码至少 6 位').max(32, '密码不能超过 32 位'),
  role: z.enum(['ADMIN', 'OPERATOR']),
});

export const userEditSchema = z.object({
  name: z.string().min(2, '姓名至少 2 个字').max(20, '姓名不能超过 20 个字'),
  role: z.enum(['ADMIN', 'OPERATOR']),
});

export const resetPasswordSchema = z.object({
  password: z.string().min(6, '密码至少 6 位').max(32, '密码不能超过 32 位'),
});
