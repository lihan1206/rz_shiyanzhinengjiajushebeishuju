import { computed, ref } from 'vue';
import { defineStore } from 'pinia';
import { authApi, type LoginForm, type RegisterForm, type SessionPayload } from '../api/hub';

const tokenKey = 'smart_home_token';
const profileKey = 'smart_home_profile';

export const useSessionStore = defineStore('session', () => {
  const token = ref(localStorage.getItem(tokenKey) || '');
  const profile = ref<SessionPayload['profile'] | null>(
    JSON.parse(localStorage.getItem(profileKey) || 'null'),
  );

  function saveSession(payload: SessionPayload) {
    token.value = payload.token;
    profile.value = payload.profile;
    localStorage.setItem(tokenKey, payload.token);
    localStorage.setItem(profileKey, JSON.stringify(payload.profile));
  }

  async function login(form: LoginForm) {
    const result = await authApi.login(form);
    saveSession(result);
  }

  async function register(form: RegisterForm) {
    const result = await authApi.register(form);
    saveSession(result);
  }

  function signOut() {
    token.value = '';
    profile.value = null;
    localStorage.removeItem(tokenKey);
    localStorage.removeItem(profileKey);
  }

  return {
    token,
    profile,
    isLoggedIn: computed(() => Boolean(token.value)),
    login,
    register,
    signOut,
  };
});
