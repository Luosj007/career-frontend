import { useContext, useEffect, useState } from 'react'
import { Empty, Spin } from 'antd'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { getOccupationDetail } from '../../../api/occupation'
import type { DetailSkill, OccupationDetail } from '../../../api/types'
import { TopbarTitleContext } from '../../../layouts/topbarTitle'
import { BARRIER_TEXT, MATCH_LEVEL_CLS, SOURCE_META } from '../../../utils/constant'
import './index.less'

/**
 * 学生端 · 职业详情
 *
 * 一个接口（/occupations/{id}）返回三块：基本信息、技能清单、关联专业。
 * 从专业详情点进来时会带 ?majorId=x，据此在 hero 上突出「本专业相关度」；
 * 直接从职业库进来就没有这个维度，只显示职业本身的属性。
 */

export default function OccupationDetailPage() {
  const { id } = useParams()
  const occupationId = Number(id)
  const [params] = useSearchParams()
  const fromMajorId = params.get('majorId')
  const navigate = useNavigate()
  const setTopbarTitle = useContext(TopbarTitleContext)

  const [data, setData] = useState<OccupationDetail | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isNotFound, setIsNotFound] = useState(false)

  useEffect(() => {
    let isAlive = true
    setIsLoading(true)
    setIsNotFound(false)
    getOccupationDetail(occupationId)
      .then((d) => {
        if (!isAlive) return
        setData(d)
        setTopbarTitle(d.name)
      })
      .catch(() => {
        if (isAlive) setIsNotFound(true)
      })
      .finally(() => {
        if (isAlive) setIsLoading(false)
      })
    return () => {
      isAlive = false
    }
  }, [occupationId, setTopbarTitle])

  if (isLoading) {
    return (
      <div className="page-loading">
        <Spin size="large" />
      </div>
    )
  }

  if (isNotFound || !data) {
    return (
      <div className="card">
        <Empty description="职业不存在或已下线">
          <button className="btn" onClick={() => navigate('/occupations')}>
            去职业库
          </button>
        </Empty>
      </div>
    )
  }

  const required = data.skills.filter((s) => s.requirement === 'REQUIRED')
  const bonus = data.skills.filter((s) => s.requirement === 'BONUS')
  const fromMajor = fromMajorId
    ? (data.relatedMajors.find((m) => m.majorId === Number(fromMajorId)) ?? null)
    : null
  const source = SOURCE_META[data.sourceType] ?? SOURCE_META.OFFICIAL

  return (
    <div>
      <div className="crumb">
        <span className="crumb-link" onClick={() => navigate('/')}>
          首页
        </span>{' '}
        /{' '}
        <span className="crumb-link" onClick={() => navigate('/occupations')}>
          职业库
        </span>{' '}
        / <b>{data.name}</b>
      </div>

      <div className="od-layout">
        {/* ---------- 左栏 ---------- */}
        <div className="od-main">
          <div className="hero">
            <div className="left">
              <div className="eyebrow">OCCUPATION</div>
              <h1>{data.name}</h1>

              <div className="chips">
                <span className="chip">{data.category}</span>
                <span className="chip">门槛 {BARRIER_TEXT[data.barrier]}</span>
                {fromMajor && <span className="chip b">本专业相关度 {fromMajor.relevance}</span>}
              </div>

              {data.definition && <p className="od-desc">{data.definition}</p>}
            </div>

            <div className="nums">
              {fromMajor && (
                <div className="num c2">
                  <div className="k">相关度</div>
                  <div className="v">{fromMajor.relevance}</div>
                </div>
              )}
              <div className="num c1">
                <div className="k">必备技能</div>
                <div className="v">{required.length}</div>
              </div>
              <div className="num c4">
                <div className="k">相关专业</div>
                <div className="v">{data.relatedMajors.length}</div>
              </div>
            </div>
          </div>

          {/* ---------- 所需技能 ---------- */}
          <div className="card od-skills">
            <div className="card-t">
              所需技能<span className="n">必备在前，按重要程度降序</span>
            </div>

            {data.skills.length === 0 ? (
              <Empty description="该职业还没有录入技能要求" />
            ) : (
              <>
                {required.length > 0 && (
                  <>
                    <div className="od-grp req">必备 · {required.length} 项</div>
                    {required.map((s) => (
                      <SkillRow key={s.skillId} skill={s} />
                    ))}
                  </>
                )}

                {bonus.length > 0 && (
                  <>
                    <div className="od-grp bonus">加分 · {bonus.length} 项</div>
                    {bonus.map((s) => (
                      <SkillRow key={s.skillId} skill={s} />
                    ))}
                  </>
                )}

                <div className="od-foot">
                  星级表示该技能在本职业中的重要性权重（1–5）。同档内按权重降序排列，权重相同的按名称排序，保证刷新后顺序稳定。
                </div>
              </>
            )}
          </div>
        </div>

        {/* ---------- 右栏 ---------- */}
        <aside className="od-side">
          <div className="card">
            <div className="card-t">职业概览</div>
            <div className="kv">
              <span className="k">进入门槛</span>
              <span className="v">{BARRIER_TEXT[data.barrier]}</span>
            </div>
            <div className="kv">
              <span className="k">职业大类</span>
              <span className="v">{data.category}</span>
            </div>
            <div className="kv">
              <span className="k">必备技能</span>
              <span className="v">{required.length} 项</span>
            </div>
            <div className="kv">
              <span className="k">加分技能</span>
              <span className="v">{bonus.length} 项</span>
            </div>
            <div className="kv">
              <span className="k">数据来源</span>
              <span className="v">{source.text}</span>
            </div>
          </div>

          <div className="card mt-16">
            <div className="card-t">可进入该职业的专业</div>

            {data.relatedMajors.length === 0 ? (
              <Empty description="暂无关联专业" image={Empty.PRESENTED_IMAGE_SIMPLE} />
            ) : (
              <>
                <div className="od-majors">
                  {data.relatedMajors.map((m) => (
                    <span
                      key={m.majorId}
                      className={`tag ${MATCH_LEVEL_CLS[m.matchLevel] ?? ''} od-major-tag`}
                      onClick={() => navigate(`/majors/${m.majorId}`)}
                    >
                      {m.name} {m.relevance}
                    </span>
                  ))}
                </div>

                <div className="note od-note">
                  <span className="dotw" />
                  <div>
                    数字为该专业与本职业的相关度。等级由「相关度 × 门槛」共同判定，相关度高的专业不一定被标为高匹配。
                  </div>
                </div>
              </>
            )}
          </div>
        </aside>
      </div>
    </div>
  )
}

/** 技能一行：名称 + 分类标签 + 五颗星（实心=权重，空心=补齐） */
function SkillRow({ skill }: { skill: DetailSkill }) {
  const filled = Math.max(0, Math.min(5, skill.weight))
  return (
    <div className="od-skill">
      <div className="nm">{skill.name}</div>
      <span className="tag">{skill.category}</span>
      <span className="od-star">
        {'★'.repeat(filled)}
        <i>{'★'.repeat(5 - filled)}</i>
      </span>
    </div>
  )
}
