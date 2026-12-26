import { CACHE_TTL } from '../utils/constant'
import { cached } from '../utils/cache'
import { getMajors } from './major'
import { getOccupations } from './occupation'
import { getSkills } from './skill'

/**
 * 下拉选项用的基础数据：专业 / 职业 / 技能全量清单。
 *
 * 三张表都只有几十条，一次 size=200 取完在前端过滤，比每次搜索都发请求简单。
 * 提交弹窗、我的提交、管理端几个页面都要用，所以走统一 TTL 缓存（2 分钟）：
 * 同一时刻只发一次请求，过期后自动重拉——不能用永不过期的 Promise 缓存，
 * 否则管理端新增的专业在弹窗里永远选不到。
 */

export interface LookupOption {
  id: number
  name: string
  /** 右侧灰字，如所属大类 */
  extra?: string
}

export interface Lookups {
  majors: LookupOption[]
  occupations: LookupOption[]
  skills: LookupOption[]
}

export function getLookups(): Promise<Lookups> {
  return cached('lookups', CACHE_TTL.LIST, () =>
    Promise.all([
      getMajors({ page: 1, size: 200 }),
      getOccupations({ page: 1, size: 200 }),
      getSkills({ page: 1, size: 200 })
    ]).then(([majors, occupations, skills]) => ({
      majors: majors.list.map((m) => ({ id: m.id, name: m.name })),
      occupations: occupations.list.map((o) => ({
        id: o.id,
        name: o.name,
        extra: o.category
      })),
      skills: skills.list.map((s) => ({ id: s.id, name: s.name, extra: s.category }))
    }))
  )
}
