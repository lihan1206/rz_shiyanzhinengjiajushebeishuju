import bcrypt from 'bcryptjs';
import { prisma } from '../../lib/prisma.js';
import { BizError } from '../../utils/http.js';
import { signToken } from '../../utils/jwt.js';

function packSession(user: { id: string; account: string; name: string; role: 'ADMIN' | 'OPERATOR' }) {
  return {
    token: signToken({
      userId: user.id,
      account: user.account,
      name: user.name,
      role: user.role,
    }),
    profile: {
      id: user.id,
      account: user.account,
      name: user.name,
      role: user.role,
    },
  };
}

export async function registerUser(input: {
  account: string;
  name: string;
  password: string;
}) {
  const exists = await prisma.user.findUnique({
    where: { account: input.account },
  });

  if (exists) {
    throw new BizError('该邮箱已注册，请直接登录');
  }

  const hashed = await bcrypt.hash(input.password, 10);
  const user = await prisma.user.create({
    data: {
      account: input.account,
      name: input.name,
      role: 'OPERATOR',
      passwordHash: hashed,
    },
  });

  return packSession(user);
}

export async function loginUser(input: { account: string; password: string }) {
  const user = await prisma.user.findUnique({
    where: { account: input.account },
  });

  if (!user) {
    throw new BizError('账号或密码不正确', 401);
  }

  const pass = await bcrypt.compare(input.password, user.passwordHash);
  if (!pass) {
    throw new BizError('账号或密码不正确', 401);
  }

  return packSession(user);
}
