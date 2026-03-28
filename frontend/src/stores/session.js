import { computed, ref } from 'vue';
import { defineStore } from 'pinia';
import { authApi } from '../api/hub';
const tokenKey = 'smart_home_token';
const profileKey = 'smart_home_profile';
export const useSessionStore = defineStore('session', () => {
    const token = ref(localStorage.getItem(tokenKey) || '');
    const profile = ref(JSON.parse(localStorage.getItem(profileKey) || 'null'));
    function saveSession(payload) {
        token.value = payload.token;
        profile.value = payload.profile;
        localStorage.setItem(tokenKey, payload.token);
        localStorage.setItem(profileKey, JSON.stringify(payload.profile));
    }
    async function login(form) {
        const result = await authApi.login(form);
        saveSession(result);
    }
    async function register(form) {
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
