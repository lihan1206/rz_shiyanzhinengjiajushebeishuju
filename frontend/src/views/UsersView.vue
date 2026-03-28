<template>
  <div class="page-grid">
    <section class="head-row">
      <div>
        <span class="panel-kicker">系统配置</span>
        <h2>用户管理</h2>
      </div>
      <el-button type="primary" :disabled="forbidden" @click="openCreate">新增账号</el-button>
    </section>

    <el-result
      v-if="forbidden"
      icon="warning"
      title="当前账号暂时无法访问用户管理"
      sub-title="请使用管理员账号重新登录后再进入此页面。"
    />

    <el-card v-else shadow="never" class="panel-card">
      <el-skeleton :loading="loading" animated :rows="6">
      <el-table :data="rows">
        <el-table-column label="姓名" min-width="120">
          <template #default="{ row }">{{ row.name }}</template>
        </el-table-column>
        <el-table-column label="邮箱账号" min-width="220">
          <template #default="{ row }">{{ row.account }}</template>
        </el-table-column>
        <el-table-column label="角色" width="120">
          <template #default="{ row }">{{ row.role === 'ADMIN' ? '管理员' : '运营账号' }}</template>
        </el-table-column>
        <el-table-column label="设备数" width="90">
          <template #default="{ row }">{{ row.deviceCount }}</template>
        </el-table-column>
        <el-table-column label="规则数" width="90">
          <template #default="{ row }">{{ row.ruleCount }}</template>
        </el-table-column>
        <el-table-column label="创建时间" width="150">
          <template #default="{ row }">{{ formatTime(row.createdAt) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="220">
          <template #default="{ row }">
            <el-button text @click="openEdit(row)">编辑</el-button>
            <el-button text @click="openReset(row)">重置密码</el-button>
          </template>
        </el-table-column>
      </el-table>
      </el-skeleton>
    </el-card>

    <el-dialog v-model="editorVisible" :title="editorMode === 'create' ? '新增账号' : '编辑账号'" width="460px">
      <el-form label-position="top">
        <el-form-item label="姓名">
          <el-input v-model="form.name" />
        </el-form-item>
        <el-form-item v-if="editorMode === 'create'" label="邮箱账号">
          <el-input v-model="form.account" />
        </el-form-item>
        <el-form-item label="角色">
          <el-select v-model="form.role">
            <el-option label="管理员" value="ADMIN" />
            <el-option label="运营账号" value="OPERATOR" />
          </el-select>
        </el-form-item>
        <el-form-item v-if="editorMode === 'create'" label="登录密码">
          <el-input v-model="form.password" type="password" show-password />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="editorVisible = false">取消</el-button>
        <el-button type="primary" @click="submitEditor">保存</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="resetVisible" title="重置密码" width="420px">
      <el-form label-position="top">
        <el-form-item label="新密码">
          <el-input v-model="resetPassword" type="password" show-password />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="resetVisible = false">取消</el-button>
        <el-button type="primary" @click="submitReset">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { z } from 'zod';
import { userApi, type UserRow } from '../api/hub';

const rows = ref<UserRow[]>([]);
const loading = ref(false);
const forbidden = ref(false);
const editorVisible = ref(false);
const resetVisible = ref(false);
const editorMode = ref<'create' | 'edit'>('create');
const currentId = ref('');
const resetPassword = ref('');

const form = reactive({
  account: '',
  name: '',
  password: '',
  role: 'OPERATOR' as 'ADMIN' | 'OPERATOR',
});

const createRule = z.object({
  account: z.string().email('请输入正确的邮箱地址'),
  name: z.string().min(2, '姓名至少 2 个字'),
  password: z.string().min(6, '密码至少 6 位'),
  role: z.enum(['ADMIN', 'OPERATOR']),
});

const editRule = z.object({
  name: z.string().min(2, '姓名至少 2 个字'),
  role: z.enum(['ADMIN', 'OPERATOR']),
});

function formatTime(value: string) {
  return new Intl.DateTimeFormat('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value));
}

function resetForm() {
  currentId.value = '';
  form.account = '';
  form.name = '';
  form.password = '';
  form.role = 'OPERATOR';
}

function openCreate() {
  editorMode.value = 'create';
  resetForm();
  editorVisible.value = true;
}

function openEdit(row: UserRow) {
  editorMode.value = 'edit';
  currentId.value = row.id;
  form.account = row.account;
  form.name = row.name;
  form.password = '';
  form.role = row.role;
  editorVisible.value = true;
}

function openReset(row: UserRow) {
  currentId.value = row.id;
  resetPassword.value = '';
  resetVisible.value = true;
}

async function reload() {
  loading.value = true;
  forbidden.value = false;
  try {
    rows.value = await userApi.list();
  } catch (error: any) {
    if (error?.response?.status === 403) {
      forbidden.value = true;
      rows.value = [];
      return;
    }
  } finally {
    loading.value = false;
  }
}

async function submitEditor() {
  if (editorMode.value === 'create') {
    const checked = createRule.safeParse(form);
    if (!checked.success) {
      ElMessage.warning(checked.error.issues[0]?.message || '请检查输入内容');
      return;
    }
    try {
      await userApi.create(checked.data);
      ElMessage.success('账号已创建');
    } catch {
      return;
    }
  } else {
    const checked = editRule.safeParse(form);
    if (!checked.success) {
      ElMessage.warning(checked.error.issues[0]?.message || '请检查输入内容');
      return;
    }
    try {
      await userApi.update(currentId.value, checked.data);
      ElMessage.success('账号已更新');
    } catch {
      return;
    }
  }

  editorVisible.value = false;
  await reload();
}

async function submitReset() {
  if (resetPassword.value.length < 6) {
    ElMessage.warning('密码至少 6 位');
    return;
  }

  try {
    await userApi.resetPassword(currentId.value, resetPassword.value);
    ElMessage.success('密码已重置');
  } catch {
    return;
  }
  resetVisible.value = false;
}

onMounted(() => {
  void reload();
});
</script>

<style scoped>
.page-grid {
  display: grid;
  gap: 16px;
}

.head-row {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 12px;
}

.panel-kicker {
  display: block;
  font-size: 12px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: #7b725f;
}

.head-row h2 {
  margin: 8px 0 0;
  color: #26313f;
}

.panel-card {
  border: 1px solid #ddd8ce;
  border-radius: 14px;
  background: #fffdfa;
}
</style>
