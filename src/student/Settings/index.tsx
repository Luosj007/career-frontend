import { useEffect, useMemo, useState } from 'react'
import { App as AntdApp, Form, Input, Modal, Spin } from 'antd'
import { useNavigate } from 'react-router-dom'
import { getProfile, updateMajor, updatePassword, updateUsername } from '../../api/auth'
import { getMajors } from '../../api/major'
import Select from '../../components/Select'
import PageHeader from '../../components/PageHeader'
import type { SelectOption } from '../../components/Select'
import type { MajorCard, UserProfile } from '../../api/types'
import { REMEMBER_KEY } from '../../utils/constant'
import './index.less'

interface AccountFormValues {
  username: string
  newPassword?: string
  confirm?: string
  currentPassword: string
}

/** 同步登录时缓存的 user，避免别处（顶栏等）读到旧资料；缓存损坏时直接忽略 */
function patchCachedUser(patch: Partial<UserProfile>) {
  try {
    const raw = localStorage.getItem('user')
    if (raw) {
      localStorage.setItem('user', JSON.stringify({ ...JSON.parse(raw), ...patch }))
    }
  } catch {
    // 缓存损坏不影响本次修改
  }
}

/**
 * 个人设置。
 *
 * 用户名和密码在同一个弹窗的同一张表单里修改：不需要改的保持原样/留空即可，
 * 共用一次当前密码验证。若同时改密码，保存成功后统一退出重新登录。
 */
export default function Settings() {
  const { message } = AntdApp.useApp()
  const navigate = useNavigate()

  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [majors, setMajors] = useState<MajorCard[]>([])
  const [pickedMajorId, setPickedMajorId] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isSavingMajor, setIsSavingMajor] = useState(false)

  const [isAccountOpen, setIsAccountOpen] = useState(false)
  const [isAccountSaving, setIsAccountSaving] = useState(false)
  const [accountForm] = Form.useForm<AccountFormValues>()
  const [draft, setDraft] = useState({ username: '', newPassword: '', confirm: '' })

  useEffect(() => {
    Promise.all([getProfile(), getMajors({ page: 1, size: 200 })])
      .then(([me, list]) => {
        setProfile(me)
        setMajors(list.list)
        setPickedMajorId(me.majorId ? String(me.majorId) : '')
      })
      .catch(() => {
        // 错误提示由 request.ts 统一处理
      })
      .finally(() => setIsLoading(false))
  }, [])

  const options = useMemo<SelectOption[]>(
    () => majors.map((m) => ({ value: String(m.id), label: m.name })),
    [majors]
  )

  const isMajorDirty = !!pickedMajorId && pickedMajorId !== String(profile?.majorId ?? '')

  const openAccountModal = () => {
    const username = profile?.username ?? ''
    accountForm.resetFields()
    accountForm.setFieldsValue({ username })
    setDraft({ username, newPassword: '', confirm: '' })
    setIsAccountOpen(true)
  }

  const nameChanged = profile !== null && draft.username.trim() !== profile.username
  const isPasswordFilled = Boolean(draft.newPassword || draft.confirm)
  const canSubmitAccount = nameChanged || isPasswordFilled

  const saveMajor = async () => {
    if (!pickedMajorId || isSavingMajor) return
    setIsSavingMajor(true)
    try {
      const next = await updateMajor(Number(pickedMajorId))
      setProfile(next)
      patchCachedUser({ majorId: next.majorId, majorName: next.majorName })
      message.success(`已切换为「${next.majorName ?? ''}」，首页推荐已更新`)
    } catch {
      // 错误提示由 request.ts 统一处理
    } finally {
      setIsSavingMajor(false)
    }
  }

  const submitAccount = async () => {
    if (!profile || isAccountSaving) return
    const v = await accountForm.validateFields().catch(() => null)
    if (!v) return

    const nextName = v.username.trim()
    const changeName = nextName !== profile.username
    const changePwd = Boolean(v.newPassword)
    if (!changeName && !changePwd) return

    setIsAccountSaving(true)
    let savedProfile = profile
    try {
      if (changeName) {
        savedProfile = await updateUsername(nextName, v.currentPassword)
        setProfile(savedProfile)
        patchCachedUser({ username: savedProfile.username })

        const remembered = localStorage.getItem(REMEMBER_KEY)
        if (remembered && remembered.toLowerCase() === profile.username.toLowerCase()) {
          localStorage.setItem(REMEMBER_KEY, savedProfile.username)
        }
      }

      if (changePwd) {
        await updatePassword(v.currentPassword, v.newPassword as string)
      }
    } catch {
      // 极少数情况下用户名已保存但密码失败：资料状态已同步，保留弹窗供继续重试
      if (savedProfile !== profile) {
        message.warning('用户名已保存，密码尚未修改成功，请核对后重试')
      }
      return
    } finally {
      setIsAccountSaving(false)
    }

    setIsAccountOpen(false)
    if (changePwd) {
      message.success(changeName ? '用户名和密码已修改，请重新登录' : '密码已修改，请重新登录')
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      navigate('/login', { replace: true })
    } else {
      message.success(`用户名已修改为「${savedProfile.username}」`)
    }
  }

  if (isLoading) {
    return (
      <div className="page-loading">
        <Spin size="large" />
      </div>
    )
  }

  if (!profile) {
    return <div className="card">资料加载失败，请刷新页面重试</div>
  }

  const isAdmin = profile.role === 'ADMIN'

  return (
    <div className="settings-page">
      <PageHeader
        title="个人设置"
        sub="查看账号资料、调整首页推荐专业，或统一修改登录用户名与密码。"
      />

      <div className="set-layout">
        {/* ---------- 左栏：个人资料卡 ---------- */}
        <aside className="card set-profile">
          <div className={`set-profile-banner${isAdmin ? ' is-admin' : ''}`}>
            <div className={`set-avatar${isAdmin ? ' adm' : ''}`}>
              {profile.username.charAt(0).toUpperCase()}
            </div>
          </div>

          <div className="set-profile-body">
            <div className="set-profile-name">{profile.username}</div>
            <div className="set-profile-role">
              <span className={`tag ${isAdmin ? 'warn' : 'info'}`}>
                {isAdmin ? '管理员' : '学生账号'}
              </span>
            </div>

            <div className="set-profile-kv">
              <div className="set-pkv-row">
                <span className="set-pkv-k">当前专业</span>
                <span className="set-pkv-v">{profile.majorName || '未设置'}</span>
              </div>
              <div className="set-pkv-row">
                <span className="set-pkv-k">登录方式</span>
                <span className="set-pkv-v">账号密码登录</span>
              </div>
            </div>
          </div>
        </aside>

        {/* ---------- 右栏：两张主设置卡 ---------- */}
        <div className="set-stack">
          <section className="card set-card">
            <div className="set-card-head">
              <div>
                <div className="set-card-title">专业偏好</div>
                <div className="set-card-sub">首页会根据所选专业计算四档职业推荐，不会影响学籍信息。</div>
              </div>
              <span className="set-card-badge">共记录 {majors.length} 个专业</span>
            </div>

            <div className="set-major-row">
              <div className="set-major-pick">
                <span className="set-field-label">选择专业</span>
                <Select
                  className="set-major-select"
                  value={pickedMajorId}
                  options={options}
                  onChange={setPickedMajorId}
                />
              </div>

              <div className="set-major-btns">
                {isMajorDirty && !isSavingMajor && (
                  <button
                    type="button"
                    className="set-btn-line"
                    onClick={() => setPickedMajorId(String(profile.majorId ?? ''))}
                  >
                    还原
                  </button>
                )}
                <button
                  type="button"
                  className="btn set-primary-btn"
                  disabled={!isMajorDirty || isSavingMajor}
                  onClick={saveMajor}
                >
                  {isSavingMajor ? '保存中…' : '保存专业'}
                </button>
              </div>
            </div>

            {isMajorDirty && <div className="set-dirty-hint">已调整专业，保存后首页推荐才会更新</div>}
          </section>

          <section className="card set-card">
            <div className="set-card-head">
              <div>
                <div className="set-card-title">账号安全</div>
                <div className="set-card-sub">用户名和密码在同一个弹窗中修改，保存前需验证当前密码。</div>
              </div>
              <button type="button" className="btn set-primary-btn" onClick={openAccountModal}>
                修改用户名 / 密码
              </button>
            </div>

            <div className="set-safe-grid">
              <div className="set-safe-box">
                <div className="set-safe-k">登录用户名</div>
                <div className="set-safe-v">{profile.username}</div>
                <div className="set-safe-d">修改后立即生效，同步更新顶栏显示</div>
              </div>
              <div className="set-safe-box">
                <div className="set-safe-k">登录密码</div>
                <div className="set-safe-v set-safe-mask">••••••••</div>
                <div className="set-safe-d">加密存储，修改成功后需重新登录</div>
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* ---------- 用户名与密码同一张表单，一次保存 ---------- */}
      <Modal
        title="修改登录信息"
        open={isAccountOpen}
        onCancel={() => setIsAccountOpen(false)}
        onOk={submitAccount}
        confirmLoading={isAccountSaving}
        okText="保存修改"
        cancelText="取消"
        okButtonProps={{ disabled: !canSubmitAccount }}
        width={468}
        wrapClassName="set-modal"
        forceRender
        maskClosable={!isAccountSaving}
      >
        <p className="am-intro">可以同时修改两项，也可以只改其中一项；不需要改的内容保持原样即可。</p>

        <Form
          form={accountForm}
          className="am-form"
          layout="vertical"
          requiredMark={false}
          onValuesChange={(_, values: AccountFormValues) =>
            setDraft({
              username: values.username ?? '',
              newPassword: values.newPassword ?? '',
              confirm: values.confirm ?? ''
            })
          }
          onFinish={submitAccount}
        >
          <Form.Item
            label="用户名"
            name="username"
            rules={[
              {
                validator(_, value: string) {
                  const name = (value ?? '').trim()
                  if (!name) return Promise.reject(new Error('用户名不能为空'))
                  if (!/^[a-zA-Z0-9_]{2,20}$/.test(name)) {
                    return Promise.reject(new Error('需为 2-20 位字母、数字或下划线'))
                  }
                  return Promise.resolve()
                }
              }
            ]}
          >
            <Input placeholder="2-20 位字母、数字或下划线" maxLength={20} autoComplete="username" />
          </Form.Item>

          <div className="am-pwd-box">
            <div className="am-pwd-head">
              <span>修改登录密码</span>
              <span className="am-optional">选填</span>
            </div>

            <Form.Item
              label="新密码"
              name="newPassword"
              dependencies={['currentPassword', 'confirm']}
              className="am-item"
              rules={[
                ({ getFieldValue }) => ({
                  validator(_, value) {
                    const confirmVal = getFieldValue('confirm')
                    if (!value) {
                      return confirmVal
                        ? Promise.reject(new Error('请填写新密码'))
                        : Promise.resolve()
                    }
                    if (value.length < 6 || value.length > 32) {
                      return Promise.reject(new Error('新密码长度需为 6-32 位'))
                    }
                    if (value === getFieldValue('currentPassword')) {
                      return Promise.reject(new Error('新密码不能与当前密码相同'))
                    }
                    return Promise.resolve()
                  }
                })
              ]}
            >
              <Input.Password
                placeholder="不修改密码可留空"
                maxLength={32}
                autoComplete="new-password"
              />
            </Form.Item>

            <Form.Item
              label="确认新密码"
              name="confirm"
              dependencies={['newPassword']}
              className="am-item am-item-last"
              rules={[
                ({ getFieldValue }) => ({
                  validator(_, value) {
                    const newPwd = getFieldValue('newPassword')
                    if (!value) {
                      return newPwd
                        ? Promise.reject(new Error('请再次输入新密码'))
                        : Promise.resolve()
                    }
                    return value === newPwd
                      ? Promise.resolve()
                      : Promise.reject(new Error('两次输入的新密码不一致'))
                  }
                })
              ]}
            >
              <Input.Password
                placeholder="再次输入新密码"
                maxLength={32}
                autoComplete="new-password"
              />
            </Form.Item>

            {isPasswordFilled && (
              <div className="am-pwd-tip">本次将同时修改密码，保存后需使用新密码重新登录。</div>
            )}
          </div>

          <Form.Item
            label="当前密码"
            name="currentPassword"
            extra="用于确认本人操作；密码验证失败时不会保存任何修改。"
            rules={[{ required: true, message: '请输入当前密码' }]}
          >
            <Input.Password placeholder="请输入当前登录密码" autoComplete="current-password" />
          </Form.Item>

          <button type="submit" hidden />
        </Form>
      </Modal>
    </div>
  )
}
