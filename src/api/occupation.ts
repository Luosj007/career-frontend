import request from './request'
import { CACHE_TTL } from '../utils/constant'
import { cached, queryKey } from '../utils/cache'
import type {
  CategoryCount,
  OccupationDetail,
  OccupationQuery,
  OccupationRow,
  PageResult
} from './types'

/** 职业列表：分页 + 名称搜索 + 大类/门槛筛选 + 排序 */
export function getOccupations(query: OccupationQuery) {
  return cached(`occupations:list?${queryKey({ ...query })}`, CACHE_TTL.LIST, () =>
    request.get<PageResult<OccupationRow>>('/occupations', { params: query })
  )
}

/** 职业大类清单（含每类职业数），给「按大类浏览」和筛选用 */
export function getOccupationCategories() {
  return cached('occupations:categories', CACHE_TTL.STATIC, () =>
    request.get<CategoryCount[]>('/occupations/categories')
  )
}

/** 职业详情：基本信息 + 技能清单 + 可进入该职业的专业 */
export function getOccupationDetail(id: number) {
  return cached(`occupations:detail:${id}`, CACHE_TTL.STATIC, () =>
    request.get<OccupationDetail>(`/occupations/${id}`)
  )
}
