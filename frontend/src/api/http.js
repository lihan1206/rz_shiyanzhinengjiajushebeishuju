import axios from 'axios';
import { ElMessage } from 'element-plus';
const client = axios.create({
    baseURL: '/api',
    timeout: 10000,
});
client.interceptors.request.use((config) => {
    const token = localStorage.getItem('smart_home_token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});
client.interceptors.response.use((response) => response, (error) => {
    const msg = error?.response?.data?.message || '请求未成功，请稍后再试';
    if (error?.response?.status === 401) {
        localStorage.removeItem('smart_home_token');
        localStorage.removeItem('smart_home_profile');
        if (location.pathname !== '/login') {
            location.href = '/login';
        }
    }
    ElMessage.error(msg);
    return Promise.reject(error);
});
export default client;
