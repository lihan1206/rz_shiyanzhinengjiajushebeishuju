import { createRouter, createWebHistory } from 'vue-router';
import AuthView from '../views/AuthView.vue';
import HomeView from '../views/HomeView.vue';
import DeviceView from '../views/DeviceView.vue';
import AlertsView from '../views/AlertsView.vue';
import TelemetryView from '../views/TelemetryView.vue';
import AreasView from '../views/AreasView.vue';
import ActivityView from '../views/ActivityView.vue';
import UsersView from '../views/UsersView.vue';
import RulesView from '../views/RulesView.vue';
import AppFrame from '../components/AppFrame.vue';
import { useSessionStore } from '../stores/session';
const router = createRouter({
    history: createWebHistory(),
    routes: [
        {
            path: '/login',
            name: 'login',
            component: AuthView,
            meta: { guestOnly: true },
        },
        {
            path: '/',
            component: AppFrame,
            children: [
                {
                    path: '',
                    redirect: '/dashboard',
                },
                {
                    path: '/dashboard',
                    name: 'dashboard',
                    component: HomeView,
                },
                {
                    path: '/devices',
                    name: 'devices',
                    component: DeviceView,
                },
                {
                    path: '/alerts',
                    name: 'alerts',
                    component: AlertsView,
                },
                {
                    path: '/telemetry',
                    name: 'telemetry',
                    component: TelemetryView,
                },
                {
                    path: '/areas',
                    name: 'areas',
                    component: AreasView,
                },
                {
                    path: '/activity',
                    name: 'activity',
                    component: ActivityView,
                },
                {
                    path: '/users',
                    name: 'users',
                    component: UsersView,
                    meta: { adminOnly: true },
                },
                {
                    path: '/rules',
                    name: 'rules',
                    component: RulesView,
                    meta: { adminOnly: true },
                },
            ],
        },
    ],
});
router.beforeEach((to) => {
    const session = useSessionStore();
    if (!session.token && to.path !== '/login') {
        return '/login';
    }
    if (session.token && to.meta.guestOnly) {
        return '/dashboard';
    }
    if (to.meta.adminOnly && session.profile?.role !== 'ADMIN') {
        return '/dashboard';
    }
    return true;
});
export default router;
