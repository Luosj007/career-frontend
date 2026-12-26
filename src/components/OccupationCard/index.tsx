import type { Barrier, MatchLevel } from '../../api/types'
import { BARRIER_TEXT } from '../../utils/constant'
import './index.less'

/**
 * 职业卡：首页「对口职业」网格里的一张。
 *
 * 自包含——四档配色、门槛文案、相关度进度条都在组件内部，
 * 页面只管把数据传进来，不再关心圆点/标签/进度条怎么画。
 */

/** 四档对应的样式类，颜色值全在 index.less 里取自 variables.less 的设计令牌 */
const LEVEL_CLS: Record<MatchLevel, string> = {
  高匹配: 'is-lv1',
  中匹配: 'is-lv2',
  低匹配: 'is-lv3',
  关联度低: 'is-lv4'
}

export interface OccupationCardProps {
  name: string
  category: string
  barrier: Barrier
  /** 相关度 0-100，既显示数字也决定进度条长度 */
  relevance: number
  skillCount: number
  /** 匹配等级，决定圆点、标签、进度条的颜色 */
  level: MatchLevel
  onClick?: () => void
}

export default function OccupationCard({
  name,
  category,
  barrier,
  relevance,
  skillCount,
  level,
  onClick
}: OccupationCardProps) {
  return (
    <div
      className={`ocard card ${LEVEL_CLS[level]}${onClick ? ' hover' : ''}`}
      onClick={onClick}
    >
      <div className="ocard-head">
        <span className="ocard-dot" />
        <div className="ocard-name">{name}</div>
        <span className="ocard-tag">{level}</span>
      </div>

      <div className="ocard-meta">
        <b>{category}</b> · 门槛 {BARRIER_TEXT[barrier]} · {skillCount} 项技能
      </div>

      <div className="ocard-rel">
        <span className="v">{relevance}</span>
        <span className="u">相关度</span>
        <div className="ocard-track">
          <i style={{ width: `${relevance}%` }} />
        </div>
      </div>
    </div>
  )
}
