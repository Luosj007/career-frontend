import request from './request'
import type {
  PageResult,
  SubmissionPayload,
  SubmissionQuery,
  SubmissionRow,
  SubmitBody,
  SubmitResponse,
  SubmitType
} from './types'

/** 我的提交列表：分页 + 状态筛选，按提交时间倒序 */
export function getMySubmissions(query: SubmissionQuery) {
  return request.get<PageResult<SubmissionRow>>('/submissions/mine', { params: query })
}

/** 提交补充数据，成功后状态一定是 PENDING */
export function createSubmission(body: SubmitBody) {
  return request.post<SubmitResponse>('/submissions', body)
}

// ============================================================
// 弹窗的跨组件控制
// ============================================================

/**
 * 打开「提交补充」弹窗。
 *
 * 弹窗挂在 AppLayout 上（顶栏和侧栏都要能唤起），页面里的「重新提交」
 * 又需要带着被驳回的内容打开它。用一条自定义事件把两者解耦：
 * 谁都能唤起，但弹窗只有一个实例，不会出现两份表单状态。
 */
export const SUBMIT_OPEN_EVENT = 'careerguide:submit-open'

export interface SubmitOpenDetail {
  submitType?: SubmitType
  payload?: SubmissionPayload
  reason?: string
}

export function openSubmit(detail?: SubmitOpenDetail) {
  window.dispatchEvent(new CustomEvent<SubmitOpenDetail>(SUBMIT_OPEN_EVENT, { detail }))
}

/** 新提交成功后的广播，列表页据此刷新（弹窗在布局层，拿不到页面的刷新函数） */
export const SUBMISSION_CREATED_EVENT = 'careerguide:submission-created'

export function emitSubmissionCreated() {
  window.dispatchEvent(new Event(SUBMISSION_CREATED_EVENT))
}
