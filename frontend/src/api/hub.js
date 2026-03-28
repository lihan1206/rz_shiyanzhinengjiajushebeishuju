import http from './http';
export const authApi = {
    async login(payload) {
        const res = await http.post('/auth/login', payload);
        return res.data.data;
    },
    async register(payload) {
        const res = await http.post('/auth/register', payload);
        return res.data.data;
    },
};
export const dashboardApi = {
    async summary() {
        const res = await http.get('/dashboard/summary');
        return res.data.data;
    },
    async alerts() {
        const res = await http.get('/dashboard/alerts');
        return res.data.data;
    },
    async activity() {
        const res = await http.get('/dashboard/activity');
        return res.data.data;
    },
    async areas() {
        const res = await http.get('/dashboard/areas');
        return res.data.data;
    },
    async telemetry() {
        const res = await http.get('/dashboard/telemetry');
        return res.data.data;
    },
};
export const deviceApi = {
    async list(params) {
        const res = await http.get('/devices', { params });
        return res.data.data;
    },
    async create(payload) {
        const res = await http.post('/devices', payload);
        return res.data.data;
    },
    async update(id, payload) {
        const res = await http.patch(`/devices/${id}`, payload);
        return res.data.data;
    },
    async remove(id) {
        const res = await http.delete(`/devices/${id}`);
        return res.data.data;
    },
    async control(id, payload) {
        const res = await http.post(`/devices/${id}/control`, payload);
        return res.data.data;
    },
    async writeRecord(id, payload) {
        const res = await http.post(`/devices/${id}/records`, payload);
        return res.data.data;
    },
    async heartbeat(id) {
        const res = await http.post(`/devices/${id}/heartbeat`);
        return res.data.data;
    },
    async history(id) {
        const res = await http.get(`/devices/${id}/records`);
        return res.data.data;
    },
    async detail(id) {
        const res = await http.get(`/devices/${id}/detail`);
        return res.data.data;
    },
    async batchControl(payload) {
        const res = await http.post('/devices/batch/control', payload);
        return res.data.data;
    },
};
export const userApi = {
    async list() {
        const res = await http.get('/users');
        return res.data.data;
    },
    async create(payload) {
        const res = await http.post('/users', payload);
        return res.data.data;
    },
    async update(id, payload) {
        const res = await http.patch(`/users/${id}`, payload);
        return res.data.data;
    },
    async resetPassword(id, password) {
        const res = await http.post(`/users/${id}/reset-password`, { password });
        return res.data.data;
    },
};
export const ruleApi = {
    async list() {
        const res = await http.get('/rules');
        return res.data.data;
    },
    async create(payload) {
        const res = await http.post('/rules', payload);
        return res.data.data;
    },
    async update(id, payload) {
        const res = await http.patch(`/rules/${id}`, payload);
        return res.data.data;
    },
    async remove(id) {
        const res = await http.delete(`/rules/${id}`);
        return res.data.data;
    },
};
