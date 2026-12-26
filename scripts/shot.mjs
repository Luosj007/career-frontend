/**
 * 带登录态的页面截图工具（本地开发辅助脚本，不参与打包）
 *
 * 前提：后端跑在 8080、前端 dev server 跑在 5173
 *
 * 用法：SHOT_PATH=<路由> node scripts/shot.mjs [输出文件] [宽] [高]
 *   node scripts/shot.mjs shot.png 1440 900              → 截首页
 *   SHOT_PATH=occupations node scripts/shot.mjs occ.png  → 截职业库
 *
 * 为什么路径走环境变量：Git Bash 会把命令行里的 "/" 转成 Windows 路径。
 *
 * 做的事：
 *   1. 用学生账号调后端登录接口拿 token
 *   2. 打开登录页，把 token 写进 localStorage
 *   3. 跳到目标路径，等数据加载完再截图
 */
import puppeteer from 'puppeteer-core'

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const BASE = 'http://localhost:5173'
const API = 'http://localhost:8080/api'

// 参数：argv[2]=输出文件  argv[3]=宽  argv[4]=高
// 路径从环境变量 SHOT_PATH 取（Git Bash 会转换命令行里的 "/"）
const rawPath = process.env.SHOT_PATH || '/'
const path = rawPath.startsWith('/') ? rawPath : `/${rawPath}`
const out = process.argv[2] || 'shot.png'
const width = Number(process.argv[3] || 1440)
const height = Number(process.argv[4] || 900)

const USER = process.env.SHOT_USER || 'lhs'
const PASS = process.env.SHOT_PASS || '123123'

const res = await fetch(`${API}/auth/login`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ username: USER, password: PASS })
})
const json = await res.json()
if (json.code !== 200) {
  console.error('登录失败:', JSON.stringify(json))
  process.exit(1)
}
const token = json.data.token

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: 'new',
  args: ['--hide-scrollbars', '--disable-gpu']
})

try {
  const page = await browser.newPage()
  await page.setViewport({ width, height, deviceScaleFactor: 1 })

  // 先落到同源页面，才能写 localStorage
  await page.goto(`${BASE}/login`, { waitUntil: 'domcontentloaded' })
  await page.evaluate((t) => {
    localStorage.setItem('token', t)
    document.documentElement.style.background = '#F5F5F5'
  }, token)

  await page.goto(`${BASE}${path}`, { waitUntil: 'domcontentloaded' })
  // dev server 有 HMR 长连接，networkidle 永远不满足，改为等实际内容出现
  await page.waitForSelector('.hero, .home-empty, .card, .ant-spin', { timeout: 15000 })
  await new Promise((r) => setTimeout(r, 1500))

  await page.screenshot({ path: out })
  console.log('已保存:', out)

  // 顺便把控制台错误带出来，方便排查
  const errors = await page.evaluate(() =>
    Array.from(document.querySelectorAll('.ant-message-error')).map((e) => e.textContent)
  )
  if (errors.length) console.log('页面提示:', errors.join(' | '))
} finally {
  await browser.close()
}
