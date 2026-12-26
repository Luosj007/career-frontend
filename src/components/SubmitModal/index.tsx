import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { App as AntdApp, Form, Input, InputNumber, Modal, Rate, Select } from 'antd'
import { getOccupationCategories } from '../../api/occupation'
import { createSubmission, emitSubmissionCreated } from '../../api/submission'
import type { SubmitOpenDetail } from '../../api/submission'
import { getSkillCategories } from '../../api/skill'
import type { SubmissionPayload, SubmitType } from '../../api/types'
import { useLookups } from '../../hooks/useLookups'
import { BARRIER_OPTIONS, REQUIREMENT_OPTIONS, SUBMIT_TYPE_OPTIONS } from '../../utils/constant'
import './index.less'

/**
 * 提交补充弹窗
 *
 * 五类提交共用一个表单：切换类型只换字段区，提交依据与按钮固定。
 * 只用 antd 的输入控件、不用它默认的弹窗排版，保证和站内卡片风格一致。
 *
 * 被驳回的记录点「重新提交」时，父级把原始内容通过 initial 传进来，
 * 打开即预填，用户改完再提交——不用从头再填一遍。
 */

/** 表单值：payload 的字段 + 提交依据，键名与后端 payload 完全一致 */
type FormValues = SubmissionPayload & { reason: string }

interface SubmitModalProps {
  isOpen: boolean
  onClose: () => void
  /** 重新提交时带进来的原始内容 */
  initial?: SubmitOpenDetail | null
}

/** 按类型挑出该发的字段，空字符串不发给后端（后端把空串当作已填但非法） */
function getPayload(type: SubmitType, v: FormValues): SubmissionPayload {
  const trim = (s?: string) => (s && s.trim() ? s.trim() : undefined)

  switch (type) {
    case 'MAJOR':
      return {
        name: trim(v.name),
        code: trim(v.code),
        category: trim(v.category),
        subCategory: trim(v.subCategory),
        degree: trim(v.degree),
        description: trim(v.description)
      }
    case 'OCCUPATION':
      return {
        name: trim(v.name),
        category: trim(v.category),
        barrier: v.barrier,
        definition: trim(v.definition),
        duties: trim(v.duties)
      }
    case 'SKILL':
      return {
        name: trim(v.name),
        category: trim(v.category),
        description: trim(v.description),
        aliases: v.aliases?.length ? v.aliases : undefined
      }
    case 'MAJOR_OCCUPATION':
      return {
        majorId: v.majorId,
        occupationId: v.occupationId,
        relevance: v.relevance,
        remark: trim(v.remark)
      }
    case 'OCCUPATION_SKILL':
      return {
        occupationId: v.occupationId,
        skillId: v.skillId,
        requirement: v.requirement,
        weight: v.weight,
        remark: trim(v.remark)
      }
    default:
      return {}
  }
}

export default function SubmitModal({ isOpen, onClose, initial }: SubmitModalProps) {
  const [form] = Form.useForm<FormValues>()
  const { message } = AntdApp.useApp()
  const navigate = useNavigate()

  const [type, setType] = useState<SubmitType>('MAJOR')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const { lookups } = useLookups(isOpen)
  const [occCats, setOccCats] = useState<string[]>([])
  const [skillCats, setSkillCats] = useState<string[]>([])

  // ---------- 选项数据：第一次打开时才拉 ----------
  useEffect(() => {
    if (!isOpen) return

    Promise.all([getOccupationCategories(), getSkillCategories()])
      .then(([occ, skill]) => {
        setOccCats(occ.map((c) => c.name))
        setSkillCats(skill.map((c) => c.name))
      })
      .catch(() => {})
  }, [isOpen])

  // ---------- 每次打开重置表单；带 initial 就预填 ----------
  useEffect(() => {
    if (!isOpen) return

    const nextType = initial?.submitType ?? 'MAJOR'
    setType(nextType)
    form.resetFields()
    if (initial) {
      form.setFieldsValue({
        ...initial.payload,
        reason: initial.reason
      } as FormValues)
    }
  }, [isOpen, initial, form])

  /** 手动切类型：清空字段与校验，避免把「专业名」带到「技能名」里 */
  const changeType = (next: SubmitType) => {
    if (next === type) return
    setType(next)
    form.resetFields()
  }

  const handleOk = async (values: FormValues) => {
    setIsSubmitting(true)
    try {
      await createSubmission({
        submitType: type,
        payload: getPayload(type, values),
        reason: values.reason.trim()
      })
      message.success('已提交，等待审核')
      emitSubmissionCreated()
      onClose()
      navigate('/submissions')
    } catch {
      // 409/429 等错误由 request 拦截器统一弹提示，这里保留弹窗让用户改
    } finally {
      setIsSubmitting(false)
    }
  }

  const occOptions = lookups?.occupations.map((o) => ({ value: o.id, label: o.name })) ?? []
  const skillOptions = lookups?.skills.map((s) => ({ value: s.id, label: s.name })) ?? []
  const majorOptions = lookups?.majors.map((m) => ({ value: m.id, label: m.name })) ?? []

  return (
    <Modal
      open={isOpen}
      onCancel={onClose}
      title="提交补充"
      width={620}
      forceRender
      maskClosable={false}
      okText="提交审核"
      cancelText="取消"
      confirmLoading={isSubmitting}
      onOk={() => form.submit()}
      className="submit-modal"
    >
      <p className="sm-tip">
        提交的内容会进入审核队列，通过后才会进入正式库。请尽量写清依据，方便管理员判断。
      </p>

      {/* ---------- 类型切换 ---------- */}
      <div className="sm-types">
        {SUBMIT_TYPE_OPTIONS.map((t) => (
          <button
            key={t.key}
            type="button"
            className={`sm-type${type === t.key ? ' on' : ''}`}
            onClick={() => changeType(t.key)}
          >
            {t.label}
          </button>
        ))}
      </div>

      <Form form={form} layout="vertical" requiredMark={false} onFinish={handleOk}>
        {/* ---------- 新增专业 ---------- */}
        {type === 'MAJOR' && (
          <>
            <div className="sm-row">
              <Form.Item
                name="name"
                label="专业名称"
                rules={[{ required: true, message: '请填写专业名称' }]}
              >
                <Input placeholder="如：区块链工程" maxLength={100} />
              </Form.Item>
              <Form.Item name="code" label="专业代码">
                <Input placeholder="如：080917T" maxLength={20} />
              </Form.Item>
            </div>

            <div className="sm-row">
              <Form.Item
                name="category"
                label="所属门类"
                rules={[{ required: true, message: '请填写门类，如 工学' }]}
              >
                <Input placeholder="如：工学" maxLength={50} />
              </Form.Item>
              <Form.Item name="subCategory" label="专业类">
                <Input placeholder="如：计算机类" maxLength={50} />
              </Form.Item>
              <Form.Item name="degree" label="授予学位">
                <Input placeholder="如：工学学士" maxLength={50} />
              </Form.Item>
            </div>

            <Form.Item name="description" label="专业简介">
              <Input.TextArea rows={3} placeholder="这个专业学什么、培养什么能力" />
            </Form.Item>
          </>
        )}

        {/* ---------- 新增职业 ---------- */}
        {type === 'OCCUPATION' && (
          <>
            <div className="sm-row">
              <Form.Item
                name="name"
                label="职业名称"
                rules={[{ required: true, message: '请填写职业名称' }]}
              >
                <Input placeholder="如：提示词工程师" maxLength={100} />
              </Form.Item>
              <Form.Item
                name="category"
                label="所属大类"
                rules={[{ required: true, message: '请选择职业大类' }]}
              >
                <Select
                  placeholder="选择大类"
                  options={occCats.map((c) => ({ value: c, label: c }))}
                  showSearch
                />
              </Form.Item>
              <Form.Item name="barrier" label="进入门槛" initialValue="MEDIUM">
                <Select options={BARRIER_OPTIONS} />
              </Form.Item>
            </div>

            <Form.Item name="definition" label="职业定义">
              <Input.TextArea rows={2} placeholder="一句话说明这个岗位做什么" />
            </Form.Item>
            <Form.Item name="duties" label="主要职责">
              <Input.TextArea rows={3} placeholder="1. …；2. …" />
            </Form.Item>
          </>
        )}

        {/* ---------- 新增技能 ---------- */}
        {type === 'SKILL' && (
          <>
            <div className="sm-row">
              <Form.Item
                name="name"
                label="技能名称"
                rules={[{ required: true, message: '请填写技能名称' }]}
              >
                <Input placeholder="如：Prompt Engineering" maxLength={100} />
              </Form.Item>
              <Form.Item
                name="category"
                label="所属分类"
                rules={[{ required: true, message: '请选择技能分类' }]}
              >
                <Select
                  placeholder="选择分类"
                  options={skillCats.map((c) => ({ value: c, label: c }))}
                  showSearch
                />
              </Form.Item>
            </div>

            <Form.Item name="description" label="技能说明">
              <Input.TextArea rows={2} placeholder="这项技能具体指什么" />
            </Form.Item>
            <Form.Item
              name="aliases"
              label="别名"
              extra="最多 10 个。别名不能和已有技能名重复，也不能被别的技能占用"
            >
              <Select mode="tags" placeholder="输入后回车，如：PE、提示词工程" open={false} />
            </Form.Item>
          </>
        )}

        {/* ---------- 专业—职业 ---------- */}
        {type === 'MAJOR_OCCUPATION' && (
          <>
            <div className="sm-row">
              <Form.Item
                name="majorId"
                label="专业"
                rules={[{ required: true, message: '请选择专业' }]}
              >
                <Select
                  placeholder="搜索专业"
                  options={majorOptions}
                  showSearch
                  optionFilterProp="label"
                />
              </Form.Item>
              <Form.Item
                name="occupationId"
                label="职业"
                rules={[{ required: true, message: '请选择职业' }]}
              >
                <Select
                  placeholder="搜索职业"
                  options={occOptions}
                  showSearch
                  optionFilterProp="label"
                />
              </Form.Item>
              <Form.Item
                name="relevance"
                label="相关度"
                rules={[{ required: true, message: '请填相关度' }]}
                className="sm-narrow"
              >
                <InputNumber min={0} max={100} placeholder="0-100" />
              </Form.Item>
            </div>

            <Form.Item name="remark" label="备注">
              <Input placeholder="如：数据库与分布式系统课程提供基础" maxLength={255} />
            </Form.Item>
          </>
        )}

        {/* ---------- 职业—技能 ---------- */}
        {type === 'OCCUPATION_SKILL' && (
          <>
            <div className="sm-row">
              <Form.Item
                name="occupationId"
                label="职业"
                rules={[{ required: true, message: '请选择职业' }]}
              >
                <Select
                  placeholder="搜索职业"
                  options={occOptions}
                  showSearch
                  optionFilterProp="label"
                />
              </Form.Item>
              <Form.Item
                name="skillId"
                label="技能"
                rules={[{ required: true, message: '请选择技能' }]}
              >
                <Select
                  placeholder="搜索技能"
                  options={skillOptions}
                  showSearch
                  optionFilterProp="label"
                />
              </Form.Item>
            </div>

            <div className="sm-row">
              <Form.Item name="requirement" label="要求等级" initialValue="REQUIRED">
                <Select options={REQUIREMENT_OPTIONS} />
              </Form.Item>
              <Form.Item name="weight" label="重要性" initialValue={3}>
                <Rate count={5} />
              </Form.Item>
              <Form.Item name="remark" label="备注" className="sm-grow">
                <Input placeholder="如：核心能力" maxLength={255} />
              </Form.Item>
            </div>
          </>
        )}

        {/* ---------- 提交依据（所有类型共用） ---------- */}
        <Form.Item
          name="reason"
          label="提交依据"
          rules={[
            { required: true, message: '请说明提交依据' },
            { max: 500, message: '不能超过 500 字' }
          ]}
          extra="比如来自哪份招聘 JD、哪门课程、哪次面试经历——这是审核判断的核心材料"
        >
          <Input.TextArea
            rows={3}
            maxLength={500}
            showCount
            placeholder="例：我是计算机专业，面试数据分析岗时被要求熟练使用 SQL，且需要写复杂查询"
          />
        </Form.Item>
      </Form>
    </Modal>
  )
}
