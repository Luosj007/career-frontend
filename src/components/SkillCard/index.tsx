import Skeleton from '../Skeleton'
import { SKILL_CATEGORY_TONE } from '../../utils/constant'
import './index.less'

/**
 * 技能卡：技能库网格里的一张。
 *
 * 结构——左上首字母色块 + 技能名/说明，底部一条细线隔出「分类 + 被引用次数」。
 * 色块与分类标签同色，色号取自 constant.ts 的 SKILL_CATEGORY_TONE，
 * 左栏分类导航用的是同一份映射，两边不会走样。
 * 别名来自 skill_alias 表，是技能库能被「JS」这类口语词搜到的关键。
 *
 * isLoading 时渲染同结构骨架：色块 36×36、名称沿用真实行高、说明占满两行、
 * 底部换成灰条。尺寸与真卡一致，数据回来时不会跳。
 */

/** 一条技能要显示的数据 */
export interface SkillCardData {
  name: string
  category: string
  /** 技能说明，没有别名时用它填第二行 */
  description: string | null
  /** 别名列表，可能为空 */
  aliases: string[]
  /** 有多少个职业要求这项技能 */
  occupationCount: number
}

/**
 * 用联合类型区分两种用法：
 *   <SkillCard isLoading />              —— 骨架，不用传数据
 *   <SkillCard name={...} ... />       —— 真卡，数据一个都不能少
 * 这样既不会逼着调用方在骨架时编造假数据，也不会让真卡漏字段。
 */
export type SkillCardProps = { onClick?: () => void } & (
  | { isLoading: true }
  | ({ isLoading?: false } & SkillCardData)
)

export default function SkillCard(props: SkillCardProps) {
  if (props.isLoading) {
    return (
      <div className="scard card is-sk" aria-busy="true">
        <div className="scard-top">
          <Skeleton width={36} height={36} radius={10} />

          <div className="scard-hd">
            <div className="scard-name">
              <Skeleton width="52%" height={12} radius={5} />
            </div>
            <div className="scard-sub">
              <Skeleton width="92%" height={11} radius={4} />
              <Skeleton width="58%" height={11} radius={4} className="sk-line" />
            </div>
          </div>
        </div>

        <div className="scard-foot">
          <Skeleton width={58} height={22} radius={6} />
          <Skeleton width={74} height={12} radius={4} className="sk-count" />
        </div>
      </div>
    )
  }

  const { name, category, description, aliases, occupationCount, onClick } = props

  // 大部分技能没有别名，第二行退化成技能说明，避免整屏「暂无别名」
  const sub = aliases.length > 0 ? `别名：${aliases.join('、')}` : (description ?? '')
  const tone = `is-t${SKILL_CATEGORY_TONE[category] ?? 0}`
  const initial = name.trim().charAt(0).toUpperCase()

  return (
    <div className={`scard card${onClick ? ' hover' : ''}`} onClick={onClick}>
      <div className="scard-top">
        <span className={`scard-mark ${tone}`} aria-hidden="true">
          {initial}
        </span>

        <div className="scard-hd">
          <div className="scard-name">{name}</div>
          <div className="scard-sub" title={sub}>
            {sub}
          </div>
        </div>
      </div>

      <div className="scard-foot">
        <span className={`scard-cat ${tone}`}>{category}</span>

        <span className={`scard-count${occupationCount === 0 ? ' zero' : ''}`}>
          {occupationCount === 0 ? (
            '暂无职业要求'
          ) : (
            <>
              <b>{occupationCount}</b> 个职业要求
            </>
          )}
        </span>
      </div>
    </div>
  )
}
