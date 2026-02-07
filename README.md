# MIRE (MECE Insight Report Engine)

基于 PRD 搭建的咨询工作台 MVP。

## 快速开始

```bash
npm install
npm run dev
```

## 环境变量

复制 `.env.example` 并填写：

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `OPENROUTER_API_KEY`
- `APP_BASE_URL`
- `DEV_USER_ID` (仅本地调试，绕过登录)

## 数据库

执行 `/Users/lius/Code/McKinsey/mckinsey-consultant-saas/docs/schema.sql` 中的 SQL 创建表结构。

## 认证流程

- 登录页：`/login`
- 邮箱 Magic Link 回调：`/auth/callback`
- 登出接口：`POST /api/auth/sign-out`

## 导出能力

- HTML：`GET /api/projects/:id/report`
- Excel：`POST /api/projects/:id/export/excel`
- PDF：`POST /api/projects/:id/export/pdf` (基于 Playwright)

## 主要入口

- `/projects` 项目列表
- `/projects/[id]` 项目工作区
- `/reports/[slug]` 报告分享页（需配置 service role key）
