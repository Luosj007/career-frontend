# 职径 · 就业指导系统（前端）

基于 React + TypeScript + Vite + Less + Ant Design 的学生 / 管理员双端就业指导平台前端。
配套后端为 Spring Boot + MyBatis-Plus + MySQL + JWT，默认运行于 `http://localhost:8080`。

## 技术栈

| 依赖 | 版本 |
| --- | --- |
| React / TypeScript | 18 / 5 |
| Vite | 6 |
| Ant Design | 5 |
| React Router | 6 |
| Axios | 1.x |
| Less | 4 |

## 本地运行

环境要求：Node.js ≥ 18，后端已启动，MySQL 已导入 `career_guide` 库。

```bash
npm install
npm run dev      # http://localhost:5173
```

`/api` 请求由 `vite.config.ts` 代理到后端 8080，前端代码不写死后端地址。
登录令牌存于 `localStorage.token`，请求拦截器自动附带 `Authorization: Bearer <token>`。

## 构建与预览

```bash
npm run build    # tsc --noEmit && vite build
npm run preview
```

产物在 `dist/`。

## 测试账号

| 角色 | 账号 | 密码 |
| --- | --- | --- |
| 管理员 | admin | 123qwe |
| 学生 | lhs | 123123 |

## 主要功能

- **学生端**：首页数据概览、职业库 / 专业库 / 技能库浏览与详情、推荐提交、我的提交、个人设置（用户名 / 密码、专业偏好）
- **管理端**：数据总览、提交审核与详情、审核日志、专业 / 职业 / 技能与关联关系维护、孤儿数据补关联
