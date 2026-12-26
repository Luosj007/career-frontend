import request from './request'
import type {
  AdminOccupationQuery,
  AdminOccupationRow,
  AdminSkillQuery,
  ApproveResult,
  AuditLogQuery,
  AuditLogRow,
  CategoryCount,
  LinkOptions,
  LinkStats,
  MajorCategory,
  MajorFormBody,
  MajorOccupationFormBody,
  MajorOccupationQuery,
  MajorOccupationRow,
  MajorQuery,
  MajorRow,
  OccupationFormBody,
  OccupationSkillFormBody,
  OccupationSkillQuery,
  OccupationSkillRow,
  PageResult,
  SkillFormBody,
  SkillRow,
  SubmissionQuery,
  SubmissionRow
} from './types'

/**
 * 管理端审核接口。
 *
 * 路径以 /api/admin 开头，后端拦截器按前缀要求 ADMIN 角色，
 * 学生 token 访问会直接 403，前端不用自己判角色。
 */

/** 提交单列表，可按状态筛选；不传 status 查全部 */
export function getAdminSubmissions(query: SubmissionQuery) {
  return request.get<PageResult<SubmissionRow>>('/admin/submissions', { params: query })
}

/** 单条详情：管理员能看任何人的提交 */
export function getAdminSubmission(id: number) {
  return request.get<SubmissionRow>(`/admin/submissions/${id}`)
}

/** 通过：写入正式表。备注可选 */
export function approveSubmission(id: number, reviewComment?: string) {
  return request.post<ApproveResult>(`/admin/submissions/${id}/approve`, { reviewComment })
}

/** 驳回：理由必填，会推送给提交人 */
export function rejectSubmission(id: number, reviewComment: string) {
  return request.post<SubmissionRow>(`/admin/submissions/${id}/reject`, { reviewComment })
}

/** 审核日志列表（只读），按关键字 / 动作 / 最近天数筛选 */
export function getAuditLogs(query: AuditLogQuery) {
  return request.get<PageResult<AuditLogRow>>('/admin/logs', { params: query })
}

// ---------- 专业管理 ----------

/** 专业列表：带对口职业数 */
export function getAdminMajors(query: MajorQuery) {
  return request.get<PageResult<MajorRow>>('/admin/majors', { params: query })
}

/** 门类与下属专业类，用于筛选下拉联动 */
export function getMajorCategories() {
  return request.get<MajorCategory[]>('/admin/majors/categories')
}

export function createMajor(body: MajorFormBody) {
  return request.post<MajorRow>('/admin/majors', body)
}

export function updateMajor(id: number, body: MajorFormBody) {
  return request.put<MajorRow>(`/admin/majors/${id}`, body)
}

/** 删除：后端会校验关联职业，有对口职业时返回 409 */
export function deleteMajor(id: number) {
  return request.delete<void>(`/admin/majors/${id}`)
}

// ---------- 职业管理 ----------

/** 职业列表：带技能数、关联专业数，可按是否已关联专业筛选 */
export function getAdminOccupations(query: AdminOccupationQuery) {
  return request.get<PageResult<AdminOccupationRow>>('/admin/occupations', { params: query })
}

export function getAdminOccupationCategories() {
  return request.get<CategoryCount[]>('/admin/occupations/categories')
}

export function createOccupation(body: OccupationFormBody) {
  return request.post<AdminOccupationRow>('/admin/occupations', body)
}

export function updateOccupation(id: number, body: OccupationFormBody) {
  return request.put<AdminOccupationRow>(`/admin/occupations/${id}`, body)
}

/** 删除：被专业关联或被技能关联时后端返回 409 */
export function deleteOccupation(id: number) {
  return request.delete<void>(`/admin/occupations/${id}`)
}

// ---------- 技能管理 ----------

/** 技能列表：keyword 同时匹配技能名与别名 */
export function getAdminSkills(query: AdminSkillQuery) {
  return request.get<PageResult<SkillRow>>('/admin/skills', { params: query })
}

export function getAdminSkillCategories() {
  return request.get<CategoryCount[]>('/admin/skills/categories')
}

export function createSkill(body: SkillFormBody) {
  return request.post<SkillRow>('/admin/skills', body)
}

/** 编辑：aliases 全量替换，不传等于清空 */
export function updateSkill(id: number, body: SkillFormBody) {
  return request.put<SkillRow>(`/admin/skills/${id}`, body)
}

/** 删除：被职业要求时后端返回 409 */
export function deleteSkill(id: number) {
  return request.delete<void>(`/admin/skills/${id}`)
}

// ---------- 关联管理 ----------

/** 两个 Tab 的条数 */
export function getLinkStats() {
  return request.get<LinkStats>('/admin/links/stats')
}

/** 专业 / 职业 / 技能候选项，筛选与弹窗共用 */
export function getLinkOptions() {
  return request.get<LinkOptions>('/admin/links/options')
}

/** 专业—职业关联列表：按专业 / 职业 / 来源筛选 */
export function getMajorOccupationLinks(query: MajorOccupationQuery) {
  return request.get<PageResult<MajorOccupationRow>>('/admin/links/major-occupation', { params: query })
}

export function createMajorOccupationLink(body: MajorOccupationFormBody) {
  return request.post<MajorOccupationRow>('/admin/links/major-occupation', body)
}

/** 编辑：只改相关度 / 备注 / 来源，关联双方不可改 */
export function updateMajorOccupationLink(id: number, body: MajorOccupationFormBody) {
  return request.put<MajorOccupationRow>(`/admin/links/major-occupation/${id}`, body)
}

export function deleteMajorOccupationLink(id: number) {
  return request.delete<void>(`/admin/links/major-occupation/${id}`)
}

/** 职业—技能关联列表：按职业 / 技能 / 来源筛选 */
export function getOccupationSkillLinks(query: OccupationSkillQuery) {
  return request.get<PageResult<OccupationSkillRow>>('/admin/links/occupation-skill', { params: query })
}

export function createOccupationSkillLink(body: OccupationSkillFormBody) {
  return request.post<OccupationSkillRow>('/admin/links/occupation-skill', body)
}

/** 编辑：只改要求等级 / 权重 / 备注 / 来源，关联双方不可改 */
export function updateOccupationSkillLink(id: number, body: OccupationSkillFormBody) {
  return request.put<OccupationSkillRow>(`/admin/links/occupation-skill/${id}`, body)
}

export function deleteOccupationSkillLink(id: number) {
  return request.delete<void>(`/admin/links/occupation-skill/${id}`)
}
