import React from 'react'
import ReactDOM from 'react-dom/client'
import { App as AntApp, ConfigProvider } from 'antd'
import zhCN from 'antd/locale/zh_CN'
import AppRouter from './router'
import { COLOR } from './utils/constant'
import './assets/css/global.less'

/**
 * 应用入口。
 *
 * ConfigProvider 提供三件事：
 *   1. 中文语言包（分页、日期、空状态等文案）
 *   2. 主题：主色取自 UI 设计稿（与 utils/constant 里的 COLOR.primary 一致）
 *   3. AntApp：让页面里能用 App.useApp() 拿到 message/modal，
 *      比静态 message.xxx() 更规范（能跟随主题，且不会在 React 18 下报警告）
 */
ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <ConfigProvider
      locale={zhCN}
      theme={{
        token: {
          colorPrimary: COLOR.primary,
          colorPrimaryHover: COLOR.primaryHover,
          colorPrimaryActive: COLOR.primaryActive,
          colorInfo: COLOR.primary,
          colorSuccess: COLOR.success,
          colorWarning: COLOR.warning,
          colorError: COLOR.danger,
          colorLink: COLOR.primary,
          colorText: COLOR.ink,
          colorTextSecondary: COLOR.ink2,
          colorBgLayout: COLOR.bg,
          colorBgElevated: COLOR.paperSurface,
          borderRadius: 9,
          fontFamily:
            '-apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif'
        }
      }}
    >
      <AntApp>
        <AppRouter />
      </AntApp>
    </ConfigProvider>
  </React.StrictMode>
)
