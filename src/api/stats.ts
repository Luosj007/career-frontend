import request from './request'
import type { AdminStats } from './types'

/** 管理端数据总览：一次拿到规模、待办、7 日趋势和最近提交 */
export function getAdminStats() {
  return request.get<AdminStats>('/admin/stats')
}

/** 未关联职业数等统计发生变化时广播，侧栏角标据此刷新 */
export const ADMIN_STATS_CHANGED_EVENT = 'careerguide:admin-stats-changed'

export function emitAdminStatsChanged() {
  window.dispatchEvent(new Event(ADMIN_STATS_CHANGED_EVENT))
}
