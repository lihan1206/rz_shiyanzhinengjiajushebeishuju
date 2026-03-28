import { computed, onMounted, reactive, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { z } from 'zod';
import { deviceApi } from '../api/hub';
import { useDeletePrompt } from '../composables/useDeletePrompt';
const loading = ref(true);
const submitBusy = ref(false);
const items = ref([]);
const selectedIds = ref([]);
const editorVisible = ref(false);
const recordVisible = ref(false);
const detailVisible = ref(false);
const editorMode = ref('create');
const currentId = ref('');
const detailData = ref(null);
const tempDraft = reactive({});
const askDelete = useDeletePrompt();
const filters = reactive({
    q: '',
    kind: '',
    area: '',
    online: '',
});
const editorForm = reactive({
    title: '',
    kind: 'LIGHT',
    area: '',
    note: '',
    targetTemp: 24,
});
const recordForm = reactive({
    currentTemp: 24,
    currentHumidity: 50,
    batteryPct: 90,
    mark: '',
});
const saveRule = z.object({
    title: z.string().min(2, '设备名称至少 2 个字').max(24, '设备名称不能超过 24 个字'),
    kind: z.enum(['LIGHT', 'SOCKET', 'SENSOR', 'LOCK', 'CLIMATE']),
    area: z.string().max(20, '区域名称不能超过 20 个字'),
    note: z.string().max(60, '设备说明不能超过 60 个字'),
    targetTemp: z.number().min(16).max(32),
});
const recordRule = z.object({
    currentTemp: z.number().min(-20).max(80),
    currentHumidity: z.number().min(0).max(100),
    batteryPct: z.number().min(0).max(100),
    mark: z.string().max(40, '状态说明不能超过 40 个字'),
});
const areaOptions = computed(() => Array.from(new Set(items.value.map((item) => item.area).filter(Boolean))).sort());
function kindLabel(kind) {
    const map = {
        LIGHT: '智能灯',
        SOCKET: '智能插座',
        SENSOR: '环境传感器',
        LOCK: '智能门锁',
        CLIMATE: '空调控制器',
    };
    return map[kind];
}
function formatTime(value) {
    return new Intl.DateTimeFormat('zh-CN', {
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
    }).format(new Date(value));
}
function onSelectionChange(rows) {
    selectedIds.value = rows.map((item) => item.id);
}
function resetEditor() {
    currentId.value = '';
    editorForm.title = '';
    editorForm.kind = 'LIGHT';
    editorForm.area = '';
    editorForm.note = '';
    editorForm.targetTemp = 24;
}
function openCreate() {
    editorMode.value = 'create';
    resetEditor();
    editorVisible.value = true;
}
function openEdit(item) {
    editorMode.value = 'edit';
    currentId.value = item.id;
    editorForm.title = item.title;
    editorForm.kind = item.kind;
    editorForm.area = item.area;
    editorForm.note = item.note;
    editorForm.targetTemp = item.targetTemp ?? 24;
    editorVisible.value = true;
}
function openRecord(item) {
    currentId.value = item.id;
    recordForm.currentTemp = item.currentTemp ?? 24;
    recordForm.currentHumidity = item.currentHumidity ?? 50;
    recordForm.batteryPct = item.batteryPct ?? 90;
    recordForm.mark = '';
    recordVisible.value = true;
}
async function openDetail(item) {
    currentId.value = item.id;
    detailVisible.value = true;
    detailData.value = await deviceApi.detail(item.id);
}
async function reload() {
    loading.value = true;
    try {
        items.value = await deviceApi.list(filters);
        items.value.forEach((item) => {
            tempDraft[item.id] = item.targetTemp ?? item.currentTemp ?? 24;
        });
    }
    finally {
        loading.value = false;
    }
}
async function submitEditor() {
    const checked = saveRule.safeParse(editorForm);
    if (!checked.success) {
        ElMessage.warning(checked.error.issues[0]?.message || '请检查设备信息');
        return;
    }
    submitBusy.value = true;
    try {
        if (editorMode.value === 'create') {
            await deviceApi.create({
                ...checked.data,
                targetTemp: checked.data.kind === 'CLIMATE' ? checked.data.targetTemp : null,
            });
            ElMessage.success('设备已添加');
        }
        else {
            await deviceApi.update(currentId.value, {
                title: checked.data.title,
                area: checked.data.area,
                note: checked.data.note,
                targetTemp: checked.data.kind === 'CLIMATE' ? checked.data.targetTemp : null,
            });
            ElMessage.success('设备信息已更新');
        }
        editorVisible.value = false;
        await reload();
        if (detailVisible.value && currentId.value) {
            detailData.value = await deviceApi.detail(currentId.value);
        }
    }
    finally {
        submitBusy.value = false;
    }
}
async function submitRecord() {
    const checked = recordRule.safeParse(recordForm);
    if (!checked.success) {
        ElMessage.warning(checked.error.issues[0]?.message || '请检查环境数据');
        return;
    }
    submitBusy.value = true;
    try {
        await deviceApi.writeRecord(currentId.value, checked.data);
        ElMessage.success('环境数据已写入');
        recordVisible.value = false;
        await reload();
        if (detailVisible.value && currentId.value) {
            detailData.value = await deviceApi.detail(currentId.value);
        }
    }
    finally {
        submitBusy.value = false;
    }
}
async function sendPower(item, mode) {
    await deviceApi.control(item.id, { powerMode: mode });
    ElMessage.success(mode === 'ON' ? '设备已开启' : '设备已关闭');
    await reload();
    if (detailVisible.value) {
        detailData.value = await deviceApi.detail(item.id);
    }
}
async function sendLock(item, mode) {
    await deviceApi.control(item.id, { lockMode: mode });
    ElMessage.success(mode === 'LOCKED' ? '门锁已上锁' : '门锁已解锁');
    await reload();
    if (detailVisible.value) {
        detailData.value = await deviceApi.detail(item.id);
    }
}
async function sendClimate(item) {
    await deviceApi.control(item.id, { targetTemp: tempDraft[item.id] });
    ElMessage.success(`目标温度已设置为 ${tempDraft[item.id]}℃`);
    await reload();
    if (detailVisible.value) {
        detailData.value = await deviceApi.detail(item.id);
    }
}
async function keepAlive(item) {
    await deviceApi.heartbeat(item.id);
    ElMessage.success('心跳已上报');
    await reload();
}
async function quickAction(item) {
    if (item.kind === 'SENSOR') {
        openRecord(item);
        return;
    }
    if (item.kind === 'LOCK') {
        await sendLock(item, item.lockMode === 'LOCKED' ? 'UNLOCKED' : 'LOCKED');
        return;
    }
    if (item.kind === 'CLIMATE') {
        await sendClimate(item);
        return;
    }
    await sendPower(item, item.powerMode === 'ON' ? 'OFF' : 'ON');
}
function primaryActionLabel(item) {
    if (item.kind === 'SENSOR') {
        return '录入数据';
    }
    if (item.kind === 'LOCK') {
        return item.lockMode === 'LOCKED' ? '解锁' : '上锁';
    }
    if (item.kind === 'CLIMATE') {
        return '调温';
    }
    return item.powerMode === 'ON' ? '关闭' : '开启';
}
async function runBatch(action) {
    await deviceApi.batchControl({
        deviceIds: selectedIds.value,
        action,
    });
    ElMessage.success('批量操作已完成');
    await reload();
}
async function dropDevice(item) {
    await askDelete(item.title);
    await deviceApi.remove(item.id);
    ElMessage.success('设备已删除');
    await reload();
    if (detailVisible.value && currentId.value === item.id) {
        detailVisible.value = false;
        detailData.value = null;
    }
}
onMounted(reload);
debugger; /* PartiallyEnd: #3632/scriptSetup.vue */
const __VLS_ctx = {};
let __VLS_components;
let __VLS_directives;
/** @type {__VLS_StyleScopedClasses['ledger-head']} */ ;
/** @type {__VLS_StyleScopedClasses['name-cell']} */ ;
/** @type {__VLS_StyleScopedClasses['name-cell']} */ ;
/** @type {__VLS_StyleScopedClasses['detail-top']} */ ;
/** @type {__VLS_StyleScopedClasses['detail-top']} */ ;
/** @type {__VLS_StyleScopedClasses['detail-kv']} */ ;
/** @type {__VLS_StyleScopedClasses['detail-kv']} */ ;
/** @type {__VLS_StyleScopedClasses['timeline-row']} */ ;
/** @type {__VLS_StyleScopedClasses['timeline-row']} */ ;
/** @type {__VLS_StyleScopedClasses['timeline-row']} */ ;
/** @type {__VLS_StyleScopedClasses['query-grid']} */ ;
/** @type {__VLS_StyleScopedClasses['batch-bar']} */ ;
/** @type {__VLS_StyleScopedClasses['ledger-head']} */ ;
/** @type {__VLS_StyleScopedClasses['query-grid']} */ ;
// CSS variable injection 
// CSS variable injection end 
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "ledger-shell" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.section, __VLS_intrinsicElements.section)({
    ...{ class: "ledger-head" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({});
__VLS_asFunctionalElement(__VLS_intrinsicElements.span, __VLS_intrinsicElements.span)({
    ...{ class: "head-kicker" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.h2, __VLS_intrinsicElements.h2)({});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "head-actions" },
});
const __VLS_0 = {}.ElButton;
/** @type {[typeof __VLS_components.ElButton, typeof __VLS_components.elButton, typeof __VLS_components.ElButton, typeof __VLS_components.elButton, ]} */ ;
// @ts-ignore
const __VLS_1 = __VLS_asFunctionalComponent(__VLS_0, new __VLS_0({
    ...{ 'onClick': {} },
}));
const __VLS_2 = __VLS_1({
    ...{ 'onClick': {} },
}, ...__VLS_functionalComponentArgsRest(__VLS_1));
let __VLS_4;
let __VLS_5;
let __VLS_6;
const __VLS_7 = {
    onClick: (__VLS_ctx.reload)
};
__VLS_3.slots.default;
var __VLS_3;
const __VLS_8 = {}.ElButton;
/** @type {[typeof __VLS_components.ElButton, typeof __VLS_components.elButton, typeof __VLS_components.ElButton, typeof __VLS_components.elButton, ]} */ ;
// @ts-ignore
const __VLS_9 = __VLS_asFunctionalComponent(__VLS_8, new __VLS_8({
    ...{ 'onClick': {} },
    type: "primary",
}));
const __VLS_10 = __VLS_9({
    ...{ 'onClick': {} },
    type: "primary",
}, ...__VLS_functionalComponentArgsRest(__VLS_9));
let __VLS_12;
let __VLS_13;
let __VLS_14;
const __VLS_15 = {
    onClick: (__VLS_ctx.openCreate)
};
__VLS_11.slots.default;
var __VLS_11;
const __VLS_16 = {}.ElCard;
/** @type {[typeof __VLS_components.ElCard, typeof __VLS_components.elCard, typeof __VLS_components.ElCard, typeof __VLS_components.elCard, ]} */ ;
// @ts-ignore
const __VLS_17 = __VLS_asFunctionalComponent(__VLS_16, new __VLS_16({
    ...{ class: "ledger-card" },
    shadow: "never",
}));
const __VLS_18 = __VLS_17({
    ...{ class: "ledger-card" },
    shadow: "never",
}, ...__VLS_functionalComponentArgsRest(__VLS_17));
__VLS_19.slots.default;
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "query-grid" },
});
const __VLS_20 = {}.ElInput;
/** @type {[typeof __VLS_components.ElInput, typeof __VLS_components.elInput, ]} */ ;
// @ts-ignore
const __VLS_21 = __VLS_asFunctionalComponent(__VLS_20, new __VLS_20({
    ...{ 'onKeyup': {} },
    modelValue: (__VLS_ctx.filters.q),
    placeholder: "搜索设备名称、序列号或区域",
    clearable: true,
}));
const __VLS_22 = __VLS_21({
    ...{ 'onKeyup': {} },
    modelValue: (__VLS_ctx.filters.q),
    placeholder: "搜索设备名称、序列号或区域",
    clearable: true,
}, ...__VLS_functionalComponentArgsRest(__VLS_21));
let __VLS_24;
let __VLS_25;
let __VLS_26;
const __VLS_27 = {
    onKeyup: (__VLS_ctx.reload)
};
var __VLS_23;
const __VLS_28 = {}.ElSelect;
/** @type {[typeof __VLS_components.ElSelect, typeof __VLS_components.elSelect, typeof __VLS_components.ElSelect, typeof __VLS_components.elSelect, ]} */ ;
// @ts-ignore
const __VLS_29 = __VLS_asFunctionalComponent(__VLS_28, new __VLS_28({
    modelValue: (__VLS_ctx.filters.kind),
    clearable: true,
    placeholder: "设备类型",
}));
const __VLS_30 = __VLS_29({
    modelValue: (__VLS_ctx.filters.kind),
    clearable: true,
    placeholder: "设备类型",
}, ...__VLS_functionalComponentArgsRest(__VLS_29));
__VLS_31.slots.default;
const __VLS_32 = {}.ElOption;
/** @type {[typeof __VLS_components.ElOption, typeof __VLS_components.elOption, ]} */ ;
// @ts-ignore
const __VLS_33 = __VLS_asFunctionalComponent(__VLS_32, new __VLS_32({
    label: "智能灯",
    value: "LIGHT",
}));
const __VLS_34 = __VLS_33({
    label: "智能灯",
    value: "LIGHT",
}, ...__VLS_functionalComponentArgsRest(__VLS_33));
const __VLS_36 = {}.ElOption;
/** @type {[typeof __VLS_components.ElOption, typeof __VLS_components.elOption, ]} */ ;
// @ts-ignore
const __VLS_37 = __VLS_asFunctionalComponent(__VLS_36, new __VLS_36({
    label: "智能插座",
    value: "SOCKET",
}));
const __VLS_38 = __VLS_37({
    label: "智能插座",
    value: "SOCKET",
}, ...__VLS_functionalComponentArgsRest(__VLS_37));
const __VLS_40 = {}.ElOption;
/** @type {[typeof __VLS_components.ElOption, typeof __VLS_components.elOption, ]} */ ;
// @ts-ignore
const __VLS_41 = __VLS_asFunctionalComponent(__VLS_40, new __VLS_40({
    label: "环境传感器",
    value: "SENSOR",
}));
const __VLS_42 = __VLS_41({
    label: "环境传感器",
    value: "SENSOR",
}, ...__VLS_functionalComponentArgsRest(__VLS_41));
const __VLS_44 = {}.ElOption;
/** @type {[typeof __VLS_components.ElOption, typeof __VLS_components.elOption, ]} */ ;
// @ts-ignore
const __VLS_45 = __VLS_asFunctionalComponent(__VLS_44, new __VLS_44({
    label: "智能门锁",
    value: "LOCK",
}));
const __VLS_46 = __VLS_45({
    label: "智能门锁",
    value: "LOCK",
}, ...__VLS_functionalComponentArgsRest(__VLS_45));
const __VLS_48 = {}.ElOption;
/** @type {[typeof __VLS_components.ElOption, typeof __VLS_components.elOption, ]} */ ;
// @ts-ignore
const __VLS_49 = __VLS_asFunctionalComponent(__VLS_48, new __VLS_48({
    label: "空调控制器",
    value: "CLIMATE",
}));
const __VLS_50 = __VLS_49({
    label: "空调控制器",
    value: "CLIMATE",
}, ...__VLS_functionalComponentArgsRest(__VLS_49));
var __VLS_31;
const __VLS_52 = {}.ElSelect;
/** @type {[typeof __VLS_components.ElSelect, typeof __VLS_components.elSelect, typeof __VLS_components.ElSelect, typeof __VLS_components.elSelect, ]} */ ;
// @ts-ignore
const __VLS_53 = __VLS_asFunctionalComponent(__VLS_52, new __VLS_52({
    modelValue: (__VLS_ctx.filters.area),
    clearable: true,
    placeholder: "所属区域",
}));
const __VLS_54 = __VLS_53({
    modelValue: (__VLS_ctx.filters.area),
    clearable: true,
    placeholder: "所属区域",
}, ...__VLS_functionalComponentArgsRest(__VLS_53));
__VLS_55.slots.default;
for (const [item] of __VLS_getVForSourceType((__VLS_ctx.areaOptions))) {
    const __VLS_56 = {}.ElOption;
    /** @type {[typeof __VLS_components.ElOption, typeof __VLS_components.elOption, ]} */ ;
    // @ts-ignore
    const __VLS_57 = __VLS_asFunctionalComponent(__VLS_56, new __VLS_56({
        key: (item),
        label: (item),
        value: (item),
    }));
    const __VLS_58 = __VLS_57({
        key: (item),
        label: (item),
        value: (item),
    }, ...__VLS_functionalComponentArgsRest(__VLS_57));
}
var __VLS_55;
const __VLS_60 = {}.ElSelect;
/** @type {[typeof __VLS_components.ElSelect, typeof __VLS_components.elSelect, typeof __VLS_components.ElSelect, typeof __VLS_components.elSelect, ]} */ ;
// @ts-ignore
const __VLS_61 = __VLS_asFunctionalComponent(__VLS_60, new __VLS_60({
    modelValue: (__VLS_ctx.filters.online),
    clearable: true,
    placeholder: "在线状态",
}));
const __VLS_62 = __VLS_61({
    modelValue: (__VLS_ctx.filters.online),
    clearable: true,
    placeholder: "在线状态",
}, ...__VLS_functionalComponentArgsRest(__VLS_61));
__VLS_63.slots.default;
const __VLS_64 = {}.ElOption;
/** @type {[typeof __VLS_components.ElOption, typeof __VLS_components.elOption, ]} */ ;
// @ts-ignore
const __VLS_65 = __VLS_asFunctionalComponent(__VLS_64, new __VLS_64({
    label: "在线",
    value: "true",
}));
const __VLS_66 = __VLS_65({
    label: "在线",
    value: "true",
}, ...__VLS_functionalComponentArgsRest(__VLS_65));
const __VLS_68 = {}.ElOption;
/** @type {[typeof __VLS_components.ElOption, typeof __VLS_components.elOption, ]} */ ;
// @ts-ignore
const __VLS_69 = __VLS_asFunctionalComponent(__VLS_68, new __VLS_68({
    label: "离线",
    value: "false",
}));
const __VLS_70 = __VLS_69({
    label: "离线",
    value: "false",
}, ...__VLS_functionalComponentArgsRest(__VLS_69));
var __VLS_63;
const __VLS_72 = {}.ElButton;
/** @type {[typeof __VLS_components.ElButton, typeof __VLS_components.elButton, typeof __VLS_components.ElButton, typeof __VLS_components.elButton, ]} */ ;
// @ts-ignore
const __VLS_73 = __VLS_asFunctionalComponent(__VLS_72, new __VLS_72({
    ...{ 'onClick': {} },
    type: "primary",
    plain: true,
}));
const __VLS_74 = __VLS_73({
    ...{ 'onClick': {} },
    type: "primary",
    plain: true,
}, ...__VLS_functionalComponentArgsRest(__VLS_73));
let __VLS_76;
let __VLS_77;
let __VLS_78;
const __VLS_79 = {
    onClick: (__VLS_ctx.reload)
};
__VLS_75.slots.default;
var __VLS_75;
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "batch-bar" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.span, __VLS_intrinsicElements.span)({});
(__VLS_ctx.selectedIds.length);
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "batch-actions" },
});
const __VLS_80 = {}.ElButton;
/** @type {[typeof __VLS_components.ElButton, typeof __VLS_components.elButton, typeof __VLS_components.ElButton, typeof __VLS_components.elButton, ]} */ ;
// @ts-ignore
const __VLS_81 = __VLS_asFunctionalComponent(__VLS_80, new __VLS_80({
    ...{ 'onClick': {} },
    disabled: (!__VLS_ctx.selectedIds.length),
}));
const __VLS_82 = __VLS_81({
    ...{ 'onClick': {} },
    disabled: (!__VLS_ctx.selectedIds.length),
}, ...__VLS_functionalComponentArgsRest(__VLS_81));
let __VLS_84;
let __VLS_85;
let __VLS_86;
const __VLS_87 = {
    onClick: (...[$event]) => {
        __VLS_ctx.runBatch('HEARTBEAT');
    }
};
__VLS_83.slots.default;
var __VLS_83;
const __VLS_88 = {}.ElButton;
/** @type {[typeof __VLS_components.ElButton, typeof __VLS_components.elButton, typeof __VLS_components.ElButton, typeof __VLS_components.elButton, ]} */ ;
// @ts-ignore
const __VLS_89 = __VLS_asFunctionalComponent(__VLS_88, new __VLS_88({
    ...{ 'onClick': {} },
    disabled: (!__VLS_ctx.selectedIds.length),
}));
const __VLS_90 = __VLS_89({
    ...{ 'onClick': {} },
    disabled: (!__VLS_ctx.selectedIds.length),
}, ...__VLS_functionalComponentArgsRest(__VLS_89));
let __VLS_92;
let __VLS_93;
let __VLS_94;
const __VLS_95 = {
    onClick: (...[$event]) => {
        __VLS_ctx.runBatch('TURN_ON');
    }
};
__VLS_91.slots.default;
var __VLS_91;
const __VLS_96 = {}.ElButton;
/** @type {[typeof __VLS_components.ElButton, typeof __VLS_components.elButton, typeof __VLS_components.ElButton, typeof __VLS_components.elButton, ]} */ ;
// @ts-ignore
const __VLS_97 = __VLS_asFunctionalComponent(__VLS_96, new __VLS_96({
    ...{ 'onClick': {} },
    disabled: (!__VLS_ctx.selectedIds.length),
}));
const __VLS_98 = __VLS_97({
    ...{ 'onClick': {} },
    disabled: (!__VLS_ctx.selectedIds.length),
}, ...__VLS_functionalComponentArgsRest(__VLS_97));
let __VLS_100;
let __VLS_101;
let __VLS_102;
const __VLS_103 = {
    onClick: (...[$event]) => {
        __VLS_ctx.runBatch('TURN_OFF');
    }
};
__VLS_99.slots.default;
var __VLS_99;
const __VLS_104 = {}.ElButton;
/** @type {[typeof __VLS_components.ElButton, typeof __VLS_components.elButton, typeof __VLS_components.ElButton, typeof __VLS_components.elButton, ]} */ ;
// @ts-ignore
const __VLS_105 = __VLS_asFunctionalComponent(__VLS_104, new __VLS_104({
    ...{ 'onClick': {} },
    disabled: (!__VLS_ctx.selectedIds.length),
}));
const __VLS_106 = __VLS_105({
    ...{ 'onClick': {} },
    disabled: (!__VLS_ctx.selectedIds.length),
}, ...__VLS_functionalComponentArgsRest(__VLS_105));
let __VLS_108;
let __VLS_109;
let __VLS_110;
const __VLS_111 = {
    onClick: (...[$event]) => {
        __VLS_ctx.runBatch('LOCK');
    }
};
__VLS_107.slots.default;
var __VLS_107;
const __VLS_112 = {}.ElButton;
/** @type {[typeof __VLS_components.ElButton, typeof __VLS_components.elButton, typeof __VLS_components.ElButton, typeof __VLS_components.elButton, ]} */ ;
// @ts-ignore
const __VLS_113 = __VLS_asFunctionalComponent(__VLS_112, new __VLS_112({
    ...{ 'onClick': {} },
    disabled: (!__VLS_ctx.selectedIds.length),
}));
const __VLS_114 = __VLS_113({
    ...{ 'onClick': {} },
    disabled: (!__VLS_ctx.selectedIds.length),
}, ...__VLS_functionalComponentArgsRest(__VLS_113));
let __VLS_116;
let __VLS_117;
let __VLS_118;
const __VLS_119 = {
    onClick: (...[$event]) => {
        __VLS_ctx.runBatch('UNLOCK');
    }
};
__VLS_115.slots.default;
var __VLS_115;
const __VLS_120 = {}.ElTable;
/** @type {[typeof __VLS_components.ElTable, typeof __VLS_components.elTable, typeof __VLS_components.ElTable, typeof __VLS_components.elTable, ]} */ ;
// @ts-ignore
const __VLS_121 = __VLS_asFunctionalComponent(__VLS_120, new __VLS_120({
    ...{ 'onSelectionChange': {} },
    data: (__VLS_ctx.items),
    rowKey: "id",
}));
const __VLS_122 = __VLS_121({
    ...{ 'onSelectionChange': {} },
    data: (__VLS_ctx.items),
    rowKey: "id",
}, ...__VLS_functionalComponentArgsRest(__VLS_121));
let __VLS_124;
let __VLS_125;
let __VLS_126;
const __VLS_127 = {
    onSelectionChange: (__VLS_ctx.onSelectionChange)
};
__VLS_asFunctionalDirective(__VLS_directives.vLoading)(null, { ...__VLS_directiveBindingRestFields, value: (__VLS_ctx.loading) }, null, null);
__VLS_123.slots.default;
const __VLS_128 = {}.ElTableColumn;
/** @type {[typeof __VLS_components.ElTableColumn, typeof __VLS_components.elTableColumn, ]} */ ;
// @ts-ignore
const __VLS_129 = __VLS_asFunctionalComponent(__VLS_128, new __VLS_128({
    type: "selection",
    width: "48",
}));
const __VLS_130 = __VLS_129({
    type: "selection",
    width: "48",
}, ...__VLS_functionalComponentArgsRest(__VLS_129));
const __VLS_132 = {}.ElTableColumn;
/** @type {[typeof __VLS_components.ElTableColumn, typeof __VLS_components.elTableColumn, typeof __VLS_components.ElTableColumn, typeof __VLS_components.elTableColumn, ]} */ ;
// @ts-ignore
const __VLS_133 = __VLS_asFunctionalComponent(__VLS_132, new __VLS_132({
    label: "设备名称",
    minWidth: "180",
}));
const __VLS_134 = __VLS_133({
    label: "设备名称",
    minWidth: "180",
}, ...__VLS_functionalComponentArgsRest(__VLS_133));
__VLS_135.slots.default;
{
    const { default: __VLS_thisSlot } = __VLS_135.slots;
    const [{ row }] = __VLS_getSlotParams(__VLS_thisSlot);
    __VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
        ...{ class: "name-cell" },
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.strong, __VLS_intrinsicElements.strong)({});
    (row.title);
    __VLS_asFunctionalElement(__VLS_intrinsicElements.span, __VLS_intrinsicElements.span)({});
    (row.serialNo);
}
var __VLS_135;
const __VLS_136 = {}.ElTableColumn;
/** @type {[typeof __VLS_components.ElTableColumn, typeof __VLS_components.elTableColumn, typeof __VLS_components.ElTableColumn, typeof __VLS_components.elTableColumn, ]} */ ;
// @ts-ignore
const __VLS_137 = __VLS_asFunctionalComponent(__VLS_136, new __VLS_136({
    label: "类型",
    width: "120",
}));
const __VLS_138 = __VLS_137({
    label: "类型",
    width: "120",
}, ...__VLS_functionalComponentArgsRest(__VLS_137));
__VLS_139.slots.default;
{
    const { default: __VLS_thisSlot } = __VLS_139.slots;
    const [{ row }] = __VLS_getSlotParams(__VLS_thisSlot);
    (__VLS_ctx.kindLabel(row.kind));
}
var __VLS_139;
const __VLS_140 = {}.ElTableColumn;
/** @type {[typeof __VLS_components.ElTableColumn, typeof __VLS_components.elTableColumn, typeof __VLS_components.ElTableColumn, typeof __VLS_components.elTableColumn, ]} */ ;
// @ts-ignore
const __VLS_141 = __VLS_asFunctionalComponent(__VLS_140, new __VLS_140({
    label: "区域",
    width: "110",
}));
const __VLS_142 = __VLS_141({
    label: "区域",
    width: "110",
}, ...__VLS_functionalComponentArgsRest(__VLS_141));
__VLS_143.slots.default;
{
    const { default: __VLS_thisSlot } = __VLS_143.slots;
    const [{ row }] = __VLS_getSlotParams(__VLS_thisSlot);
    (row.area || '未设置');
}
var __VLS_143;
const __VLS_144 = {}.ElTableColumn;
/** @type {[typeof __VLS_components.ElTableColumn, typeof __VLS_components.elTableColumn, typeof __VLS_components.ElTableColumn, typeof __VLS_components.elTableColumn, ]} */ ;
// @ts-ignore
const __VLS_145 = __VLS_asFunctionalComponent(__VLS_144, new __VLS_144({
    label: "在线状态",
    width: "110",
}));
const __VLS_146 = __VLS_145({
    label: "在线状态",
    width: "110",
}, ...__VLS_functionalComponentArgsRest(__VLS_145));
__VLS_147.slots.default;
{
    const { default: __VLS_thisSlot } = __VLS_147.slots;
    const [{ row }] = __VLS_getSlotParams(__VLS_thisSlot);
    const __VLS_148 = {}.ElTag;
    /** @type {[typeof __VLS_components.ElTag, typeof __VLS_components.elTag, typeof __VLS_components.ElTag, typeof __VLS_components.elTag, ]} */ ;
    // @ts-ignore
    const __VLS_149 = __VLS_asFunctionalComponent(__VLS_148, new __VLS_148({
        type: (row.online ? 'success' : 'info'),
        effect: "plain",
    }));
    const __VLS_150 = __VLS_149({
        type: (row.online ? 'success' : 'info'),
        effect: "plain",
    }, ...__VLS_functionalComponentArgsRest(__VLS_149));
    __VLS_151.slots.default;
    (row.online ? '在线' : '离线');
    var __VLS_151;
}
var __VLS_147;
const __VLS_152 = {}.ElTableColumn;
/** @type {[typeof __VLS_components.ElTableColumn, typeof __VLS_components.elTableColumn, typeof __VLS_components.ElTableColumn, typeof __VLS_components.elTableColumn, ]} */ ;
// @ts-ignore
const __VLS_153 = __VLS_asFunctionalComponent(__VLS_152, new __VLS_152({
    label: "运行状态",
    width: "110",
}));
const __VLS_154 = __VLS_153({
    label: "运行状态",
    width: "110",
}, ...__VLS_functionalComponentArgsRest(__VLS_153));
__VLS_155.slots.default;
{
    const { default: __VLS_thisSlot } = __VLS_155.slots;
    const [{ row }] = __VLS_getSlotParams(__VLS_thisSlot);
    if (row.lockMode) {
        __VLS_asFunctionalElement(__VLS_intrinsicElements.span, __VLS_intrinsicElements.span)({});
        (row.lockMode === 'LOCKED' ? '已上锁' : '已解锁');
    }
    else if (row.powerMode) {
        __VLS_asFunctionalElement(__VLS_intrinsicElements.span, __VLS_intrinsicElements.span)({});
        (row.powerMode === 'ON' ? '运行中' : '已关闭');
    }
    else {
        __VLS_asFunctionalElement(__VLS_intrinsicElements.span, __VLS_intrinsicElements.span)({});
    }
}
var __VLS_155;
const __VLS_156 = {}.ElTableColumn;
/** @type {[typeof __VLS_components.ElTableColumn, typeof __VLS_components.elTableColumn, typeof __VLS_components.ElTableColumn, typeof __VLS_components.elTableColumn, ]} */ ;
// @ts-ignore
const __VLS_157 = __VLS_asFunctionalComponent(__VLS_156, new __VLS_156({
    label: "环境数据",
    minWidth: "160",
}));
const __VLS_158 = __VLS_157({
    label: "环境数据",
    minWidth: "160",
}, ...__VLS_functionalComponentArgsRest(__VLS_157));
__VLS_159.slots.default;
{
    const { default: __VLS_thisSlot } = __VLS_159.slots;
    const [{ row }] = __VLS_getSlotParams(__VLS_thisSlot);
    __VLS_asFunctionalElement(__VLS_intrinsicElements.span, __VLS_intrinsicElements.span)({});
    (row.currentTemp ?? '--');
    (row.currentHumidity ?? '--');
}
var __VLS_159;
const __VLS_160 = {}.ElTableColumn;
/** @type {[typeof __VLS_components.ElTableColumn, typeof __VLS_components.elTableColumn, typeof __VLS_components.ElTableColumn, typeof __VLS_components.elTableColumn, ]} */ ;
// @ts-ignore
const __VLS_161 = __VLS_asFunctionalComponent(__VLS_160, new __VLS_160({
    label: "电量",
    width: "90",
}));
const __VLS_162 = __VLS_161({
    label: "电量",
    width: "90",
}, ...__VLS_functionalComponentArgsRest(__VLS_161));
__VLS_163.slots.default;
{
    const { default: __VLS_thisSlot } = __VLS_163.slots;
    const [{ row }] = __VLS_getSlotParams(__VLS_thisSlot);
    (row.batteryPct ?? '--');
    if (row.batteryPct !== null) {
    }
}
var __VLS_163;
const __VLS_164 = {}.ElTableColumn;
/** @type {[typeof __VLS_components.ElTableColumn, typeof __VLS_components.elTableColumn, typeof __VLS_components.ElTableColumn, typeof __VLS_components.elTableColumn, ]} */ ;
// @ts-ignore
const __VLS_165 = __VLS_asFunctionalComponent(__VLS_164, new __VLS_164({
    label: "最近更新",
    width: "150",
}));
const __VLS_166 = __VLS_165({
    label: "最近更新",
    width: "150",
}, ...__VLS_functionalComponentArgsRest(__VLS_165));
__VLS_167.slots.default;
{
    const { default: __VLS_thisSlot } = __VLS_167.slots;
    const [{ row }] = __VLS_getSlotParams(__VLS_thisSlot);
    (__VLS_ctx.formatTime(row.updatedAt));
}
var __VLS_167;
const __VLS_168 = {}.ElTableColumn;
/** @type {[typeof __VLS_components.ElTableColumn, typeof __VLS_components.elTableColumn, typeof __VLS_components.ElTableColumn, typeof __VLS_components.elTableColumn, ]} */ ;
// @ts-ignore
const __VLS_169 = __VLS_asFunctionalComponent(__VLS_168, new __VLS_168({
    label: "操作",
    width: "320",
    fixed: "right",
}));
const __VLS_170 = __VLS_169({
    label: "操作",
    width: "320",
    fixed: "right",
}, ...__VLS_functionalComponentArgsRest(__VLS_169));
__VLS_171.slots.default;
{
    const { default: __VLS_thisSlot } = __VLS_171.slots;
    const [{ row }] = __VLS_getSlotParams(__VLS_thisSlot);
    __VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
        ...{ class: "op-row" },
    });
    const __VLS_172 = {}.ElButton;
    /** @type {[typeof __VLS_components.ElButton, typeof __VLS_components.elButton, typeof __VLS_components.ElButton, typeof __VLS_components.elButton, ]} */ ;
    // @ts-ignore
    const __VLS_173 = __VLS_asFunctionalComponent(__VLS_172, new __VLS_172({
        ...{ 'onClick': {} },
        text: true,
    }));
    const __VLS_174 = __VLS_173({
        ...{ 'onClick': {} },
        text: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_173));
    let __VLS_176;
    let __VLS_177;
    let __VLS_178;
    const __VLS_179 = {
        onClick: (...[$event]) => {
            __VLS_ctx.openDetail(row);
        }
    };
    __VLS_175.slots.default;
    var __VLS_175;
    const __VLS_180 = {}.ElButton;
    /** @type {[typeof __VLS_components.ElButton, typeof __VLS_components.elButton, typeof __VLS_components.ElButton, typeof __VLS_components.elButton, ]} */ ;
    // @ts-ignore
    const __VLS_181 = __VLS_asFunctionalComponent(__VLS_180, new __VLS_180({
        ...{ 'onClick': {} },
        text: true,
    }));
    const __VLS_182 = __VLS_181({
        ...{ 'onClick': {} },
        text: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_181));
    let __VLS_184;
    let __VLS_185;
    let __VLS_186;
    const __VLS_187 = {
        onClick: (...[$event]) => {
            __VLS_ctx.openEdit(row);
        }
    };
    __VLS_183.slots.default;
    var __VLS_183;
    const __VLS_188 = {}.ElButton;
    /** @type {[typeof __VLS_components.ElButton, typeof __VLS_components.elButton, typeof __VLS_components.ElButton, typeof __VLS_components.elButton, ]} */ ;
    // @ts-ignore
    const __VLS_189 = __VLS_asFunctionalComponent(__VLS_188, new __VLS_188({
        ...{ 'onClick': {} },
        text: true,
    }));
    const __VLS_190 = __VLS_189({
        ...{ 'onClick': {} },
        text: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_189));
    let __VLS_192;
    let __VLS_193;
    let __VLS_194;
    const __VLS_195 = {
        onClick: (...[$event]) => {
            __VLS_ctx.quickAction(row);
        }
    };
    __VLS_191.slots.default;
    (__VLS_ctx.primaryActionLabel(row));
    var __VLS_191;
    const __VLS_196 = {}.ElButton;
    /** @type {[typeof __VLS_components.ElButton, typeof __VLS_components.elButton, typeof __VLS_components.ElButton, typeof __VLS_components.elButton, ]} */ ;
    // @ts-ignore
    const __VLS_197 = __VLS_asFunctionalComponent(__VLS_196, new __VLS_196({
        ...{ 'onClick': {} },
        text: true,
    }));
    const __VLS_198 = __VLS_197({
        ...{ 'onClick': {} },
        text: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_197));
    let __VLS_200;
    let __VLS_201;
    let __VLS_202;
    const __VLS_203 = {
        onClick: (...[$event]) => {
            __VLS_ctx.keepAlive(row);
        }
    };
    __VLS_199.slots.default;
    var __VLS_199;
    const __VLS_204 = {}.ElButton;
    /** @type {[typeof __VLS_components.ElButton, typeof __VLS_components.elButton, typeof __VLS_components.ElButton, typeof __VLS_components.elButton, ]} */ ;
    // @ts-ignore
    const __VLS_205 = __VLS_asFunctionalComponent(__VLS_204, new __VLS_204({
        ...{ 'onClick': {} },
        text: true,
        type: "danger",
    }));
    const __VLS_206 = __VLS_205({
        ...{ 'onClick': {} },
        text: true,
        type: "danger",
    }, ...__VLS_functionalComponentArgsRest(__VLS_205));
    let __VLS_208;
    let __VLS_209;
    let __VLS_210;
    const __VLS_211 = {
        onClick: (...[$event]) => {
            __VLS_ctx.dropDevice(row);
        }
    };
    __VLS_207.slots.default;
    var __VLS_207;
}
var __VLS_171;
var __VLS_123;
var __VLS_19;
const __VLS_212 = {}.ElDialog;
/** @type {[typeof __VLS_components.ElDialog, typeof __VLS_components.elDialog, typeof __VLS_components.ElDialog, typeof __VLS_components.elDialog, ]} */ ;
// @ts-ignore
const __VLS_213 = __VLS_asFunctionalComponent(__VLS_212, new __VLS_212({
    modelValue: (__VLS_ctx.editorVisible),
    title: (__VLS_ctx.editorMode === 'create' ? '新增设备' : '编辑设备'),
    width: "520px",
}));
const __VLS_214 = __VLS_213({
    modelValue: (__VLS_ctx.editorVisible),
    title: (__VLS_ctx.editorMode === 'create' ? '新增设备' : '编辑设备'),
    width: "520px",
}, ...__VLS_functionalComponentArgsRest(__VLS_213));
__VLS_215.slots.default;
const __VLS_216 = {}.ElForm;
/** @type {[typeof __VLS_components.ElForm, typeof __VLS_components.elForm, typeof __VLS_components.ElForm, typeof __VLS_components.elForm, ]} */ ;
// @ts-ignore
const __VLS_217 = __VLS_asFunctionalComponent(__VLS_216, new __VLS_216({
    labelPosition: "top",
}));
const __VLS_218 = __VLS_217({
    labelPosition: "top",
}, ...__VLS_functionalComponentArgsRest(__VLS_217));
__VLS_219.slots.default;
const __VLS_220 = {}.ElFormItem;
/** @type {[typeof __VLS_components.ElFormItem, typeof __VLS_components.elFormItem, typeof __VLS_components.ElFormItem, typeof __VLS_components.elFormItem, ]} */ ;
// @ts-ignore
const __VLS_221 = __VLS_asFunctionalComponent(__VLS_220, new __VLS_220({
    label: "设备名称",
}));
const __VLS_222 = __VLS_221({
    label: "设备名称",
}, ...__VLS_functionalComponentArgsRest(__VLS_221));
__VLS_223.slots.default;
const __VLS_224 = {}.ElInput;
/** @type {[typeof __VLS_components.ElInput, typeof __VLS_components.elInput, ]} */ ;
// @ts-ignore
const __VLS_225 = __VLS_asFunctionalComponent(__VLS_224, new __VLS_224({
    modelValue: (__VLS_ctx.editorForm.title),
    maxlength: "24",
    placeholder: "请输入设备名称",
}));
const __VLS_226 = __VLS_225({
    modelValue: (__VLS_ctx.editorForm.title),
    maxlength: "24",
    placeholder: "请输入设备名称",
}, ...__VLS_functionalComponentArgsRest(__VLS_225));
var __VLS_223;
if (__VLS_ctx.editorMode === 'create') {
    const __VLS_228 = {}.ElFormItem;
    /** @type {[typeof __VLS_components.ElFormItem, typeof __VLS_components.elFormItem, typeof __VLS_components.ElFormItem, typeof __VLS_components.elFormItem, ]} */ ;
    // @ts-ignore
    const __VLS_229 = __VLS_asFunctionalComponent(__VLS_228, new __VLS_228({
        label: "设备类型",
    }));
    const __VLS_230 = __VLS_229({
        label: "设备类型",
    }, ...__VLS_functionalComponentArgsRest(__VLS_229));
    __VLS_231.slots.default;
    const __VLS_232 = {}.ElSelect;
    /** @type {[typeof __VLS_components.ElSelect, typeof __VLS_components.elSelect, typeof __VLS_components.ElSelect, typeof __VLS_components.elSelect, ]} */ ;
    // @ts-ignore
    const __VLS_233 = __VLS_asFunctionalComponent(__VLS_232, new __VLS_232({
        modelValue: (__VLS_ctx.editorForm.kind),
    }));
    const __VLS_234 = __VLS_233({
        modelValue: (__VLS_ctx.editorForm.kind),
    }, ...__VLS_functionalComponentArgsRest(__VLS_233));
    __VLS_235.slots.default;
    const __VLS_236 = {}.ElOption;
    /** @type {[typeof __VLS_components.ElOption, typeof __VLS_components.elOption, ]} */ ;
    // @ts-ignore
    const __VLS_237 = __VLS_asFunctionalComponent(__VLS_236, new __VLS_236({
        label: "智能灯",
        value: "LIGHT",
    }));
    const __VLS_238 = __VLS_237({
        label: "智能灯",
        value: "LIGHT",
    }, ...__VLS_functionalComponentArgsRest(__VLS_237));
    const __VLS_240 = {}.ElOption;
    /** @type {[typeof __VLS_components.ElOption, typeof __VLS_components.elOption, ]} */ ;
    // @ts-ignore
    const __VLS_241 = __VLS_asFunctionalComponent(__VLS_240, new __VLS_240({
        label: "智能插座",
        value: "SOCKET",
    }));
    const __VLS_242 = __VLS_241({
        label: "智能插座",
        value: "SOCKET",
    }, ...__VLS_functionalComponentArgsRest(__VLS_241));
    const __VLS_244 = {}.ElOption;
    /** @type {[typeof __VLS_components.ElOption, typeof __VLS_components.elOption, ]} */ ;
    // @ts-ignore
    const __VLS_245 = __VLS_asFunctionalComponent(__VLS_244, new __VLS_244({
        label: "环境传感器",
        value: "SENSOR",
    }));
    const __VLS_246 = __VLS_245({
        label: "环境传感器",
        value: "SENSOR",
    }, ...__VLS_functionalComponentArgsRest(__VLS_245));
    const __VLS_248 = {}.ElOption;
    /** @type {[typeof __VLS_components.ElOption, typeof __VLS_components.elOption, ]} */ ;
    // @ts-ignore
    const __VLS_249 = __VLS_asFunctionalComponent(__VLS_248, new __VLS_248({
        label: "智能门锁",
        value: "LOCK",
    }));
    const __VLS_250 = __VLS_249({
        label: "智能门锁",
        value: "LOCK",
    }, ...__VLS_functionalComponentArgsRest(__VLS_249));
    const __VLS_252 = {}.ElOption;
    /** @type {[typeof __VLS_components.ElOption, typeof __VLS_components.elOption, ]} */ ;
    // @ts-ignore
    const __VLS_253 = __VLS_asFunctionalComponent(__VLS_252, new __VLS_252({
        label: "空调控制器",
        value: "CLIMATE",
    }));
    const __VLS_254 = __VLS_253({
        label: "空调控制器",
        value: "CLIMATE",
    }, ...__VLS_functionalComponentArgsRest(__VLS_253));
    var __VLS_235;
    var __VLS_231;
}
const __VLS_256 = {}.ElFormItem;
/** @type {[typeof __VLS_components.ElFormItem, typeof __VLS_components.elFormItem, typeof __VLS_components.ElFormItem, typeof __VLS_components.elFormItem, ]} */ ;
// @ts-ignore
const __VLS_257 = __VLS_asFunctionalComponent(__VLS_256, new __VLS_256({
    label: "所属区域",
}));
const __VLS_258 = __VLS_257({
    label: "所属区域",
}, ...__VLS_functionalComponentArgsRest(__VLS_257));
__VLS_259.slots.default;
const __VLS_260 = {}.ElInput;
/** @type {[typeof __VLS_components.ElInput, typeof __VLS_components.elInput, ]} */ ;
// @ts-ignore
const __VLS_261 = __VLS_asFunctionalComponent(__VLS_260, new __VLS_260({
    modelValue: (__VLS_ctx.editorForm.area),
    maxlength: "20",
}));
const __VLS_262 = __VLS_261({
    modelValue: (__VLS_ctx.editorForm.area),
    maxlength: "20",
}, ...__VLS_functionalComponentArgsRest(__VLS_261));
var __VLS_259;
const __VLS_264 = {}.ElFormItem;
/** @type {[typeof __VLS_components.ElFormItem, typeof __VLS_components.elFormItem, typeof __VLS_components.ElFormItem, typeof __VLS_components.elFormItem, ]} */ ;
// @ts-ignore
const __VLS_265 = __VLS_asFunctionalComponent(__VLS_264, new __VLS_264({
    label: "设备说明",
}));
const __VLS_266 = __VLS_265({
    label: "设备说明",
}, ...__VLS_functionalComponentArgsRest(__VLS_265));
__VLS_267.slots.default;
const __VLS_268 = {}.ElInput;
/** @type {[typeof __VLS_components.ElInput, typeof __VLS_components.elInput, ]} */ ;
// @ts-ignore
const __VLS_269 = __VLS_asFunctionalComponent(__VLS_268, new __VLS_268({
    modelValue: (__VLS_ctx.editorForm.note),
    type: "textarea",
    rows: (3),
    maxlength: "60",
}));
const __VLS_270 = __VLS_269({
    modelValue: (__VLS_ctx.editorForm.note),
    type: "textarea",
    rows: (3),
    maxlength: "60",
}, ...__VLS_functionalComponentArgsRest(__VLS_269));
var __VLS_267;
if (__VLS_ctx.editorForm.kind === 'CLIMATE') {
    const __VLS_272 = {}.ElFormItem;
    /** @type {[typeof __VLS_components.ElFormItem, typeof __VLS_components.elFormItem, typeof __VLS_components.ElFormItem, typeof __VLS_components.elFormItem, ]} */ ;
    // @ts-ignore
    const __VLS_273 = __VLS_asFunctionalComponent(__VLS_272, new __VLS_272({
        label: "目标温度",
    }));
    const __VLS_274 = __VLS_273({
        label: "目标温度",
    }, ...__VLS_functionalComponentArgsRest(__VLS_273));
    __VLS_275.slots.default;
    const __VLS_276 = {}.ElInputNumber;
    /** @type {[typeof __VLS_components.ElInputNumber, typeof __VLS_components.elInputNumber, ]} */ ;
    // @ts-ignore
    const __VLS_277 = __VLS_asFunctionalComponent(__VLS_276, new __VLS_276({
        modelValue: (__VLS_ctx.editorForm.targetTemp),
        min: (16),
        max: (32),
    }));
    const __VLS_278 = __VLS_277({
        modelValue: (__VLS_ctx.editorForm.targetTemp),
        min: (16),
        max: (32),
    }, ...__VLS_functionalComponentArgsRest(__VLS_277));
    var __VLS_275;
}
var __VLS_219;
{
    const { footer: __VLS_thisSlot } = __VLS_215.slots;
    const __VLS_280 = {}.ElButton;
    /** @type {[typeof __VLS_components.ElButton, typeof __VLS_components.elButton, typeof __VLS_components.ElButton, typeof __VLS_components.elButton, ]} */ ;
    // @ts-ignore
    const __VLS_281 = __VLS_asFunctionalComponent(__VLS_280, new __VLS_280({
        ...{ 'onClick': {} },
    }));
    const __VLS_282 = __VLS_281({
        ...{ 'onClick': {} },
    }, ...__VLS_functionalComponentArgsRest(__VLS_281));
    let __VLS_284;
    let __VLS_285;
    let __VLS_286;
    const __VLS_287 = {
        onClick: (...[$event]) => {
            __VLS_ctx.editorVisible = false;
        }
    };
    __VLS_283.slots.default;
    var __VLS_283;
    const __VLS_288 = {}.ElButton;
    /** @type {[typeof __VLS_components.ElButton, typeof __VLS_components.elButton, typeof __VLS_components.ElButton, typeof __VLS_components.elButton, ]} */ ;
    // @ts-ignore
    const __VLS_289 = __VLS_asFunctionalComponent(__VLS_288, new __VLS_288({
        ...{ 'onClick': {} },
        type: "primary",
        loading: (__VLS_ctx.submitBusy),
    }));
    const __VLS_290 = __VLS_289({
        ...{ 'onClick': {} },
        type: "primary",
        loading: (__VLS_ctx.submitBusy),
    }, ...__VLS_functionalComponentArgsRest(__VLS_289));
    let __VLS_292;
    let __VLS_293;
    let __VLS_294;
    const __VLS_295 = {
        onClick: (__VLS_ctx.submitEditor)
    };
    __VLS_291.slots.default;
    var __VLS_291;
}
var __VLS_215;
const __VLS_296 = {}.ElDialog;
/** @type {[typeof __VLS_components.ElDialog, typeof __VLS_components.elDialog, typeof __VLS_components.ElDialog, typeof __VLS_components.elDialog, ]} */ ;
// @ts-ignore
const __VLS_297 = __VLS_asFunctionalComponent(__VLS_296, new __VLS_296({
    modelValue: (__VLS_ctx.recordVisible),
    title: "录入环境数据",
    width: "520px",
}));
const __VLS_298 = __VLS_297({
    modelValue: (__VLS_ctx.recordVisible),
    title: "录入环境数据",
    width: "520px",
}, ...__VLS_functionalComponentArgsRest(__VLS_297));
__VLS_299.slots.default;
const __VLS_300 = {}.ElForm;
/** @type {[typeof __VLS_components.ElForm, typeof __VLS_components.elForm, typeof __VLS_components.ElForm, typeof __VLS_components.elForm, ]} */ ;
// @ts-ignore
const __VLS_301 = __VLS_asFunctionalComponent(__VLS_300, new __VLS_300({
    labelPosition: "top",
}));
const __VLS_302 = __VLS_301({
    labelPosition: "top",
}, ...__VLS_functionalComponentArgsRest(__VLS_301));
__VLS_303.slots.default;
const __VLS_304 = {}.ElFormItem;
/** @type {[typeof __VLS_components.ElFormItem, typeof __VLS_components.elFormItem, typeof __VLS_components.ElFormItem, typeof __VLS_components.elFormItem, ]} */ ;
// @ts-ignore
const __VLS_305 = __VLS_asFunctionalComponent(__VLS_304, new __VLS_304({
    label: "当前温度",
}));
const __VLS_306 = __VLS_305({
    label: "当前温度",
}, ...__VLS_functionalComponentArgsRest(__VLS_305));
__VLS_307.slots.default;
const __VLS_308 = {}.ElInputNumber;
/** @type {[typeof __VLS_components.ElInputNumber, typeof __VLS_components.elInputNumber, ]} */ ;
// @ts-ignore
const __VLS_309 = __VLS_asFunctionalComponent(__VLS_308, new __VLS_308({
    modelValue: (__VLS_ctx.recordForm.currentTemp),
    min: (-20),
    max: (80),
    step: (0.5),
}));
const __VLS_310 = __VLS_309({
    modelValue: (__VLS_ctx.recordForm.currentTemp),
    min: (-20),
    max: (80),
    step: (0.5),
}, ...__VLS_functionalComponentArgsRest(__VLS_309));
var __VLS_307;
const __VLS_312 = {}.ElFormItem;
/** @type {[typeof __VLS_components.ElFormItem, typeof __VLS_components.elFormItem, typeof __VLS_components.ElFormItem, typeof __VLS_components.elFormItem, ]} */ ;
// @ts-ignore
const __VLS_313 = __VLS_asFunctionalComponent(__VLS_312, new __VLS_312({
    label: "当前湿度",
}));
const __VLS_314 = __VLS_313({
    label: "当前湿度",
}, ...__VLS_functionalComponentArgsRest(__VLS_313));
__VLS_315.slots.default;
const __VLS_316 = {}.ElInputNumber;
/** @type {[typeof __VLS_components.ElInputNumber, typeof __VLS_components.elInputNumber, ]} */ ;
// @ts-ignore
const __VLS_317 = __VLS_asFunctionalComponent(__VLS_316, new __VLS_316({
    modelValue: (__VLS_ctx.recordForm.currentHumidity),
    min: (0),
    max: (100),
    step: (0.5),
}));
const __VLS_318 = __VLS_317({
    modelValue: (__VLS_ctx.recordForm.currentHumidity),
    min: (0),
    max: (100),
    step: (0.5),
}, ...__VLS_functionalComponentArgsRest(__VLS_317));
var __VLS_315;
const __VLS_320 = {}.ElFormItem;
/** @type {[typeof __VLS_components.ElFormItem, typeof __VLS_components.elFormItem, typeof __VLS_components.ElFormItem, typeof __VLS_components.elFormItem, ]} */ ;
// @ts-ignore
const __VLS_321 = __VLS_asFunctionalComponent(__VLS_320, new __VLS_320({
    label: "设备电量",
}));
const __VLS_322 = __VLS_321({
    label: "设备电量",
}, ...__VLS_functionalComponentArgsRest(__VLS_321));
__VLS_323.slots.default;
const __VLS_324 = {}.ElInputNumber;
/** @type {[typeof __VLS_components.ElInputNumber, typeof __VLS_components.elInputNumber, ]} */ ;
// @ts-ignore
const __VLS_325 = __VLS_asFunctionalComponent(__VLS_324, new __VLS_324({
    modelValue: (__VLS_ctx.recordForm.batteryPct),
    min: (0),
    max: (100),
}));
const __VLS_326 = __VLS_325({
    modelValue: (__VLS_ctx.recordForm.batteryPct),
    min: (0),
    max: (100),
}, ...__VLS_functionalComponentArgsRest(__VLS_325));
var __VLS_323;
const __VLS_328 = {}.ElFormItem;
/** @type {[typeof __VLS_components.ElFormItem, typeof __VLS_components.elFormItem, typeof __VLS_components.ElFormItem, typeof __VLS_components.elFormItem, ]} */ ;
// @ts-ignore
const __VLS_329 = __VLS_asFunctionalComponent(__VLS_328, new __VLS_328({
    label: "状态说明",
}));
const __VLS_330 = __VLS_329({
    label: "状态说明",
}, ...__VLS_functionalComponentArgsRest(__VLS_329));
__VLS_331.slots.default;
const __VLS_332 = {}.ElInput;
/** @type {[typeof __VLS_components.ElInput, typeof __VLS_components.elInput, ]} */ ;
// @ts-ignore
const __VLS_333 = __VLS_asFunctionalComponent(__VLS_332, new __VLS_332({
    modelValue: (__VLS_ctx.recordForm.mark),
    maxlength: "40",
}));
const __VLS_334 = __VLS_333({
    modelValue: (__VLS_ctx.recordForm.mark),
    maxlength: "40",
}, ...__VLS_functionalComponentArgsRest(__VLS_333));
var __VLS_331;
var __VLS_303;
{
    const { footer: __VLS_thisSlot } = __VLS_299.slots;
    const __VLS_336 = {}.ElButton;
    /** @type {[typeof __VLS_components.ElButton, typeof __VLS_components.elButton, typeof __VLS_components.ElButton, typeof __VLS_components.elButton, ]} */ ;
    // @ts-ignore
    const __VLS_337 = __VLS_asFunctionalComponent(__VLS_336, new __VLS_336({
        ...{ 'onClick': {} },
    }));
    const __VLS_338 = __VLS_337({
        ...{ 'onClick': {} },
    }, ...__VLS_functionalComponentArgsRest(__VLS_337));
    let __VLS_340;
    let __VLS_341;
    let __VLS_342;
    const __VLS_343 = {
        onClick: (...[$event]) => {
            __VLS_ctx.recordVisible = false;
        }
    };
    __VLS_339.slots.default;
    var __VLS_339;
    const __VLS_344 = {}.ElButton;
    /** @type {[typeof __VLS_components.ElButton, typeof __VLS_components.elButton, typeof __VLS_components.ElButton, typeof __VLS_components.elButton, ]} */ ;
    // @ts-ignore
    const __VLS_345 = __VLS_asFunctionalComponent(__VLS_344, new __VLS_344({
        ...{ 'onClick': {} },
        type: "primary",
        loading: (__VLS_ctx.submitBusy),
    }));
    const __VLS_346 = __VLS_345({
        ...{ 'onClick': {} },
        type: "primary",
        loading: (__VLS_ctx.submitBusy),
    }, ...__VLS_functionalComponentArgsRest(__VLS_345));
    let __VLS_348;
    let __VLS_349;
    let __VLS_350;
    const __VLS_351 = {
        onClick: (__VLS_ctx.submitRecord)
    };
    __VLS_347.slots.default;
    var __VLS_347;
}
var __VLS_299;
const __VLS_352 = {}.ElDrawer;
/** @type {[typeof __VLS_components.ElDrawer, typeof __VLS_components.elDrawer, typeof __VLS_components.ElDrawer, typeof __VLS_components.elDrawer, ]} */ ;
// @ts-ignore
const __VLS_353 = __VLS_asFunctionalComponent(__VLS_352, new __VLS_352({
    modelValue: (__VLS_ctx.detailVisible),
    size: "560px",
    title: "设备详情",
    destroyOnClose: true,
}));
const __VLS_354 = __VLS_353({
    modelValue: (__VLS_ctx.detailVisible),
    size: "560px",
    title: "设备详情",
    destroyOnClose: true,
}, ...__VLS_functionalComponentArgsRest(__VLS_353));
__VLS_355.slots.default;
if (__VLS_ctx.detailData) {
    __VLS_asFunctionalElement(__VLS_intrinsicElements.section, __VLS_intrinsicElements.section)({
        ...{ class: "detail-top" },
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({});
    __VLS_asFunctionalElement(__VLS_intrinsicElements.span, __VLS_intrinsicElements.span)({
        ...{ class: "head-kicker" },
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.h3, __VLS_intrinsicElements.h3)({});
    (__VLS_ctx.detailData.profile.title);
    __VLS_asFunctionalElement(__VLS_intrinsicElements.p, __VLS_intrinsicElements.p)({});
    (__VLS_ctx.kindLabel(__VLS_ctx.detailData.profile.kind));
    (__VLS_ctx.detailData.profile.area || '未设置区域');
    const __VLS_356 = {}.ElTag;
    /** @type {[typeof __VLS_components.ElTag, typeof __VLS_components.elTag, typeof __VLS_components.ElTag, typeof __VLS_components.elTag, ]} */ ;
    // @ts-ignore
    const __VLS_357 = __VLS_asFunctionalComponent(__VLS_356, new __VLS_356({
        type: (__VLS_ctx.detailData.profile.online ? 'success' : 'info'),
        effect: "plain",
    }));
    const __VLS_358 = __VLS_357({
        type: (__VLS_ctx.detailData.profile.online ? 'success' : 'info'),
        effect: "plain",
    }, ...__VLS_functionalComponentArgsRest(__VLS_357));
    __VLS_359.slots.default;
    (__VLS_ctx.detailData.profile.online ? '在线' : '离线');
    var __VLS_359;
    __VLS_asFunctionalElement(__VLS_intrinsicElements.section, __VLS_intrinsicElements.section)({
        ...{ class: "detail-block" },
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
        ...{ class: "detail-kv" },
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.span, __VLS_intrinsicElements.span)({});
    __VLS_asFunctionalElement(__VLS_intrinsicElements.strong, __VLS_intrinsicElements.strong)({});
    (__VLS_ctx.detailData.profile.serialNo);
    __VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
        ...{ class: "detail-kv" },
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.span, __VLS_intrinsicElements.span)({});
    __VLS_asFunctionalElement(__VLS_intrinsicElements.strong, __VLS_intrinsicElements.strong)({});
    (__VLS_ctx.detailData.profile.batteryPct ?? '--');
    __VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
        ...{ class: "detail-kv" },
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.span, __VLS_intrinsicElements.span)({});
    __VLS_asFunctionalElement(__VLS_intrinsicElements.strong, __VLS_intrinsicElements.strong)({});
    (__VLS_ctx.detailData.profile.currentTemp ?? '--');
    __VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
        ...{ class: "detail-kv" },
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.span, __VLS_intrinsicElements.span)({});
    __VLS_asFunctionalElement(__VLS_intrinsicElements.strong, __VLS_intrinsicElements.strong)({});
    (__VLS_ctx.detailData.profile.currentHumidity ?? '--');
    __VLS_asFunctionalElement(__VLS_intrinsicElements.section, __VLS_intrinsicElements.section)({
        ...{ class: "detail-block" },
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
        ...{ class: "detail-head" },
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.h4, __VLS_intrinsicElements.h4)({});
    __VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
        ...{ class: "quick-ops" },
    });
    if (__VLS_ctx.detailData.profile.kind === 'LIGHT' || __VLS_ctx.detailData.profile.kind === 'SOCKET') {
        const __VLS_360 = {}.ElButton;
        /** @type {[typeof __VLS_components.ElButton, typeof __VLS_components.elButton, typeof __VLS_components.ElButton, typeof __VLS_components.elButton, ]} */ ;
        // @ts-ignore
        const __VLS_361 = __VLS_asFunctionalComponent(__VLS_360, new __VLS_360({
            ...{ 'onClick': {} },
        }));
        const __VLS_362 = __VLS_361({
            ...{ 'onClick': {} },
        }, ...__VLS_functionalComponentArgsRest(__VLS_361));
        let __VLS_364;
        let __VLS_365;
        let __VLS_366;
        const __VLS_367 = {
            onClick: (...[$event]) => {
                if (!(__VLS_ctx.detailData))
                    return;
                if (!(__VLS_ctx.detailData.profile.kind === 'LIGHT' || __VLS_ctx.detailData.profile.kind === 'SOCKET'))
                    return;
                __VLS_ctx.sendPower(__VLS_ctx.detailData.profile, 'ON');
            }
        };
        __VLS_363.slots.default;
        var __VLS_363;
        const __VLS_368 = {}.ElButton;
        /** @type {[typeof __VLS_components.ElButton, typeof __VLS_components.elButton, typeof __VLS_components.ElButton, typeof __VLS_components.elButton, ]} */ ;
        // @ts-ignore
        const __VLS_369 = __VLS_asFunctionalComponent(__VLS_368, new __VLS_368({
            ...{ 'onClick': {} },
        }));
        const __VLS_370 = __VLS_369({
            ...{ 'onClick': {} },
        }, ...__VLS_functionalComponentArgsRest(__VLS_369));
        let __VLS_372;
        let __VLS_373;
        let __VLS_374;
        const __VLS_375 = {
            onClick: (...[$event]) => {
                if (!(__VLS_ctx.detailData))
                    return;
                if (!(__VLS_ctx.detailData.profile.kind === 'LIGHT' || __VLS_ctx.detailData.profile.kind === 'SOCKET'))
                    return;
                __VLS_ctx.sendPower(__VLS_ctx.detailData.profile, 'OFF');
            }
        };
        __VLS_371.slots.default;
        var __VLS_371;
    }
    else if (__VLS_ctx.detailData.profile.kind === 'LOCK') {
        const __VLS_376 = {}.ElButton;
        /** @type {[typeof __VLS_components.ElButton, typeof __VLS_components.elButton, typeof __VLS_components.ElButton, typeof __VLS_components.elButton, ]} */ ;
        // @ts-ignore
        const __VLS_377 = __VLS_asFunctionalComponent(__VLS_376, new __VLS_376({
            ...{ 'onClick': {} },
        }));
        const __VLS_378 = __VLS_377({
            ...{ 'onClick': {} },
        }, ...__VLS_functionalComponentArgsRest(__VLS_377));
        let __VLS_380;
        let __VLS_381;
        let __VLS_382;
        const __VLS_383 = {
            onClick: (...[$event]) => {
                if (!(__VLS_ctx.detailData))
                    return;
                if (!!(__VLS_ctx.detailData.profile.kind === 'LIGHT' || __VLS_ctx.detailData.profile.kind === 'SOCKET'))
                    return;
                if (!(__VLS_ctx.detailData.profile.kind === 'LOCK'))
                    return;
                __VLS_ctx.sendLock(__VLS_ctx.detailData.profile, 'LOCKED');
            }
        };
        __VLS_379.slots.default;
        var __VLS_379;
        const __VLS_384 = {}.ElButton;
        /** @type {[typeof __VLS_components.ElButton, typeof __VLS_components.elButton, typeof __VLS_components.ElButton, typeof __VLS_components.elButton, ]} */ ;
        // @ts-ignore
        const __VLS_385 = __VLS_asFunctionalComponent(__VLS_384, new __VLS_384({
            ...{ 'onClick': {} },
        }));
        const __VLS_386 = __VLS_385({
            ...{ 'onClick': {} },
        }, ...__VLS_functionalComponentArgsRest(__VLS_385));
        let __VLS_388;
        let __VLS_389;
        let __VLS_390;
        const __VLS_391 = {
            onClick: (...[$event]) => {
                if (!(__VLS_ctx.detailData))
                    return;
                if (!!(__VLS_ctx.detailData.profile.kind === 'LIGHT' || __VLS_ctx.detailData.profile.kind === 'SOCKET'))
                    return;
                if (!(__VLS_ctx.detailData.profile.kind === 'LOCK'))
                    return;
                __VLS_ctx.sendLock(__VLS_ctx.detailData.profile, 'UNLOCKED');
            }
        };
        __VLS_387.slots.default;
        var __VLS_387;
    }
    else if (__VLS_ctx.detailData.profile.kind === 'CLIMATE') {
        const __VLS_392 = {}.ElInputNumber;
        /** @type {[typeof __VLS_components.ElInputNumber, typeof __VLS_components.elInputNumber, ]} */ ;
        // @ts-ignore
        const __VLS_393 = __VLS_asFunctionalComponent(__VLS_392, new __VLS_392({
            modelValue: (__VLS_ctx.tempDraft[__VLS_ctx.detailData.profile.id]),
            min: (16),
            max: (32),
        }));
        const __VLS_394 = __VLS_393({
            modelValue: (__VLS_ctx.tempDraft[__VLS_ctx.detailData.profile.id]),
            min: (16),
            max: (32),
        }, ...__VLS_functionalComponentArgsRest(__VLS_393));
        const __VLS_396 = {}.ElButton;
        /** @type {[typeof __VLS_components.ElButton, typeof __VLS_components.elButton, typeof __VLS_components.ElButton, typeof __VLS_components.elButton, ]} */ ;
        // @ts-ignore
        const __VLS_397 = __VLS_asFunctionalComponent(__VLS_396, new __VLS_396({
            ...{ 'onClick': {} },
            type: "primary",
        }));
        const __VLS_398 = __VLS_397({
            ...{ 'onClick': {} },
            type: "primary",
        }, ...__VLS_functionalComponentArgsRest(__VLS_397));
        let __VLS_400;
        let __VLS_401;
        let __VLS_402;
        const __VLS_403 = {
            onClick: (...[$event]) => {
                if (!(__VLS_ctx.detailData))
                    return;
                if (!!(__VLS_ctx.detailData.profile.kind === 'LIGHT' || __VLS_ctx.detailData.profile.kind === 'SOCKET'))
                    return;
                if (!!(__VLS_ctx.detailData.profile.kind === 'LOCK'))
                    return;
                if (!(__VLS_ctx.detailData.profile.kind === 'CLIMATE'))
                    return;
                __VLS_ctx.sendClimate(__VLS_ctx.detailData.profile);
            }
        };
        __VLS_399.slots.default;
        var __VLS_399;
    }
    else {
        const __VLS_404 = {}.ElButton;
        /** @type {[typeof __VLS_components.ElButton, typeof __VLS_components.elButton, typeof __VLS_components.ElButton, typeof __VLS_components.elButton, ]} */ ;
        // @ts-ignore
        const __VLS_405 = __VLS_asFunctionalComponent(__VLS_404, new __VLS_404({
            ...{ 'onClick': {} },
        }));
        const __VLS_406 = __VLS_405({
            ...{ 'onClick': {} },
        }, ...__VLS_functionalComponentArgsRest(__VLS_405));
        let __VLS_408;
        let __VLS_409;
        let __VLS_410;
        const __VLS_411 = {
            onClick: (...[$event]) => {
                if (!(__VLS_ctx.detailData))
                    return;
                if (!!(__VLS_ctx.detailData.profile.kind === 'LIGHT' || __VLS_ctx.detailData.profile.kind === 'SOCKET'))
                    return;
                if (!!(__VLS_ctx.detailData.profile.kind === 'LOCK'))
                    return;
                if (!!(__VLS_ctx.detailData.profile.kind === 'CLIMATE'))
                    return;
                __VLS_ctx.openRecord(__VLS_ctx.detailData.profile);
            }
        };
        __VLS_407.slots.default;
        var __VLS_407;
    }
    __VLS_asFunctionalElement(__VLS_intrinsicElements.section, __VLS_intrinsicElements.section)({
        ...{ class: "detail-block" },
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
        ...{ class: "detail-head" },
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.h4, __VLS_intrinsicElements.h4)({});
    __VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
        ...{ class: "timeline-list" },
    });
    for (const [item] of __VLS_getVForSourceType((__VLS_ctx.detailData.records))) {
        __VLS_asFunctionalElement(__VLS_intrinsicElements.article, __VLS_intrinsicElements.article)({
            key: (item.id),
            ...{ class: "timeline-row" },
        });
        __VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({});
        __VLS_asFunctionalElement(__VLS_intrinsicElements.strong, __VLS_intrinsicElements.strong)({});
        (item.mark || '状态更新');
        __VLS_asFunctionalElement(__VLS_intrinsicElements.p, __VLS_intrinsicElements.p)({});
        (__VLS_ctx.formatTime(item.capturedAt));
        __VLS_asFunctionalElement(__VLS_intrinsicElements.span, __VLS_intrinsicElements.span)({});
        (item.currentTemp ?? '--');
        (item.currentHumidity ?? '--');
    }
    __VLS_asFunctionalElement(__VLS_intrinsicElements.section, __VLS_intrinsicElements.section)({
        ...{ class: "detail-block" },
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
        ...{ class: "detail-head" },
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.h4, __VLS_intrinsicElements.h4)({});
    __VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
        ...{ class: "timeline-list" },
    });
    for (const [item] of __VLS_getVForSourceType((__VLS_ctx.detailData.actions))) {
        __VLS_asFunctionalElement(__VLS_intrinsicElements.article, __VLS_intrinsicElements.article)({
            key: (item.id),
            ...{ class: "timeline-row" },
        });
        __VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({});
        __VLS_asFunctionalElement(__VLS_intrinsicElements.strong, __VLS_intrinsicElements.strong)({});
        (item.actionText);
        __VLS_asFunctionalElement(__VLS_intrinsicElements.p, __VLS_intrinsicElements.p)({});
        (item.resultText);
        __VLS_asFunctionalElement(__VLS_intrinsicElements.span, __VLS_intrinsicElements.span)({});
        (__VLS_ctx.formatTime(item.createdAt));
    }
}
var __VLS_355;
/** @type {__VLS_StyleScopedClasses['ledger-shell']} */ ;
/** @type {__VLS_StyleScopedClasses['ledger-head']} */ ;
/** @type {__VLS_StyleScopedClasses['head-kicker']} */ ;
/** @type {__VLS_StyleScopedClasses['head-actions']} */ ;
/** @type {__VLS_StyleScopedClasses['ledger-card']} */ ;
/** @type {__VLS_StyleScopedClasses['query-grid']} */ ;
/** @type {__VLS_StyleScopedClasses['batch-bar']} */ ;
/** @type {__VLS_StyleScopedClasses['batch-actions']} */ ;
/** @type {__VLS_StyleScopedClasses['name-cell']} */ ;
/** @type {__VLS_StyleScopedClasses['op-row']} */ ;
/** @type {__VLS_StyleScopedClasses['detail-top']} */ ;
/** @type {__VLS_StyleScopedClasses['head-kicker']} */ ;
/** @type {__VLS_StyleScopedClasses['detail-block']} */ ;
/** @type {__VLS_StyleScopedClasses['detail-kv']} */ ;
/** @type {__VLS_StyleScopedClasses['detail-kv']} */ ;
/** @type {__VLS_StyleScopedClasses['detail-kv']} */ ;
/** @type {__VLS_StyleScopedClasses['detail-kv']} */ ;
/** @type {__VLS_StyleScopedClasses['detail-block']} */ ;
/** @type {__VLS_StyleScopedClasses['detail-head']} */ ;
/** @type {__VLS_StyleScopedClasses['quick-ops']} */ ;
/** @type {__VLS_StyleScopedClasses['detail-block']} */ ;
/** @type {__VLS_StyleScopedClasses['detail-head']} */ ;
/** @type {__VLS_StyleScopedClasses['timeline-list']} */ ;
/** @type {__VLS_StyleScopedClasses['timeline-row']} */ ;
/** @type {__VLS_StyleScopedClasses['detail-block']} */ ;
/** @type {__VLS_StyleScopedClasses['detail-head']} */ ;
/** @type {__VLS_StyleScopedClasses['timeline-list']} */ ;
/** @type {__VLS_StyleScopedClasses['timeline-row']} */ ;
var __VLS_dollars;
const __VLS_self = (await import('vue')).defineComponent({
    setup() {
        return {
            loading: loading,
            submitBusy: submitBusy,
            items: items,
            selectedIds: selectedIds,
            editorVisible: editorVisible,
            recordVisible: recordVisible,
            detailVisible: detailVisible,
            editorMode: editorMode,
            detailData: detailData,
            tempDraft: tempDraft,
            filters: filters,
            editorForm: editorForm,
            recordForm: recordForm,
            areaOptions: areaOptions,
            kindLabel: kindLabel,
            formatTime: formatTime,
            onSelectionChange: onSelectionChange,
            openCreate: openCreate,
            openEdit: openEdit,
            openRecord: openRecord,
            openDetail: openDetail,
            reload: reload,
            submitEditor: submitEditor,
            submitRecord: submitRecord,
            sendPower: sendPower,
            sendLock: sendLock,
            sendClimate: sendClimate,
            keepAlive: keepAlive,
            quickAction: quickAction,
            primaryActionLabel: primaryActionLabel,
            runBatch: runBatch,
            dropDevice: dropDevice,
        };
    },
});
export default (await import('vue')).defineComponent({
    setup() {
        return {};
    },
});
; /* PartiallyEnd: #4569/main.vue */
