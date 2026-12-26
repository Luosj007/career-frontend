import { useEffect, useState, type SyntheticEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { App as AntdApp, Button, Checkbox, Form, Input } from 'antd'
import { login } from '../api/auth'
import type { LoginParams } from '../api/types'
import loginBg from '../assets/images/login-bg.png'
import { REMEMBER_KEY } from '../utils/constant'
import './index.less'

/**
 * 登录页。
 *
 * 学生和管理员共用同一个入口——账号密码是同一张 user 表，
 * 后端校验通过后返回 role，前端据此决定进学生端还是管理端。
 *
 * 布局：左侧整幅深色视觉图（满高），右侧白底登录表单，铺满整个视口。
 * 换图：替换 src/assets/images/login-bg.png 即可（走 Vite 打包，带 hash）；
 * 没有图片时显示内置的深青网格底，不会出现破图。
 */
export default function Login() {
  const [isLoading, setIsLoading] = useState(false)
  const [isRemember, setIsRemember] = useState(true)
  const [form] = Form.useForm<LoginParams>()
  const navigate = useNavigate()
  const { message } = AntdApp.useApp()

  // 进页面时，若上次勾了「记住密码」，把用户名填回去
  useEffect(() => {
    const saved = localStorage.getItem(REMEMBER_KEY)
    if (saved) {
      setIsRemember(true)
      form.setFieldsValue({ username: saved })
    }
  }, [form])

  /** 图片加载成功后标记，用来关掉纯 CSS 的兜底装饰 */
  const [isImgLoaded, setIsImgLoaded] = useState(false)

  /** 图片没放或加载失败时隐藏，露出下层渐变兜底 */
  const hideBrokenImg = (e: SyntheticEvent<HTMLImageElement>) => {
    e.currentTarget.style.display = 'none'
    setIsImgLoaded(false)
  }

  const onFinish = async (values: LoginParams) => {
    setIsLoading(true)
    try {
      const data = await login(values)
      localStorage.setItem('token', data.token)
      localStorage.setItem('user', JSON.stringify(data))

      if (isRemember) {
        localStorage.setItem(REMEMBER_KEY, values.username)
      } else {
        localStorage.removeItem(REMEMBER_KEY)
      }

      message.success(`欢迎回来，${data.username}`)

      // 按角色分流：管理员进管理后台（数据总览），学生进首页
      navigate(data.role === 'ADMIN' ? '/admin' : '/', { replace: true })
    } catch {
      // 错误提示由 request.ts 的拦截器统一弹出，这里不重复处理
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="login-page">
      {/* 左：整幅视觉图 */}
      <div className={`login-visual${isImgLoaded ? ' has-img' : ''}`}>
        <img
          className="login-visual-img"
          src={loginBg}
          alt=""
          onLoad={() => setIsImgLoaded(true)}
          onError={hideBrokenImg}
        />
        <div className="login-visual-mask" />
        <div className="login-visual-grid" />
        <div className="login-visual-streaks" />

        {/* 没有图片时用的科技感结构：核心光球 + 三圈光环 + 星点 */}
        <div className="login-visual-core" />
        <div className="login-visual-ring login-visual-ring-1" />
        <div className="login-visual-ring login-visual-ring-2" />
        <div className="login-visual-ring login-visual-ring-3" />
        <div className="login-visual-dots" />

        {/* 左上角品牌标识 */}
        <div className="login-logo">
          <svg className="login-logo-mark" viewBox="0 0 28 28" fill="none" aria-hidden="true">
            <path
              d="M3.5 22.5 L10 14.5 L15.8 18 L24.5 5.5"
              stroke="#fff"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="24.5" cy="5.5" r="2.6" fill="#fff" />
          </svg>
          <div className="login-logo-text">
            <div className="login-logo-name">职径</div>
            <div className="login-logo-en">CAREER GUIDE</div>
          </div>
        </div>
      </div>

      {/* 右：登录表单 */}
      <div className="login-panel">
        <div className="login-form">
          <div className="login-title">登录</div>
          <div className="login-subtitle">欢迎使用职径 · 就业指导系统</div>

          <Form form={form} onFinish={onFinish} requiredMark={false} className="login-form-body">
            <div className="login-field">
              <label className="login-label">用户名</label>
              <Form.Item
                name="username"
                rules={[{ required: true, message: '请输入用户名' }]}
              >
                <Input placeholder="请输入用户名" autoComplete="username" size="large" />
              </Form.Item>
            </div>

            <div className="login-field">
              <label className="login-label">密码</label>
              <Form.Item name="password" rules={[{ required: true, message: '请输入密码' }]}>
                <Input.Password
                  placeholder="请输入密码"
                  autoComplete="current-password"
                  size="large"
                />
              </Form.Item>
            </div>

            <div className="login-options">
              <Checkbox
                checked={isRemember}
                onChange={(e) => setIsRemember(e.target.checked)}
                className="login-isRemember"
              >
                记住密码
              </Checkbox>
            </div>

            <Button
              type="primary"
              htmlType="submit"
              block
              loading={isLoading}
              className="login-submit"
            >
              登 录
            </Button>
          </Form>
        </div>
      </div>
    </div>
  )
}
