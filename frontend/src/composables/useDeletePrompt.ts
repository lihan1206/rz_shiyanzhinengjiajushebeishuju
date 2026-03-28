import { ElMessageBox } from 'element-plus';

export function useDeletePrompt() {
  return async (name: string) => {
    await ElMessageBox.confirm(
      `删除后将同时移除“${name}”的历史状态与控制记录，操作后不可恢复。`,
      '确认删除设备',
      {
        confirmButtonText: '确认删除',
        cancelButtonText: '再想想',
        confirmButtonClass: 'danger-confirm-btn',
        type: 'warning',
        customClass: 'danger-box',
      },
    );
  };
}
