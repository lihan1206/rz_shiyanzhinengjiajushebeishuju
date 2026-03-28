import { z } from 'zod';

export const registerSchema = z.object({
  account: z.string().email('请输入正确的邮箱地址'),
  name: z
    .string()
    .min(2, '名称至少 2 个字')
    .max(20, '名称不能超过 20 个字'),
  password: z
    .string()
    .min(6, '密码至少 6 位')
    .max(32, '密码不能超过 32 位'),
});

export const loginSchema = z.object({
  account: z.string().email('请输入正确的邮箱地址'),
  password: z.string().min(6, '请输入至少 6 位密码'),
});
