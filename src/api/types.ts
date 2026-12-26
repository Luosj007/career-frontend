/**
 * 后端接口的数据结构定义。
 *
 * 与后端 dto 一一对应：后端字段名用什么，这里就写什么（小驼峰）。
 * 接口新增字段时，在这里补一行，页面里就能得到类型提示。
 */

/** 统一响应体：所有接口都是这个外壳 */
export interface ApiResult<T> {
  code: number
  message: string
  data: T
}

/** 统一分页结构 */
export interface PageResult<T> {
  list: T[]
  total: number
  page: number
  size: number
}

/** 登录入参 */
export interface LoginParams {
  username: string
  password: string
}

/** 登录返回 */
export interface LoginResult {
  token: string
  id: number
  username: string
  role: 'STUDENT' | 'ADMIN'
}

/** 当前登录人资料 */
export interface UserProfile {
  id: number
  username: string
  role: 'STUDENT' | 'ADMIN'
  majorId: number | null
  majorName: string | null
}

// ============================================================
// 专业与职业
// ============================================================

/** 专业详情 */
export interface MajorDetail {
  id: number
  code: string | null
  name: string
  category: string
  subCategory: string | null
  degree: string | null
  description: string | null
}

/** 专业库卡片：详情字段 + 对口职业数 */
export interface MajorCard extends MajorDetail {
  occupationCount: number
}

/** 四档匹配等级，顺序即展示顺序 */
export type MatchLevel = '高匹配' | '中匹配' | '低匹配' | '关联度低'

/** 职业进入门槛 */
export type Barrier = 'LOW' | 'MEDIUM' | 'HIGH'

/** 数据来源：官方目录 / 公开报告 / 用户贡献 */
export type SourceType = 'OFFICIAL' | 'REPORT' | 'USER'

/** 职业列表的一行：比实体多了技能数、关联专业数两个统计值 */
export interface OccupationRow {
  id: number
  code: string | null
  name: string
  category: string
  barrier: Barrier
  sourceType: SourceType
  skillCount: number
  majorCount: number
}

/** 职业列表的查询条件 */
export interface OccupationQuery {
  page?: number
  size?: number
  /** 按职业名称模糊搜索 */
  keyword?: string
  /** 职业大类精确匹配 */
  category?: string
  /** 门槛筛选 */
  barrier?: Barrier
  /** 排序：majors 表示按关联专业数降序，不传按 id 升序 */
  sort?: 'majors'
}

/** 职业大类及其职业数 */
export interface CategoryCount {
  name: string
  count: number
}

// ============================================================
// 技能
// ============================================================

/** 技能库的一张卡片 */
export interface SkillRow {
  id: number
  name: string
  category: string
  description: string | null
  sourceType: SourceType
  /** 有多少个职业要求这项技能 */
  occupationCount: number
  /** 别名，可能为空数组 */
  aliases: string[]
}

/** 技能列表的查询条件 */
export interface SkillQuery {
  page?: number
  size?: number
  /** 同时匹配技能名和别名 */
  keyword?: string
  category?: string
}

/** 专业推荐里的单个职业 */
export interface OccupationItem {
  occupationId: number
  name: string
  category: string
  barrier: Barrier
  relevance: number
  remark: string | null
  skillCount: number
}

/** 一档匹配结果 */
export interface MatchGroup {
  matchLevel: MatchLevel
  occupations: OccupationItem[]
}

/** 按专业推荐职业的返回 */
export interface MajorRecommend {
  majorId: number
  majorName: string
  /** 对口职业覆盖的去重技能数（多门职业都要 Java 只算一次） */
  skillCount: number
  groups: MatchGroup[]
}

/** 职业详情里的一项技能 */
export interface DetailSkill {
  skillId: number
  name: string
  category: string
  requirement: SkillRequirement
  /** 重要性权重 1-5，详情页画成星级 */
  weight: number
  remark: string | null
}

/** 职业详情里的一个关联专业 */
export interface RelatedMajor {
  majorId: number
  name: string
  relevance: number
  matchLevel: MatchLevel
}

/** 职业详情：基本信息 + 技能清单 + 关联专业，一个接口返回 */
export interface OccupationDetail {
  id: number
  code: string | null
  name: string
  category: string
  definition: string | null
  duties: string | null
  barrier: Barrier
  sourceType: SourceType
  skills: DetailSkill[]
  relatedMajors: RelatedMajor[]
}

// ============================================================
// 提交补充
// ============================================================

/** 提交类型：新增专业 / 职业 / 技能，或两类关联 */
export type SubmitType =
  | 'MAJOR'
  | 'OCCUPATION'
  | 'SKILL'
  | 'MAJOR_OCCUPATION'
  | 'OCCUPATION_SKILL'

/** 审核状态 */
export type SubmissionStatus = 'PENDING' | 'APPROVED' | 'REJECTED'

/** 关联类提交里的技能要求等级 */
export type Requirement = 'REQUIRED' | 'BONUS'

/**
 * 提交内容。
 *
 * 五类提交共用一个结构：后端 payload 本来就是自由 JSON，
 * 这里把所有可能出现的键都列出来，按 submitType 取用对应的那几个。
 */
export interface SubmissionPayload {
  // 新增专业 / 职业 / 技能
  name?: string
  category?: string
  description?: string
  // 专业
  code?: string
  subCategory?: string
  degree?: string
  // 职业
  definition?: string
  duties?: string
  barrier?: Barrier
  // 技能
  aliases?: string[]
  // 专业-职业关联
  majorId?: number
  occupationId?: number
  relevance?: number
  // 职业-技能关联
  skillId?: number
  requirement?: Requirement
  weight?: number
  // 两类关联共用
  remark?: string
}

/** 一条提交记录 */
export interface SubmissionRow {
  id: number
  submitType: SubmitType
  targetKey: string | null
  payload: SubmissionPayload
  reason: string
  status: SubmissionStatus
  submitterId: number
  /** 学生看自己的列表时为 null */
  submitterName: string | null
  reviewerId: number | null
  /** 驳回理由，已驳回时一定有值 */
  reviewComment: string | null
  createdAt: string
  reviewedAt: string | null
}

/** 我的提交列表的查询条件 */
export interface SubmissionQuery {
  page?: number
  size?: number
  status?: SubmissionStatus
}

/** 提交补充数据的入参 */
export interface SubmitBody {
  submitType: SubmitType
  payload: SubmissionPayload
  reason: string
}

/** 提交成功的返回 */
export interface SubmitResponse {
  id: number
  submitType: SubmitType
  status: SubmissionStatus
  targetKey: string | null
  createdAt: string
}

/** 审核通过的返回 */
export interface ApproveResult {
  submissionId: number
  status: SubmissionStatus
  /** 写进正式表后的新记录 id */
  createdEntityId: number | null
  /** 这次通过做了什么，如「已写入职业表」 */
  message: string
}

// ============================================================
// 管理端 · 数据总览
// ============================================================

/** 近 7 日趋势的一天，day 是 MM-dd */
export interface DailyPoint {
  day: string
  total: number
}

/** 数据总览的全部指标，一次请求拿全 */
export interface AdminStats {
  majorCount: number
  majorCategoryCount: number
  occupationCount: number
  occupationCategoryCount: number
  skillCount: number
  skillCategoryCount: number
  pendingCount: number
  pendingOver24h: number
  orphanOccupationCount: number
  noSkillOccupationCount: number
  weeklyTotal: number
  /** 近 7 日已审核单的通过率 0-100，没有已审核记录时为 null */
  weeklyApprovalRate: number | null
  weeklyTrend: DailyPoint[]
  recent: SubmissionRow[]
}

// ============================================================
// 管理端 · 审核日志
// ============================================================

/** 审核动作：通过 / 驳回 / 重提（重提目前后端不写入，先留好映射） */
export type AuditAction = 'APPROVE' | 'REJECT'

/** 审核日志的一行 */
export interface AuditLogRow {
  id: number
  /** 关联的提交单 id，列表里显示成 #id */
  submissionId: number
  action: AuditAction
  operatorId: number
  /** 操作人用户名，用户被删时为 null */
  operatorName: string | null
  /** 审核备注 / 驳回理由，通过时可能没填 */
  comment: string | null
  createdAt: string
}

/** 审核日志的查询条件 */
export interface AuditLogQuery {
  page?: number
  size?: number
  /** 提交单号（可带 #）/ 操作人 / 理由 */
  keyword?: string
  action?: AuditAction
  /** 最近多少天，不传为全部 */
  days?: number
}

// ============================================================
// 管理端 · 专业管理
// ============================================================

/** 管理端专业列表的一行 */
export interface MajorRow {
  id: number
  code: string | null
  name: string
  category: string
  subCategory: string | null
  degree: string | null
  /** 培养方向简介，编辑弹窗回填用 */
  description: string | null
  /** 对口职业数，删除前用来判断能不能删 */
  occupationCount: number
}

/** 新增 / 编辑专业的入参 */
export interface MajorFormBody {
  code?: string
  name: string
  category: string
  subCategory?: string
  degree?: string
  description?: string
}

/** 门类及其下属专业类，给两个联动下拉用 */
export interface MajorCategory {
  category: string
  subCategories: string[]
}

/** 管理端专业列表的查询条件 */
export interface MajorQuery {
  page?: number
  size?: number
  /** 专业名称或代码 */
  keyword?: string
  category?: string
  subCategory?: string
}

// ============================================================
// 管理端 · 职业 / 技能管理
// ============================================================

/** 管理端职业列表的一行（比学生端多 definition / duties，编辑回填用） */
export interface AdminOccupationRow {
  id: number
  code: string | null
  name: string
  category: string
  barrier: Barrier
  definition: string | null
  duties: string | null
  sourceType: SourceType
  skillCount: number
  /** 有多少个专业关联到它；为 0 就是「未关联」 */
  majorCount: number
  /** 入库时间，未关联职业页显示成「N 天前」 */
  createdAt: string | null
}

/** 新增 / 编辑职业的入参 */
export interface OccupationFormBody {
  code?: string
  name: string
  category: string
  barrier?: Barrier
  definition?: string
  duties?: string
}

/** 管理端职业列表的查询条件 */
export interface AdminOccupationQuery {
  page?: number
  size?: number
  keyword?: string
  category?: string
  /** yes=已关联专业，no=未关联任何专业 */
  linked?: 'yes' | 'no'
}

/** 新增 / 编辑技能的入参，aliases 是全量替换（不传等于清空） */
export interface SkillFormBody {
  name: string
  category: string
  description?: string
  aliases?: string[]
}

/** 管理端技能列表的查询条件 */
export interface AdminSkillQuery {
  page?: number
  size?: number
  /** 同时匹配技能名与别名 */
  keyword?: string
  category?: string
}

// ============================================================
// 管理端 · 关联管理
// ============================================================

/** 关联弹窗 / 筛选下拉里的一个候选，extra 是分类（门类、大类、技能分类） */
export interface LinkOption {
  id: number
  name: string
  extra: string | null
}

/** 专业、职业、技能三个候选集合，一次拉全 */
export interface LinkOptions {
  majors: LinkOption[]
  occupations: LinkOption[]
  skills: LinkOption[]
}

/** 两个 Tab 的条数，进页面时一次拿到 */
export interface LinkStats {
  majorOccupation: number
  occupationSkill: number
}

/** 专业—职业关联的一行 */
export interface MajorOccupationRow {
  id: number
  majorId: number
  majorName: string
  majorCategory: string | null
  occupationId: number
  occupationName: string
  occupationBarrier: Barrier | null
  /** 0-100，与职业门槛共同决定匹配等级 */
  relevance: number
  remark: string | null
  sourceType: SourceType
}

/** 新增 / 编辑专业—职业关联的入参；编辑时两端 id 会被后端忽略 */
export interface MajorOccupationFormBody {
  majorId?: number
  occupationId?: number
  relevance: number
  remark?: string
  sourceType?: SourceType
}

export interface MajorOccupationQuery {
  page?: number
  size?: number
  majorId?: number
  occupationId?: number
  sourceType?: SourceType
}

/** 技能要求等级：必备 / 加分 */
export type SkillRequirement = 'REQUIRED' | 'BONUS'

/** 职业—技能关联的一行 */
export interface OccupationSkillRow {
  id: number
  occupationId: number
  occupationName: string
  skillId: number
  skillName: string
  skillCategory: string | null
  requirement: SkillRequirement
  /** 重要性权重 1-5 */
  weight: number
  remark: string | null
  sourceType: SourceType
}

/** 新增 / 编辑职业—技能关联的入参；编辑时两端 id 会被后端忽略 */
export interface OccupationSkillFormBody {
  occupationId?: number
  skillId?: number
  requirement: SkillRequirement
  weight: number
  remark?: string
  sourceType?: SourceType
}

export interface OccupationSkillQuery {
  page?: number
  size?: number
  occupationId?: number
  skillId?: number
  sourceType?: SourceType
}
