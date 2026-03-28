<template>
  <div class="login-shell">
    <section class="login-board">
      <div class="intro-pane">
        <span class="intro-kicker">后台登录入口</span>
        <h1>势炎智能家居设备数据汇聚与远程控制平台</h1>
        <p>用于查看设备接入情况、巡检告警、远程控制及数据台账。</p>
      </div>

      <div class="form-pane">
        <el-tabs v-model="tabName" stretch>
          <el-tab-pane label="登录" name="login">
            <el-form label-position="top" @submit.prevent>
              <el-form-item label="邮箱账号">
                <el-input v-model="loginForm.account" placeholder="请输入邮箱账号" size="large" />
              </el-form-item>
              <el-form-item label="登录密码">
                <el-input v-model="loginForm.password" type="password" show-password size="large" />
              </el-form-item>
              <el-button class="submit-btn" type="primary" size="large" :loading="loading" @click="submitLogin">
                进入后台
              </el-button>
            </el-form>
          </el-tab-pane>

          <el-tab-pane label="注册" name="register">
            <el-form label-position="top" @submit.prevent>
              <el-form-item label="姓名">
                <el-input v-model="registerForm.name" size="large" />
              </el-form-item>
              <el-form-item label="邮箱账号">
                <el-input v-model="registerForm.account" size="large" />
              </el-form-item>
              <el-form-item label="登录密码">
                <el-input v-model="registerForm.password" type="password" show-password size="large" />
              </el-form-item>
              <el-button class="submit-btn" type="primary" size="large" :loading="loading" @click="submitRegister">
                创建账号
              </el-button>
            </el-form>
          </el-tab-pane>
        </el-tabs>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { useRouter } from 'vue-router';
import { z } from 'zod';
import { useSessionStore } from '../stores/session';

const router = useRouter();
const session = useSessionStore();
const tabName = ref('login');
const loading = ref(false);

const loginForm = reactive({
  account: 'admin@example.com',
  password: '123456',
});

const registerForm = reactive({
  name: '',
  account: '',
  password: '',
});

const loginRule = z.object({
  account: z.string().email('请输入正确的邮箱地址'),
  password: z.string().min(6, '密码至少 6 位'),
});

const registerRule = loginRule.extend({
  name: z.string().min(2, '姓名至少 2 个字').max(20, '姓名不能超过 20 个字'),
});

async function submitLogin() {
  const checked = loginRule.safeParse(loginForm);
  if (!checked.success) {
    ElMessage.warning(checked.error.issues[0]?.message || '请检查输入内容');
    return;
  }

  loading.value = true;
  try {
    await session.login(checked.data);
    ElMessage.success('登录成功');
    router.push('/dashboard');
  } finally {
    loading.value = false;
  }
}

async function submitRegister() {
  const checked = registerRule.safeParse(registerForm);
  if (!checked.success) {
    ElMessage.warning(checked.error.issues[0]?.message || '请检查输入内容');
    return;
  }

  loading.value = true;
  try {
    await session.register(checked.data);
    ElMessage.success('注册成功');
    router.push('/dashboard');
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
.login-shell {
  min-height: 100vh;
  display: grid;
  place-items: center;
  padding: 24px;
  background:
    linear-gradient(90deg, rgba(30, 38, 48, 0.06) 1px, transparent 1px) 0 0 / 40px 40px,
    linear-gradient(rgba(30, 38, 48, 0.06) 1px, transparent 1px) 0 0 / 40px 40px,
    #ebe8e1;
}

.login-board {
  display: grid;
  grid-template-columns: 1fr 460px;
  width: min(1120px, 100%);
  border: 1px solid #d7d0c3;
  background: #fcfbf8;
}

.intro-pane,
.form-pane {
  padding: 38px 34px;
}

.intro-pane {
  border-right: 1px solid #e4ddd1;
  background: #f4f0e8;
}

.intro-kicker {
  display: block;
  font-size: 12px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: #7b725f;
}

.intro-pane h1 {
  margin: 14px 0 0;
  font-size: 34px;
  line-height: 1.45;
  color: #243140;
}

.intro-pane p {
  margin: 16px 0 0;
  font-size: 16px;
  line-height: 1.8;
  color: #62696f;
}

.submit-btn {
  width: 100%;
  margin-top: 8px;
}

@media (max-width: 920px) {
  .login-board {
    grid-template-columns: 1fr;
  }

  .intro-pane {
    border-right: none;
    border-bottom: 1px solid #e4ddd1;
  }
}
</style>
