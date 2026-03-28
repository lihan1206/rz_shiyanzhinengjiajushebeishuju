import bcrypt from 'bcryptjs';
import { prisma } from '../../lib/prisma.js';
import { BizError } from '../../utils/http.js';

export async function getUsers() {
  const rows = await prisma.user.findMany({
    include: {
      _count: {
        select: {
          devices: true,
          rules: true,
        },
      },
    },
    orderBy: [{ role: 'asc' }, { createdAt: 'asc' }],
  });

  return rows.map((item) => ({
    id: item.id,
    account: item.account,
    name: item.name,
    role: item.role,
    deviceCount: item._count.devices,
    ruleCount: item._count.rules,
    createdAt: item.createdAt,
  }));
}

export async function createUser(input: {
  account: string;
  name: string;
  password: string;
  role: 'ADMIN' | 'OPERATOR';
}) {
  const exists = await prisma.user.findUnique({
    where: { account: input.account },
  });

  if (exists) {
    throw new BizError('该邮箱已存在');
  }

  const passwordHash = await bcrypt.hash(input.password, 10);
  return prisma.user.create({
    data: {
      account: input.account,
      name: input.name,
      role: input.role,
      passwordHash,
    },
  });
}

export async function updateUser(userId: string, input: { name: string; role: 'ADMIN' | 'OPERATOR' }) {
  return prisma.user.update({
    where: { id: userId },
    data: input,
  });
}

export async function resetUserPassword(userId: string, password: string) {
  const exists = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!exists) {
    throw new BizError('用户不存在', 404);
  }

  const passwordHash = await bcrypt.hash(password, 10);
  await prisma.user.update({
    where: { id: userId },
    data: { passwordHash },
  });
}
