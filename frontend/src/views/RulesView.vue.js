import { computed, onMounted, reactive, ref } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { z } from 'zod';
import { deviceApi, ruleApi } from '../api/hub';
const rows = ref([]);
const devices = ref([]);
const loading = ref(false);
const forbidden = ref(false);
const editorVisible = ref(false);
const editorMode = ref('create');
const currentId = ref('');
const form = reactive({
    title: '',
    sourceDeviceId: '',
    targetDeviceId: '',
    triggerType: 'DEVICE_OFFLINE',
    threshold: 30,
    actionType: 'TURN_ON',
    actionValue: 23,
    enabled: true,
});
const saveRule = z.object({
    title: z.string().min(2, '规则名称至少 2 个字'),
    sourceDeviceId: z.string().nullable().optional(),
    targetDeviceId: z.string().min(1, '请选择执行设备'),
    triggerType: z.enum(['DEVICE_OFFLINE', 'LOW_BATTERY', 'TEMP_HIGH', 'HUMIDITY_HIGH']),
    threshold: z.number().nullable().optional(),
    actionType: z.enum(['TURN_ON', 'TURN_OFF', 'LOCK', 'UNLOCK', 'SET_TEMPERATURE']),
    actionValue: z.number().nullable().optional(),
    enabled: z.boolean(),
});
const needThreshold = computed(() => form.triggerType === 'LOW_BATTERY' || form.triggerType === 'TEMP_HIGH' || form.triggerType === 'HUMIDITY_HIGH');
function resetForm() {
    currentId.value = '';
    form.title = '';
    form.sourceDeviceId = '';
    form.targetDeviceId = '';
    form.triggerType = 'DEVICE_OFFLINE';
    form.threshold = 30;
    form.actionType = 'TURN_ON';
    form.actionValue = 23;
    form.enabled = true;
}
function triggerLabel(type, threshold) {
    const map = {
        DEVICE_OFFLINE: '设备离线',
        LOW_BATTERY: `电量低于 ${threshold ?? '--'}%`,
        TEMP_HIGH: `温度高于 ${threshold ?? '--'}℃`,
        HUMIDITY_HIGH: `湿度高于 ${threshold ?? '--'}%`,
    };
    return map[type];
}
function actionLabel(type, value) {
    const map = {
        TURN_ON: '开启设备',
        TURN_OFF: '关闭设备',
        LOCK: '门锁上锁',
        UNLOCK: '门锁解锁',
        SET_TEMPERATURE: `设置温度 ${value ?? '--'}℃`,
    };
    return map[type];
}
function openCreate() {
    editorMode.value = 'create';
    resetForm();
    editorVisible.value = true;
}
function openEdit(row) {
    editorMode.value = 'edit';
    currentId.value = row.id;
    form.title = row.title;
    form.sourceDeviceId = row.sourceDeviceId;
    form.targetDeviceId = row.targetDeviceId;
    form.triggerType = row.triggerType;
    form.threshold = row.threshold;
    form.actionType = row.actionType;
    form.actionValue = row.actionValue;
    form.enabled = row.enabled;
    editorVisible.value = true;
}
async function reload() {
    loading.value = true;
    forbidden.value = false;
    try {
        const [ruleRows, deviceRows] = await Promise.all([
            ruleApi.list(),
            deviceApi.list(),
        ]);
        rows.value = ruleRows;
        devices.value = deviceRows;
    }
    catch (error) {
        if (error?.response?.status === 403) {
            forbidden.value = true;
            rows.value = [];
            devices.value = [];
            return;
        }
    }
    finally {
        loading.value = false;
    }
}
async function submitEditor() {
    const checked = saveRule.safeParse({
        ...form,
        sourceDeviceId: form.sourceDeviceId || null,
        threshold: needThreshold.value ? form.threshold : null,
        actionValue: form.actionType === 'SET_TEMPERATURE' ? form.actionValue : null,
    });
    if (!checked.success) {
        ElMessage.warning(checked.error.issues[0]?.message || '请检查规则信息');
        return;
    }
    if (editorMode.value === 'create') {
        try {
            await ruleApi.create(checked.data);
            ElMessage.success('规则已创建');
        }
        catch {
            return;
        }
    }
    else {
        try {
            await ruleApi.update(currentId.value, checked.data);
            ElMessage.success('规则已更新');
        }
        catch {
            return;
        }
    }
    editorVisible.value = false;
    await reload();
}
async function dropRule(row) {
    await ElMessageBox.confirm(`确定删除规则“${row.title}”吗？`, '删除联动规则', {
        confirmButtonText: '确认删除',
        cancelButtonText: '取消',
        type: 'warning',
    });
    try {
        await ruleApi.remove(row.id);
        ElMessage.success('规则已删除');
    }
    catch {
        return;
    }
    await reload();
}
onMounted(() => {
    void reload();
});
debugger; /* PartiallyEnd: #3632/scriptSetup.vue */
const __VLS_ctx = {};
let __VLS_components;
let __VLS_directives;
/** @type {__VLS_StyleScopedClasses['head-row']} */ ;
// CSS variable injection 
// CSS variable injection end 
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "page-grid" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.section, __VLS_intrinsicElements.section)({
    ...{ class: "head-row" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({});
__VLS_asFunctionalElement(__VLS_intrinsicElements.span, __VLS_intrinsicElements.span)({
    ...{ class: "panel-kicker" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.h2, __VLS_intrinsicElements.h2)({});
const __VLS_0 = {}.ElButton;
/** @type {[typeof __VLS_components.ElButton, typeof __VLS_components.elButton, typeof __VLS_components.ElButton, typeof __VLS_components.elButton, ]} */ ;
// @ts-ignore
const __VLS_1 = __VLS_asFunctionalComponent(__VLS_0, new __VLS_0({
    ...{ 'onClick': {} },
    type: "primary",
    disabled: (__VLS_ctx.forbidden),
}));
const __VLS_2 = __VLS_1({
    ...{ 'onClick': {} },
    type: "primary",
    disabled: (__VLS_ctx.forbidden),
}, ...__VLS_functionalComponentArgsRest(__VLS_1));
let __VLS_4;
let __VLS_5;
let __VLS_6;
const __VLS_7 = {
    onClick: (__VLS_ctx.openCreate)
};
__VLS_3.slots.default;
var __VLS_3;
if (__VLS_ctx.forbidden) {
    const __VLS_8 = {}.ElResult;
    /** @type {[typeof __VLS_components.ElResult, typeof __VLS_components.elResult, ]} */ ;
    // @ts-ignore
    const __VLS_9 = __VLS_asFunctionalComponent(__VLS_8, new __VLS_8({
        icon: "warning",
        title: "当前账号暂时无法访问联动规则",
        subTitle: "请使用管理员账号重新登录后再进入此页面。",
    }));
    const __VLS_10 = __VLS_9({
        icon: "warning",
        title: "当前账号暂时无法访问联动规则",
        subTitle: "请使用管理员账号重新登录后再进入此页面。",
    }, ...__VLS_functionalComponentArgsRest(__VLS_9));
}
else {
    const __VLS_12 = {}.ElCard;
    /** @type {[typeof __VLS_components.ElCard, typeof __VLS_components.elCard, typeof __VLS_components.ElCard, typeof __VLS_components.elCard, ]} */ ;
    // @ts-ignore
    const __VLS_13 = __VLS_asFunctionalComponent(__VLS_12, new __VLS_12({
        shadow: "never",
        ...{ class: "panel-card" },
    }));
    const __VLS_14 = __VLS_13({
        shadow: "never",
        ...{ class: "panel-card" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_13));
    __VLS_15.slots.default;
    const __VLS_16 = {}.ElSkeleton;
    /** @type {[typeof __VLS_components.ElSkeleton, typeof __VLS_components.elSkeleton, typeof __VLS_components.ElSkeleton, typeof __VLS_components.elSkeleton, ]} */ ;
    // @ts-ignore
    const __VLS_17 = __VLS_asFunctionalComponent(__VLS_16, new __VLS_16({
        loading: (__VLS_ctx.loading),
        animated: true,
        rows: (6),
    }));
    const __VLS_18 = __VLS_17({
        loading: (__VLS_ctx.loading),
        animated: true,
        rows: (6),
    }, ...__VLS_functionalComponentArgsRest(__VLS_17));
    __VLS_19.slots.default;
    const __VLS_20 = {}.ElTable;
    /** @type {[typeof __VLS_components.ElTable, typeof __VLS_components.elTable, typeof __VLS_components.ElTable, typeof __VLS_components.elTable, ]} */ ;
    // @ts-ignore
    const __VLS_21 = __VLS_asFunctionalComponent(__VLS_20, new __VLS_20({
        data: (__VLS_ctx.rows),
    }));
    const __VLS_22 = __VLS_21({
        data: (__VLS_ctx.rows),
    }, ...__VLS_functionalComponentArgsRest(__VLS_21));
    __VLS_23.slots.default;
    const __VLS_24 = {}.ElTableColumn;
    /** @type {[typeof __VLS_components.ElTableColumn, typeof __VLS_components.elTableColumn, typeof __VLS_components.ElTableColumn, typeof __VLS_components.elTableColumn, ]} */ ;
    // @ts-ignore
    const __VLS_25 = __VLS_asFunctionalComponent(__VLS_24, new __VLS_24({
        label: "规则名称",
        minWidth: "180",
    }));
    const __VLS_26 = __VLS_25({
        label: "规则名称",
        minWidth: "180",
    }, ...__VLS_functionalComponentArgsRest(__VLS_25));
    __VLS_27.slots.default;
    {
        const { default: __VLS_thisSlot } = __VLS_27.slots;
        const [{ row }] = __VLS_getSlotParams(__VLS_thisSlot);
        (row.title);
    }
    var __VLS_27;
    const __VLS_28 = {}.ElTableColumn;
    /** @type {[typeof __VLS_components.ElTableColumn, typeof __VLS_components.elTableColumn, typeof __VLS_components.ElTableColumn, typeof __VLS_components.elTableColumn, ]} */ ;
    // @ts-ignore
    const __VLS_29 = __VLS_asFunctionalComponent(__VLS_28, new __VLS_28({
        label: "触发条件",
        minWidth: "180",
    }));
    const __VLS_30 = __VLS_29({
        label: "触发条件",
        minWidth: "180",
    }, ...__VLS_functionalComponentArgsRest(__VLS_29));
    __VLS_31.slots.default;
    {
        const { default: __VLS_thisSlot } = __VLS_31.slots;
        const [{ row }] = __VLS_getSlotParams(__VLS_thisSlot);
        (__VLS_ctx.triggerLabel(row.triggerType, row.threshold));
    }
    var __VLS_31;
    const __VLS_32 = {}.ElTableColumn;
    /** @type {[typeof __VLS_components.ElTableColumn, typeof __VLS_components.elTableColumn, typeof __VLS_components.ElTableColumn, typeof __VLS_components.elTableColumn, ]} */ ;
    // @ts-ignore
    const __VLS_33 = __VLS_asFunctionalComponent(__VLS_32, new __VLS_32({
        label: "来源设备",
        minWidth: "140",
    }));
    const __VLS_34 = __VLS_33({
        label: "来源设备",
        minWidth: "140",
    }, ...__VLS_functionalComponentArgsRest(__VLS_33));
    __VLS_35.slots.default;
    {
        const { default: __VLS_thisSlot } = __VLS_35.slots;
        const [{ row }] = __VLS_getSlotParams(__VLS_thisSlot);
        (row.sourceDeviceTitle);
    }
    var __VLS_35;
    const __VLS_36 = {}.ElTableColumn;
    /** @type {[typeof __VLS_components.ElTableColumn, typeof __VLS_components.elTableColumn, typeof __VLS_components.ElTableColumn, typeof __VLS_components.elTableColumn, ]} */ ;
    // @ts-ignore
    const __VLS_37 = __VLS_asFunctionalComponent(__VLS_36, new __VLS_36({
        label: "执行设备",
        minWidth: "140",
    }));
    const __VLS_38 = __VLS_37({
        label: "执行设备",
        minWidth: "140",
    }, ...__VLS_functionalComponentArgsRest(__VLS_37));
    __VLS_39.slots.default;
    {
        const { default: __VLS_thisSlot } = __VLS_39.slots;
        const [{ row }] = __VLS_getSlotParams(__VLS_thisSlot);
        (row.targetDeviceTitle);
    }
    var __VLS_39;
    const __VLS_40 = {}.ElTableColumn;
    /** @type {[typeof __VLS_components.ElTableColumn, typeof __VLS_components.elTableColumn, typeof __VLS_components.ElTableColumn, typeof __VLS_components.elTableColumn, ]} */ ;
    // @ts-ignore
    const __VLS_41 = __VLS_asFunctionalComponent(__VLS_40, new __VLS_40({
        label: "动作",
        minWidth: "150",
    }));
    const __VLS_42 = __VLS_41({
        label: "动作",
        minWidth: "150",
    }, ...__VLS_functionalComponentArgsRest(__VLS_41));
    __VLS_43.slots.default;
    {
        const { default: __VLS_thisSlot } = __VLS_43.slots;
        const [{ row }] = __VLS_getSlotParams(__VLS_thisSlot);
        (__VLS_ctx.actionLabel(row.actionType, row.actionValue));
    }
    var __VLS_43;
    const __VLS_44 = {}.ElTableColumn;
    /** @type {[typeof __VLS_components.ElTableColumn, typeof __VLS_components.elTableColumn, typeof __VLS_components.ElTableColumn, typeof __VLS_components.elTableColumn, ]} */ ;
    // @ts-ignore
    const __VLS_45 = __VLS_asFunctionalComponent(__VLS_44, new __VLS_44({
        label: "启用",
        width: "90",
    }));
    const __VLS_46 = __VLS_45({
        label: "启用",
        width: "90",
    }, ...__VLS_functionalComponentArgsRest(__VLS_45));
    __VLS_47.slots.default;
    {
        const { default: __VLS_thisSlot } = __VLS_47.slots;
        const [{ row }] = __VLS_getSlotParams(__VLS_thisSlot);
        (row.enabled ? '已启用' : '已停用');
    }
    var __VLS_47;
    const __VLS_48 = {}.ElTableColumn;
    /** @type {[typeof __VLS_components.ElTableColumn, typeof __VLS_components.elTableColumn, typeof __VLS_components.ElTableColumn, typeof __VLS_components.elTableColumn, ]} */ ;
    // @ts-ignore
    const __VLS_49 = __VLS_asFunctionalComponent(__VLS_48, new __VLS_48({
        label: "操作",
        width: "180",
    }));
    const __VLS_50 = __VLS_49({
        label: "操作",
        width: "180",
    }, ...__VLS_functionalComponentArgsRest(__VLS_49));
    __VLS_51.slots.default;
    {
        const { default: __VLS_thisSlot } = __VLS_51.slots;
        const [{ row }] = __VLS_getSlotParams(__VLS_thisSlot);
        const __VLS_52 = {}.ElButton;
        /** @type {[typeof __VLS_components.ElButton, typeof __VLS_components.elButton, typeof __VLS_components.ElButton, typeof __VLS_components.elButton, ]} */ ;
        // @ts-ignore
        const __VLS_53 = __VLS_asFunctionalComponent(__VLS_52, new __VLS_52({
            ...{ 'onClick': {} },
            text: true,
        }));
        const __VLS_54 = __VLS_53({
            ...{ 'onClick': {} },
            text: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_53));
        let __VLS_56;
        let __VLS_57;
        let __VLS_58;
        const __VLS_59 = {
            onClick: (...[$event]) => {
                if (!!(__VLS_ctx.forbidden))
                    return;
                __VLS_ctx.openEdit(row);
            }
        };
        __VLS_55.slots.default;
        var __VLS_55;
        const __VLS_60 = {}.ElButton;
        /** @type {[typeof __VLS_components.ElButton, typeof __VLS_components.elButton, typeof __VLS_components.ElButton, typeof __VLS_components.elButton, ]} */ ;
        // @ts-ignore
        const __VLS_61 = __VLS_asFunctionalComponent(__VLS_60, new __VLS_60({
            ...{ 'onClick': {} },
            text: true,
            type: "danger",
        }));
        const __VLS_62 = __VLS_61({
            ...{ 'onClick': {} },
            text: true,
            type: "danger",
        }, ...__VLS_functionalComponentArgsRest(__VLS_61));
        let __VLS_64;
        let __VLS_65;
        let __VLS_66;
        const __VLS_67 = {
            onClick: (...[$event]) => {
                if (!!(__VLS_ctx.forbidden))
                    return;
                __VLS_ctx.dropRule(row);
            }
        };
        __VLS_63.slots.default;
        var __VLS_63;
    }
    var __VLS_51;
    var __VLS_23;
    var __VLS_19;
    var __VLS_15;
}
const __VLS_68 = {}.ElDialog;
/** @type {[typeof __VLS_components.ElDialog, typeof __VLS_components.elDialog, typeof __VLS_components.ElDialog, typeof __VLS_components.elDialog, ]} */ ;
// @ts-ignore
const __VLS_69 = __VLS_asFunctionalComponent(__VLS_68, new __VLS_68({
    modelValue: (__VLS_ctx.editorVisible),
    title: (__VLS_ctx.editorMode === 'create' ? '新增规则' : '编辑规则'),
    width: "560px",
}));
const __VLS_70 = __VLS_69({
    modelValue: (__VLS_ctx.editorVisible),
    title: (__VLS_ctx.editorMode === 'create' ? '新增规则' : '编辑规则'),
    width: "560px",
}, ...__VLS_functionalComponentArgsRest(__VLS_69));
__VLS_71.slots.default;
const __VLS_72 = {}.ElForm;
/** @type {[typeof __VLS_components.ElForm, typeof __VLS_components.elForm, typeof __VLS_components.ElForm, typeof __VLS_components.elForm, ]} */ ;
// @ts-ignore
const __VLS_73 = __VLS_asFunctionalComponent(__VLS_72, new __VLS_72({
    labelPosition: "top",
}));
const __VLS_74 = __VLS_73({
    labelPosition: "top",
}, ...__VLS_functionalComponentArgsRest(__VLS_73));
__VLS_75.slots.default;
const __VLS_76 = {}.ElFormItem;
/** @type {[typeof __VLS_components.ElFormItem, typeof __VLS_components.elFormItem, typeof __VLS_components.ElFormItem, typeof __VLS_components.elFormItem, ]} */ ;
// @ts-ignore
const __VLS_77 = __VLS_asFunctionalComponent(__VLS_76, new __VLS_76({
    label: "规则名称",
}));
const __VLS_78 = __VLS_77({
    label: "规则名称",
}, ...__VLS_functionalComponentArgsRest(__VLS_77));
__VLS_79.slots.default;
const __VLS_80 = {}.ElInput;
/** @type {[typeof __VLS_components.ElInput, typeof __VLS_components.elInput, ]} */ ;
// @ts-ignore
const __VLS_81 = __VLS_asFunctionalComponent(__VLS_80, new __VLS_80({
    modelValue: (__VLS_ctx.form.title),
}));
const __VLS_82 = __VLS_81({
    modelValue: (__VLS_ctx.form.title),
}, ...__VLS_functionalComponentArgsRest(__VLS_81));
var __VLS_79;
const __VLS_84 = {}.ElFormItem;
/** @type {[typeof __VLS_components.ElFormItem, typeof __VLS_components.elFormItem, typeof __VLS_components.ElFormItem, typeof __VLS_components.elFormItem, ]} */ ;
// @ts-ignore
const __VLS_85 = __VLS_asFunctionalComponent(__VLS_84, new __VLS_84({
    label: "来源设备",
}));
const __VLS_86 = __VLS_85({
    label: "来源设备",
}, ...__VLS_functionalComponentArgsRest(__VLS_85));
__VLS_87.slots.default;
const __VLS_88 = {}.ElSelect;
/** @type {[typeof __VLS_components.ElSelect, typeof __VLS_components.elSelect, typeof __VLS_components.ElSelect, typeof __VLS_components.elSelect, ]} */ ;
// @ts-ignore
const __VLS_89 = __VLS_asFunctionalComponent(__VLS_88, new __VLS_88({
    modelValue: (__VLS_ctx.form.sourceDeviceId),
    clearable: true,
    placeholder: "可留空",
}));
const __VLS_90 = __VLS_89({
    modelValue: (__VLS_ctx.form.sourceDeviceId),
    clearable: true,
    placeholder: "可留空",
}, ...__VLS_functionalComponentArgsRest(__VLS_89));
__VLS_91.slots.default;
for (const [item] of __VLS_getVForSourceType((__VLS_ctx.devices))) {
    const __VLS_92 = {}.ElOption;
    /** @type {[typeof __VLS_components.ElOption, typeof __VLS_components.elOption, ]} */ ;
    // @ts-ignore
    const __VLS_93 = __VLS_asFunctionalComponent(__VLS_92, new __VLS_92({
        key: (item.id),
        label: (item.title),
        value: (item.id),
    }));
    const __VLS_94 = __VLS_93({
        key: (item.id),
        label: (item.title),
        value: (item.id),
    }, ...__VLS_functionalComponentArgsRest(__VLS_93));
}
var __VLS_91;
var __VLS_87;
const __VLS_96 = {}.ElFormItem;
/** @type {[typeof __VLS_components.ElFormItem, typeof __VLS_components.elFormItem, typeof __VLS_components.ElFormItem, typeof __VLS_components.elFormItem, ]} */ ;
// @ts-ignore
const __VLS_97 = __VLS_asFunctionalComponent(__VLS_96, new __VLS_96({
    label: "触发条件",
}));
const __VLS_98 = __VLS_97({
    label: "触发条件",
}, ...__VLS_functionalComponentArgsRest(__VLS_97));
__VLS_99.slots.default;
const __VLS_100 = {}.ElSelect;
/** @type {[typeof __VLS_components.ElSelect, typeof __VLS_components.elSelect, typeof __VLS_components.ElSelect, typeof __VLS_components.elSelect, ]} */ ;
// @ts-ignore
const __VLS_101 = __VLS_asFunctionalComponent(__VLS_100, new __VLS_100({
    modelValue: (__VLS_ctx.form.triggerType),
}));
const __VLS_102 = __VLS_101({
    modelValue: (__VLS_ctx.form.triggerType),
}, ...__VLS_functionalComponentArgsRest(__VLS_101));
__VLS_103.slots.default;
const __VLS_104 = {}.ElOption;
/** @type {[typeof __VLS_components.ElOption, typeof __VLS_components.elOption, ]} */ ;
// @ts-ignore
const __VLS_105 = __VLS_asFunctionalComponent(__VLS_104, new __VLS_104({
    label: "设备离线",
    value: "DEVICE_OFFLINE",
}));
const __VLS_106 = __VLS_105({
    label: "设备离线",
    value: "DEVICE_OFFLINE",
}, ...__VLS_functionalComponentArgsRest(__VLS_105));
const __VLS_108 = {}.ElOption;
/** @type {[typeof __VLS_components.ElOption, typeof __VLS_components.elOption, ]} */ ;
// @ts-ignore
const __VLS_109 = __VLS_asFunctionalComponent(__VLS_108, new __VLS_108({
    label: "电量偏低",
    value: "LOW_BATTERY",
}));
const __VLS_110 = __VLS_109({
    label: "电量偏低",
    value: "LOW_BATTERY",
}, ...__VLS_functionalComponentArgsRest(__VLS_109));
const __VLS_112 = {}.ElOption;
/** @type {[typeof __VLS_components.ElOption, typeof __VLS_components.elOption, ]} */ ;
// @ts-ignore
const __VLS_113 = __VLS_asFunctionalComponent(__VLS_112, new __VLS_112({
    label: "温度偏高",
    value: "TEMP_HIGH",
}));
const __VLS_114 = __VLS_113({
    label: "温度偏高",
    value: "TEMP_HIGH",
}, ...__VLS_functionalComponentArgsRest(__VLS_113));
const __VLS_116 = {}.ElOption;
/** @type {[typeof __VLS_components.ElOption, typeof __VLS_components.elOption, ]} */ ;
// @ts-ignore
const __VLS_117 = __VLS_asFunctionalComponent(__VLS_116, new __VLS_116({
    label: "湿度偏高",
    value: "HUMIDITY_HIGH",
}));
const __VLS_118 = __VLS_117({
    label: "湿度偏高",
    value: "HUMIDITY_HIGH",
}, ...__VLS_functionalComponentArgsRest(__VLS_117));
var __VLS_103;
var __VLS_99;
if (__VLS_ctx.needThreshold) {
    const __VLS_120 = {}.ElFormItem;
    /** @type {[typeof __VLS_components.ElFormItem, typeof __VLS_components.elFormItem, typeof __VLS_components.ElFormItem, typeof __VLS_components.elFormItem, ]} */ ;
    // @ts-ignore
    const __VLS_121 = __VLS_asFunctionalComponent(__VLS_120, new __VLS_120({
        label: "阈值",
    }));
    const __VLS_122 = __VLS_121({
        label: "阈值",
    }, ...__VLS_functionalComponentArgsRest(__VLS_121));
    __VLS_123.slots.default;
    const __VLS_124 = {}.ElInputNumber;
    /** @type {[typeof __VLS_components.ElInputNumber, typeof __VLS_components.elInputNumber, ]} */ ;
    // @ts-ignore
    const __VLS_125 = __VLS_asFunctionalComponent(__VLS_124, new __VLS_124({
        modelValue: (__VLS_ctx.form.threshold),
        min: (0),
        max: (100),
    }));
    const __VLS_126 = __VLS_125({
        modelValue: (__VLS_ctx.form.threshold),
        min: (0),
        max: (100),
    }, ...__VLS_functionalComponentArgsRest(__VLS_125));
    var __VLS_123;
}
const __VLS_128 = {}.ElFormItem;
/** @type {[typeof __VLS_components.ElFormItem, typeof __VLS_components.elFormItem, typeof __VLS_components.ElFormItem, typeof __VLS_components.elFormItem, ]} */ ;
// @ts-ignore
const __VLS_129 = __VLS_asFunctionalComponent(__VLS_128, new __VLS_128({
    label: "执行设备",
}));
const __VLS_130 = __VLS_129({
    label: "执行设备",
}, ...__VLS_functionalComponentArgsRest(__VLS_129));
__VLS_131.slots.default;
const __VLS_132 = {}.ElSelect;
/** @type {[typeof __VLS_components.ElSelect, typeof __VLS_components.elSelect, typeof __VLS_components.ElSelect, typeof __VLS_components.elSelect, ]} */ ;
// @ts-ignore
const __VLS_133 = __VLS_asFunctionalComponent(__VLS_132, new __VLS_132({
    modelValue: (__VLS_ctx.form.targetDeviceId),
}));
const __VLS_134 = __VLS_133({
    modelValue: (__VLS_ctx.form.targetDeviceId),
}, ...__VLS_functionalComponentArgsRest(__VLS_133));
__VLS_135.slots.default;
for (const [item] of __VLS_getVForSourceType((__VLS_ctx.devices))) {
    const __VLS_136 = {}.ElOption;
    /** @type {[typeof __VLS_components.ElOption, typeof __VLS_components.elOption, ]} */ ;
    // @ts-ignore
    const __VLS_137 = __VLS_asFunctionalComponent(__VLS_136, new __VLS_136({
        key: (item.id),
        label: (item.title),
        value: (item.id),
    }));
    const __VLS_138 = __VLS_137({
        key: (item.id),
        label: (item.title),
        value: (item.id),
    }, ...__VLS_functionalComponentArgsRest(__VLS_137));
}
var __VLS_135;
var __VLS_131;
const __VLS_140 = {}.ElFormItem;
/** @type {[typeof __VLS_components.ElFormItem, typeof __VLS_components.elFormItem, typeof __VLS_components.ElFormItem, typeof __VLS_components.elFormItem, ]} */ ;
// @ts-ignore
const __VLS_141 = __VLS_asFunctionalComponent(__VLS_140, new __VLS_140({
    label: "执行动作",
}));
const __VLS_142 = __VLS_141({
    label: "执行动作",
}, ...__VLS_functionalComponentArgsRest(__VLS_141));
__VLS_143.slots.default;
const __VLS_144 = {}.ElSelect;
/** @type {[typeof __VLS_components.ElSelect, typeof __VLS_components.elSelect, typeof __VLS_components.ElSelect, typeof __VLS_components.elSelect, ]} */ ;
// @ts-ignore
const __VLS_145 = __VLS_asFunctionalComponent(__VLS_144, new __VLS_144({
    modelValue: (__VLS_ctx.form.actionType),
}));
const __VLS_146 = __VLS_145({
    modelValue: (__VLS_ctx.form.actionType),
}, ...__VLS_functionalComponentArgsRest(__VLS_145));
__VLS_147.slots.default;
const __VLS_148 = {}.ElOption;
/** @type {[typeof __VLS_components.ElOption, typeof __VLS_components.elOption, ]} */ ;
// @ts-ignore
const __VLS_149 = __VLS_asFunctionalComponent(__VLS_148, new __VLS_148({
    label: "开启设备",
    value: "TURN_ON",
}));
const __VLS_150 = __VLS_149({
    label: "开启设备",
    value: "TURN_ON",
}, ...__VLS_functionalComponentArgsRest(__VLS_149));
const __VLS_152 = {}.ElOption;
/** @type {[typeof __VLS_components.ElOption, typeof __VLS_components.elOption, ]} */ ;
// @ts-ignore
const __VLS_153 = __VLS_asFunctionalComponent(__VLS_152, new __VLS_152({
    label: "关闭设备",
    value: "TURN_OFF",
}));
const __VLS_154 = __VLS_153({
    label: "关闭设备",
    value: "TURN_OFF",
}, ...__VLS_functionalComponentArgsRest(__VLS_153));
const __VLS_156 = {}.ElOption;
/** @type {[typeof __VLS_components.ElOption, typeof __VLS_components.elOption, ]} */ ;
// @ts-ignore
const __VLS_157 = __VLS_asFunctionalComponent(__VLS_156, new __VLS_156({
    label: "门锁上锁",
    value: "LOCK",
}));
const __VLS_158 = __VLS_157({
    label: "门锁上锁",
    value: "LOCK",
}, ...__VLS_functionalComponentArgsRest(__VLS_157));
const __VLS_160 = {}.ElOption;
/** @type {[typeof __VLS_components.ElOption, typeof __VLS_components.elOption, ]} */ ;
// @ts-ignore
const __VLS_161 = __VLS_asFunctionalComponent(__VLS_160, new __VLS_160({
    label: "门锁解锁",
    value: "UNLOCK",
}));
const __VLS_162 = __VLS_161({
    label: "门锁解锁",
    value: "UNLOCK",
}, ...__VLS_functionalComponentArgsRest(__VLS_161));
const __VLS_164 = {}.ElOption;
/** @type {[typeof __VLS_components.ElOption, typeof __VLS_components.elOption, ]} */ ;
// @ts-ignore
const __VLS_165 = __VLS_asFunctionalComponent(__VLS_164, new __VLS_164({
    label: "设置温度",
    value: "SET_TEMPERATURE",
}));
const __VLS_166 = __VLS_165({
    label: "设置温度",
    value: "SET_TEMPERATURE",
}, ...__VLS_functionalComponentArgsRest(__VLS_165));
var __VLS_147;
var __VLS_143;
if (__VLS_ctx.form.actionType === 'SET_TEMPERATURE') {
    const __VLS_168 = {}.ElFormItem;
    /** @type {[typeof __VLS_components.ElFormItem, typeof __VLS_components.elFormItem, typeof __VLS_components.ElFormItem, typeof __VLS_components.elFormItem, ]} */ ;
    // @ts-ignore
    const __VLS_169 = __VLS_asFunctionalComponent(__VLS_168, new __VLS_168({
        label: "动作值",
    }));
    const __VLS_170 = __VLS_169({
        label: "动作值",
    }, ...__VLS_functionalComponentArgsRest(__VLS_169));
    __VLS_171.slots.default;
    const __VLS_172 = {}.ElInputNumber;
    /** @type {[typeof __VLS_components.ElInputNumber, typeof __VLS_components.elInputNumber, ]} */ ;
    // @ts-ignore
    const __VLS_173 = __VLS_asFunctionalComponent(__VLS_172, new __VLS_172({
        modelValue: (__VLS_ctx.form.actionValue),
        min: (16),
        max: (32),
    }));
    const __VLS_174 = __VLS_173({
        modelValue: (__VLS_ctx.form.actionValue),
        min: (16),
        max: (32),
    }, ...__VLS_functionalComponentArgsRest(__VLS_173));
    var __VLS_171;
}
const __VLS_176 = {}.ElFormItem;
/** @type {[typeof __VLS_components.ElFormItem, typeof __VLS_components.elFormItem, typeof __VLS_components.ElFormItem, typeof __VLS_components.elFormItem, ]} */ ;
// @ts-ignore
const __VLS_177 = __VLS_asFunctionalComponent(__VLS_176, new __VLS_176({
    label: "规则状态",
}));
const __VLS_178 = __VLS_177({
    label: "规则状态",
}, ...__VLS_functionalComponentArgsRest(__VLS_177));
__VLS_179.slots.default;
const __VLS_180 = {}.ElSwitch;
/** @type {[typeof __VLS_components.ElSwitch, typeof __VLS_components.elSwitch, ]} */ ;
// @ts-ignore
const __VLS_181 = __VLS_asFunctionalComponent(__VLS_180, new __VLS_180({
    modelValue: (__VLS_ctx.form.enabled),
    activeText: "启用",
    inactiveText: "停用",
}));
const __VLS_182 = __VLS_181({
    modelValue: (__VLS_ctx.form.enabled),
    activeText: "启用",
    inactiveText: "停用",
}, ...__VLS_functionalComponentArgsRest(__VLS_181));
var __VLS_179;
var __VLS_75;
{
    const { footer: __VLS_thisSlot } = __VLS_71.slots;
    const __VLS_184 = {}.ElButton;
    /** @type {[typeof __VLS_components.ElButton, typeof __VLS_components.elButton, typeof __VLS_components.ElButton, typeof __VLS_components.elButton, ]} */ ;
    // @ts-ignore
    const __VLS_185 = __VLS_asFunctionalComponent(__VLS_184, new __VLS_184({
        ...{ 'onClick': {} },
    }));
    const __VLS_186 = __VLS_185({
        ...{ 'onClick': {} },
    }, ...__VLS_functionalComponentArgsRest(__VLS_185));
    let __VLS_188;
    let __VLS_189;
    let __VLS_190;
    const __VLS_191 = {
        onClick: (...[$event]) => {
            __VLS_ctx.editorVisible = false;
        }
    };
    __VLS_187.slots.default;
    var __VLS_187;
    const __VLS_192 = {}.ElButton;
    /** @type {[typeof __VLS_components.ElButton, typeof __VLS_components.elButton, typeof __VLS_components.ElButton, typeof __VLS_components.elButton, ]} */ ;
    // @ts-ignore
    const __VLS_193 = __VLS_asFunctionalComponent(__VLS_192, new __VLS_192({
        ...{ 'onClick': {} },
        type: "primary",
    }));
    const __VLS_194 = __VLS_193({
        ...{ 'onClick': {} },
        type: "primary",
    }, ...__VLS_functionalComponentArgsRest(__VLS_193));
    let __VLS_196;
    let __VLS_197;
    let __VLS_198;
    const __VLS_199 = {
        onClick: (__VLS_ctx.submitEditor)
    };
    __VLS_195.slots.default;
    var __VLS_195;
}
var __VLS_71;
/** @type {__VLS_StyleScopedClasses['page-grid']} */ ;
/** @type {__VLS_StyleScopedClasses['head-row']} */ ;
/** @type {__VLS_StyleScopedClasses['panel-kicker']} */ ;
/** @type {__VLS_StyleScopedClasses['panel-card']} */ ;
var __VLS_dollars;
const __VLS_self = (await import('vue')).defineComponent({
    setup() {
        return {
            rows: rows,
            devices: devices,
            loading: loading,
            forbidden: forbidden,
            editorVisible: editorVisible,
            editorMode: editorMode,
            form: form,
            needThreshold: needThreshold,
            triggerLabel: triggerLabel,
            actionLabel: actionLabel,
            openCreate: openCreate,
            openEdit: openEdit,
            submitEditor: submitEditor,
            dropRule: dropRule,
        };
    },
});
export default (await import('vue')).defineComponent({
    setup() {
        return {};
    },
});
; /* PartiallyEnd: #4569/main.vue */
