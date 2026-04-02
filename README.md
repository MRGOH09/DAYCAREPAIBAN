# Daycare Schedule Manager

幼儿园排班管理系统 — 基于 React + Supabase，部署于 Vercel。

---

## 技术栈

- **前端**: React 19 + TypeScript + Tailwind CSS (Vite)
- **后端/数据库**: Supabase (PostgreSQL + Realtime + Auth)
- **部署**: Vercel + GitHub

---

## 一、Supabase 配置

### 1. 创建项目

前往 [supabase.com](https://supabase.com) → New Project，记下项目 URL 和 anon key。

### 2. 建立数据库结构

在 Supabase Dashboard → SQL Editor，粘贴并执行 `supabase/migrations/001_initial.sql` 的全部内容。

### 3. 开启 Google 登录

Dashboard → Authentication → Providers → Google，填入你的 Google OAuth Client ID 和 Secret。

> Google OAuth 申请：[console.cloud.google.com](https://console.cloud.google.com) → 新建凭据 → OAuth 2.0 客户端 ID
> Authorized redirect URIs 填入：`https://<你的项目ID>.supabase.co/auth/v1/callback`

---

## 二、本地开发

```bash
# 1. 安装依赖
npm install

# 2. 创建环境变量文件
cp .env.example .env.local
# 编辑 .env.local，填入 Supabase 项目的 URL 和 anon key

# 3. 启动
npm run dev
```

---

## 三、部署到 Vercel（通过 GitHub）

1. 把代码推到 GitHub 仓库
2. 前往 [vercel.com](https://vercel.com) → Import Project → 选择你的 GitHub 仓库
3. 在 Vercel 的 **Environment Variables** 设置中添加：
   - `VITE_SUPABASE_URL` = 你的 Supabase 项目 URL
   - `VITE_SUPABASE_ANON_KEY` = 你的 Supabase anon key
4. 点击 Deploy，完成后 Vercel 会给你一个网址（如 `https://xxx.vercel.app`）

> 部署完成后，记得回到 Supabase → Authentication → URL Configuration，把 Vercel 的网址加入 **Site URL** 和 **Redirect URLs**。

---

## 四、权限说明

| 角色 | 查看排班 | 修改排班 | 查看日志 |
|------|---------|---------|---------|
| Admin | ✅ | ✅ | ✅ |
| 教书老师 / Daycare老师 / 助理 / 助教 | ✅ | ❌ | ❌ |

> `mrgoh09@gmail.com` 登录后自动为 Admin。其他用户首次登录默认角色为「助理」，可由 Admin 在 Supabase Dashboard 的 `users` 表中修改角色。
