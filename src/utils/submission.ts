import type { Lookups } from '../api/lookup'
import type { SubmissionPayload, SubmissionRow, SubmitType } from '../api/types'
import { BARRIER_META, REQUIREMENT_META } from './constant'

/**
 * 提交单的展示逻辑。
 *
 * 学生端「我的提交」和管理端「数据总览」都要把 payload 拼成一句话摘要，
 * 放在这里共用一份，避免两边各写一套后逐渐走样。
 *
 * 文案映射（提交类型、审核状态、要求等级）已经收到 utils/constant.ts，
 * 这里只留拼字符串的函数。
 */

/** 关联类提交在 payload 里只存 id，靠这三张表把 id 翻成名字 */
export interface NameMaps {
  major: Map<number, string>
  occ: Map<number, string>
  skill: Map<number, string>
}

/** 字典 → 三张 id→名称 映射表 */
export function toNameMaps(lookups?: Lookups | null): NameMaps {
  return {
    major: new Map(lookups?.majors.map((x) => [x.id, x.name])),
    occ: new Map(lookups?.occupations.map((x) => [x.id, x.name])),
    skill: new Map(lookups?.skills.map((x) => [x.id, x.name]))
  }
}

export function nameOf(map: Map<number, string> | undefined, id?: number) {
  if (!id) return '—'
  return map?.get(id) ?? `#${id}`
}

/** 列表里的「提交内容」一句话摘要 */
export function submissionSummary(row: SubmissionRow, maps: NameMaps) {
  const p = row.payload
  switch (row.submitType) {
    case 'MAJOR':
    case 'OCCUPATION':
      return p.name ?? '—'
    case 'SKILL':
      return p.aliases?.length ? `${p.name}（别名：${p.aliases.join('、')}）` : (p.name ?? '—')
    case 'MAJOR_OCCUPATION':
      return `${nameOf(maps.major, p.majorId)} · ${nameOf(maps.occ, p.occupationId)}`
    case 'OCCUPATION_SKILL': {
      const stars = p.weight ? '★'.repeat(p.weight) + '☆'.repeat(5 - p.weight) : ''
      const req = p.requirement ? REQUIREMENT_META[p.requirement].text : ''
      return `${nameOf(maps.occ, p.occupationId)} · ${nameOf(maps.skill, p.skillId)}（${req} ${stars}）`
    }
    default:
      return '—'
  }
}

/**
 * 详情页的字段列表：按提交类型展开 payload，空值直接丢掉。
 *
 * 学生「我的提交」和管理端「审核详情」共用，保证两边看到的字段顺序一致。
 */
export function submissionFields(
  p: SubmissionPayload,
  type: SubmitType,
  maps: NameMaps
): [string, string][] {
  const pairs: [string, string | undefined][] = (() => {
    switch (type) {
      case 'MAJOR':
        return [
          ['专业名称', p.name],
          ['专业代码', p.code],
          ['门类', p.category],
          ['专业类', p.subCategory],
          ['授予学位', p.degree],
          ['专业简介', p.description]
        ]
      case 'OCCUPATION':
        return [
          ['职业名称', p.name],
          ['所属大类', p.category],
          // 门槛用完整文案（「低门槛」），不用 BARRIER_TEXT 的短版（「低」）——
          // 详情里是「字段名 + 值」的结构，值太短会读成「进入门槛：低」，不如「低门槛」清楚
          ['进入门槛', p.barrier ? BARRIER_META[p.barrier].text : undefined],
          ['职业定义', p.definition],
          ['主要职责', p.duties]
        ]
      case 'SKILL':
        return [
          ['技能名称', p.name],
          ['所属分类', p.category],
          ['技能说明', p.description],
          ['别名', p.aliases?.length ? p.aliases.join('、') : undefined]
        ]
      case 'MAJOR_OCCUPATION':
        return [
          ['专业', nameOf(maps.major, p.majorId)],
          ['职业', nameOf(maps.occ, p.occupationId)],
          ['相关度', p.relevance !== undefined ? `${p.relevance} / 100` : undefined],
          ['备注', p.remark]
        ]
      case 'OCCUPATION_SKILL':
        return [
          ['职业', nameOf(maps.occ, p.occupationId)],
          ['技能', nameOf(maps.skill, p.skillId)],
          ['要求', p.requirement ? REQUIREMENT_META[p.requirement].text : undefined],
          ['重要性', p.weight ? `${'★'.repeat(p.weight)}${'☆'.repeat(5 - p.weight)}` : undefined],
          ['备注', p.remark]
        ]
      default:
        return []
    }
  })()

  return pairs.filter((x): x is [string, string] => !!x[1])
}
