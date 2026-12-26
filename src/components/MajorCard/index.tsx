import Skeleton from '../Skeleton'
import './index.less'

/**
 * 专业卡：专业库网格里的一张。
 *
 * 一屏能看到「代码 + 门类 + 名称 + 简介 + 学位 + 对口职业数」，
 * 用户不用点进去就能判断这个专业跟自己想的是不是一回事。
 */

export interface MajorCardData {
  name: string
  code: string | null
  category: string
  subCategory: string | null
  degree: string | null
  description: string | null
  /** 对口职业数，0 时显示「暂无对口职业」 */
  occupationCount: number
}

/**
 * 和 SkillCard 一样用联合类型区分两种用法：
 *   <MajorCard isLoading />        —— 骨架，不用传数据
 *   <MajorCard name={...} ... /> —— 真卡，数据一个都不能少
 */
export type MajorCardProps = { onClick?: () => void } & (
  | { isLoading: true }
  | ({ isLoading?: false } & MajorCardData)
)

export default function MajorCard(props: MajorCardProps) {
  // ---------- 骨架：结构与真卡逐行对应，数据回来时不会跳 ----------
  if (props.isLoading) {
    return (
      <div className="mcard card is-sk" aria-busy="true">
        <div className="mcard-top">
          <Skeleton width={52} height={11} radius={4} />
          <Skeleton width={92} height={20} radius={6} />
        </div>

        <div className="mcard-name">
          <Skeleton width="62%" height={15} radius={5} />
        </div>

        <div className="mcard-desc">
          <Skeleton width="96%" height={11} radius={4} />
          <Skeleton width="74%" height={11} radius={4} className="sk-line" />
        </div>

        <div className="mcard-foot">
          <Skeleton width={52} height={11} radius={4} />
          <Skeleton width={70} height={11} radius={4} className="sk-count" />
        </div>
      </div>
    )
  }

  const { name, code, category, subCategory, degree, description, occupationCount, onClick } =
    props

  // 后端还没重启时这个字段会是 undefined，兜一下，别在卡片上显示「undefined 个」
  const count = occupationCount || 0

  return (
    <div className={`mcard card${onClick ? ' hover' : ''}`} onClick={onClick}>
      <div className="mcard-top">
        {code && <span className="mcard-code">{code}</span>}
        {/* 底色跟右下角职业数同色系：灰底在白卡上像一层阴影，换成浅蓝更干净 */}
        <span className="tag info">
          {category}
          {subCategory ? ` · ${subCategory}` : ''}
        </span>
      </div>

      <div className="mcard-name">{name}</div>
      <div className="mcard-desc" title={description ?? undefined}>
        {description ?? '暂无简介'}
      </div>

      <div className="mcard-foot">
        {degree && <span>{degree}</span>}
        <span className={`mcard-count${count === 0 ? ' zero' : ''}`}>
          {count === 0 ? (
            '暂无对口职业'
          ) : (
            <>
              <b>{count}</b> 个对口职业
            </>
          )}
        </span>
      </div>
    </div>
  )
}
