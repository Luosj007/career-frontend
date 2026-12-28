import type { ComponentType } from 'react'
import {
  ApartmentOutlined,
  AuditOutlined,
  DashboardOutlined,
  DisconnectOutlined,
  FileTextOutlined,
  HistoryOutlined,
  HomeOutlined,
  IdcardOutlined,
  ReadOutlined,
  SettingOutlined,
  ThunderboltOutlined
} from '@ant-design/icons'
import type {
  AuditAction,
  Barrier,
  MatchLevel,
  SkillRequirement,
  SourceType,
  SubmissionStatus,
  SubmitType
} from '../api/types'
import type { SelectOption } from '../components/Select'

/**
 * 全站常量：颜色、默认值、业务枚举文案、筛选项、菜单。
 *
 * 页面与组件里不再自己定义这些值，统一从这里 import。
 *
 * 关于颜色：Less 文件没法 import TS，所以 `assets/css/variables.less`
 * 仍然是 Less 侧的唯一来源；这里只放 JS/TS 里真正要用的镜像值
 * （目前是 antd 主题 token）。改色时两处一起改。
 */

// ============================================================
// 一、颜色（与 variables.less 同值，仅供 TS 使用）
// ============================================================
export const COLOR = {
  primary: '#3d7a8c',
  primaryHover: '#336b7c',
  primaryActive: '#2c5d6d',
  primarySoft: '#e7f0f1',
  primaryInk: '#2b5d6d',
  ink: '#233136',
  ink2: '#5c686b',
  bg: '#f2efe8',
  paperSurface: '#fcfbf7',
  danger: '#9b3b3b',
  success: '#2f6e52',
  warning: '#8a5a16'
}

// ============================================================
// 二、默认值
// ============================================================
/** 普通表格每页 10 行 */
export const TABLE_PAGE_SIZE = 10

/** 紧凑列表每页 8 行：管理端四个维护页 + 学生端职业库，避免暖纸布局下主区出现滚动条 */
export const COMPACT_PAGE_SIZE = 8

/** 卡片网格每页 9 张（3×3，1440×780 视口下一屏放得下） */
export const CARD_PAGE_SIZE = 9

/** 搜索输入防抖：停手多久后才发请求（毫秒） */
export const DEBOUNCE_MS = 300

/** 导出上限：日志再多也不该在前端拼一个几十 MB 的 CSV */
export const EXPORT_SIZE = 1000

/**
 * 接口缓存有效期（毫秒）。
 * 只给「读多写少」的接口用；提交、审核、数据总览永远直连。
 */
export const CACHE_TTL = {
  /** 专业详情、分类清单：几乎不变，只在管理端维护 */
  STATIC: 5 * 60_000,
  /** 列表与推荐：审核通过会新增条目，2 分钟足够新鲜 */
  LIST: 2 * 60_000,
  /** 当前登录人：改专业会主动 clear，这里只是兜底 */
  PROFILE: 30_000
}

/** 「记住用户名」的 localStorage 键 */
export const REMEMBER_KEY = 'rememberedUsername'

// ============================================================
// 三、四档匹配等级
// ============================================================
/** 展示顺序：高 → 中 → 低 → 关联度低 */
export const LEVEL_ORDER: MatchLevel[] = ['高匹配', '中匹配', '低匹配', '关联度低']

/** 纯文字标签用的 tag 类名（职业卡有自带的圆点/进度条配色） */
export const MATCH_LEVEL_CLS: Record<MatchLevel, string> = {
  高匹配: 'ok',
  中匹配: 'info',
  低匹配: 'warn',
  关联度低: ''
}

/** 首页相关度筛选下拉，空串表示不筛 */
export const LEVEL_OPTIONS: SelectOption<MatchLevel | ''>[] = [
  { value: '', label: '全部' },
  ...LEVEL_ORDER.map((level) => ({ value: level, label: level }))
]

// ============================================================
// 四、职业进入门槛
// ============================================================
/** 三档短文案，拼成「门槛 高」时用 */
export const BARRIER_TEXT: Record<Barrier, string> = { LOW: '低', MEDIUM: '中', HIGH: '高' }

/**
 * 三档展示：学生端设计稿写「高门槛」，管理端写「门槛 高」，
 * 所以两种文案都留一份，页面各取所需。
 */
export const BARRIER_META: Record<Barrier, { text: string; adminText: string; cls: string }> = {
  HIGH: { text: '高门槛', adminText: '门槛 高', cls: 'danger' },
  MEDIUM: { text: '中门槛', adminText: '门槛 中', cls: 'warn' },
  LOW: { text: '低门槛', adminText: '门槛 低', cls: 'ok' }
}

/** 学生端筛选：多一项「全部门槛」，空串表示不限 */
export const BARRIER_FILTER_OPTIONS: SelectOption[] = [
  { value: '', label: '全部门槛' },
  { value: 'LOW', label: '低门槛' },
  { value: 'MEDIUM', label: '中门槛' },
  { value: 'HIGH', label: '高门槛' }
]

/** 管理端表单：只要三档，没有「全部」 */
export const BARRIER_OPTIONS: SelectOption[] = (
  ['LOW', 'MEDIUM', 'HIGH'] as Barrier[]
).map((key) => ({ value: key, label: BARRIER_META[key].text }))

// ============================================================
// 五、提交与审核
// ============================================================
/** 五类提交的中文名 */
export const SUBMIT_TYPE_TEXT: Record<SubmitType, string> = {
  MAJOR: '新增专业',
  OCCUPATION: '新增职业',
  SKILL: '新增技能',
  MAJOR_OCCUPATION: '专业—职业',
  OCCUPATION_SKILL: '职业—技能'
}

/** 提交弹窗顶部的类型切换，顺序与 SUBMIT_TYPE_TEXT 一致 */
export const SUBMIT_TYPE_OPTIONS: { key: SubmitType; label: string }[] = (
  Object.keys(SUBMIT_TYPE_TEXT) as SubmitType[]
).map((key) => ({ key, label: SUBMIT_TYPE_TEXT[key] }))

/** 三种审核状态：文案 + 全局 tag 的配色类名 */
export const SUBMISSION_STATUS_META: Record<SubmissionStatus, { text: string; cls: string }> = {
  PENDING: { text: '待审核', cls: 'warn' },
  APPROVED: { text: '已通过', cls: 'ok' },
  REJECTED: { text: '已驳回', cls: 'danger' }
}

/** 三档计数的固定顺序（不含「全部」） */
export const COUNT_STATUS: SubmissionStatus[] = ['PENDING', 'APPROVED', 'REJECTED']

/** 学生端「我的提交」：默认看全部，所以「全部」在最前 */
export const MY_SUBMISSION_TABS: { key: SubmissionStatus | 'ALL'; label: string }[] = [
  { key: 'ALL', label: '全部' },
  ...COUNT_STATUS.map((s) => ({ key: s, label: SUBMISSION_STATUS_META[s].text }))
]

/** 管理端「审核队列」：顺序为 全部 / 已通过 / 待审核 / 已驳回，默认进入仍停在「待审核」 */
export const REVIEW_STATUS_TABS: { key: SubmissionStatus | 'ALL'; label: string }[] = [
  { key: 'ALL', label: '全部' },
  { key: 'APPROVED', label: SUBMISSION_STATUS_META.APPROVED.text },
  { key: 'PENDING', label: SUBMISSION_STATUS_META.PENDING.text },
  { key: 'REJECTED', label: SUBMISSION_STATUS_META.REJECTED.text }
]

/** 要求等级的标签配色与文案（关联管理、审核详情共用） */
export const REQUIREMENT_META: Record<SkillRequirement, { text: string; cls: string }> = {
  REQUIRED: { text: '必备', cls: 'info' },
  BONUS: { text: '加分', cls: 'warn' }
}

/** 要求等级下拉选项 */
export const REQUIREMENT_OPTIONS: SelectOption[] = (
  Object.keys(REQUIREMENT_META) as SkillRequirement[]
).map((key) => ({ value: key, label: REQUIREMENT_META[key].text }))

// ============================================================
// 六、数据来源
// ============================================================
/** 三档来源文案，标签与筛选下拉共用 */
export const SOURCE_META: Record<SourceType, { text: string; cls: string }> = {
  OFFICIAL: { text: '官方整理', cls: '' },
  REPORT: { text: '公开报告', cls: 'info' },
  USER: { text: '学生提交', cls: 'ok' }
}

/** 弹窗里的来源下拉，顺序与 SOURCE_META 一致 */
export const SOURCE_OPTIONS: SelectOption<SourceType>[] = (
  Object.keys(SOURCE_META) as SourceType[]
).map((key) => ({ value: key, label: SOURCE_META[key].text }))

/** 列表筛选：多一项「全部来源」 */
export const SOURCE_FILTER: SelectOption[] = [
  { value: '', label: '全部来源' },
  ...SOURCE_OPTIONS.map((o) => ({ value: o.value, label: o.label }))
]

// ============================================================
// 七、管理端筛选项
// ============================================================
/** 职业库排序 */
export const SORT_OPTIONS: SelectOption[] = [
  { value: '', label: '默认排序' },
  { value: 'majors', label: '按专业数' }
]

/** 职业管理的「关联状态」筛选 */
export const LINKED_OPTIONS: SelectOption<'yes' | 'no' | ''>[] = [
  { value: '', label: '关联状态' },
  { value: 'yes', label: '已关联' },
  { value: 'no', label: '未关联' }
]

/** 审核日志的动作文案 */
export const ACTION_META: Record<AuditAction, { text: string; cls: string }> = {
  APPROVE: { text: '通过', cls: 'ok' },
  REJECT: { text: '驳回', cls: 'danger' }
}

/** 审核日志的动作筛选 */
export const ACTION_OPTIONS: SelectOption<AuditAction | ''>[] = [
  { value: '', label: '全部动作' },
  ...(['APPROVE', 'REJECT'] as AuditAction[]).map((key) => ({
    value: key,
    label: ACTION_META[key].text
  }))
]

/** 审核日志的时间筛选 */
export const DAYS_OPTIONS: SelectOption[] = [
  { value: '', label: '全部时间' },
  { value: '7', label: '近 7 天' },
  { value: '30', label: '近 30 天' }
]

// ============================================================
// 八、侧栏菜单
// ============================================================
/** 侧栏折叠状态存 localStorage：刷新后保持收起/展开 */
export const SIDE_COLLAPSED_KEY = 'sideCollapsed'

export interface NavItem {
  key: string
  label: string
  /** 侧栏菜单图标；侧栏收起后只显示图标 */
  icon?: ComponentType<{ className?: string }>
  badge?: number
}

export interface NavGroup {
  title: string
  items: NavItem[]
}

/** 学生端菜单 */
export const STUDENT_NAV: NavGroup[] = [
  {
    title: '浏览',
    items: [
      { key: '/', label: '首页', icon: HomeOutlined },
      { key: '/majors', label: '专业库', icon: ReadOutlined },
      { key: '/occupations', label: '职业库', icon: IdcardOutlined },
      { key: '/skills', label: '技能库', icon: ThunderboltOutlined }
    ]
  },
  {
    title: '我的',
    items: [
      { key: '/submissions', label: '我的提交', icon: FileTextOutlined },
      { key: '/settings', label: '个人设置', icon: SettingOutlined }
    ]
  }
]

/** 管理端菜单 */
export const ADMIN_NAV: NavGroup[] = [
  {
    title: '浏览',
    items: [
      // 学生的首页（当前专业 + 对口职业），管理员也要能随时切过去看效果
      { key: '/', label: '首页', icon: HomeOutlined },
      { key: '/admin', label: '数据总览', icon: DashboardOutlined }
    ]
  },
  {
    title: '审核',
    items: [
      { key: '/admin/reviews', label: '审核队列', icon: AuditOutlined },
      { key: '/admin/logs', label: '审核日志', icon: HistoryOutlined }
    ]
  },
  {
    title: '数据维护',
    items: [
      { key: '/admin/majors', label: '专业管理', icon: ReadOutlined },
      { key: '/admin/occupations', label: '职业管理', icon: IdcardOutlined },
      { key: '/admin/skills', label: '技能管理', icon: ThunderboltOutlined },
      { key: '/admin/links', label: '关联管理', icon: ApartmentOutlined },
      { key: '/admin/orphans', label: '未关联职业', icon: DisconnectOutlined }
    ]
  },
  {
    // 与学生端同一套页面：管理员也会提交补充、也可能想改自己的专业视角
    title: '我的',
    items: [
      { key: '/submissions', label: '我的提交', icon: FileTextOutlined },
      { key: '/settings', label: '个人设置', icon: SettingOutlined }
    ]
  }
]

// ============================================================
// 九、技能分类装饰色
// ============================================================
/**
 * 技能分类 → 色号（1-5），对应 SkillCard / CategoryNav 的 `is-tN` 与 `tone-N`。
 *
 * 同族分类共用一个色号：颜色只是帮扫读，不是分类的唯一标识。
 * 卡片色块、分类标签、左栏选中态共用这一份，两边因此永远同色。
 * 未收录的分类回落到 0（中性灰）。
 */
export const SKILL_CATEGORY_TONE: Record<string, number> = {
  编程语言: 1,
  后端技术: 1,
  前端技术: 2,
  运维与云: 2,
  工具与协作: 2,
  数据与算法: 3,
  数据库: 3,
  软技能: 4,
  测试: 5,
  安全: 5
}
