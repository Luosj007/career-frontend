import request from './request'
import { CACHE_TTL } from '../utils/constant'
import { cached, queryKey } from '../utils/cache'
import type { CategoryCount, PageResult, SkillQuery, SkillRow } from './types'

/** 技能库列表：分页 + 名称/别名搜索 + 分类筛选 */
export function getSkills(query: SkillQuery) {
  return cached(`skills:list?${queryKey({ ...query })}`, CACHE_TTL.LIST, () =>
    request.get<PageResult<SkillRow>>('/skills', { params: query })
  )
}

/** 技能分类清单（含每类数量），给左侧分类栏用 */
export function getSkillCategories() {
  return cached('skills:categories', CACHE_TTL.STATIC, () =>
    request.get<CategoryCount[]>('/skills/categories')
  )
}
