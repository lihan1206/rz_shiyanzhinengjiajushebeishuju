# 势炎智能家居设备数据汇聚与远程控制平台

## 🛠 技术栈
- Frontend: Vue 3 + Vite + Element Plus + Pinia + ECharts
- Backend: Node.js + Express + Prisma + Zod + JWT
- Database: PostgreSQL 15

## 🚀 启动指南
1. 确保 Docker Desktop 已启动。
2. 在根目录执行：`docker compose up --build`
3. 等待三个容器全部启动完成后，再访问前端页面。

## 🔗 服务地址
- Frontend: [http://localhost:23101](http://localhost:23101)
- Backend 健康检查: [http://localhost:8000/health](http://localhost:8000/health)
- Database: `localhost:25432`（user: `smart_home` / pass: `smart_home_123` / db: `smart_home`）

## 🧪 测试账号
- 管理账号: `admin@example.com` / `123456`

## 功能说明
- 支持邮箱注册、登录和多用户设备隔离。
- 支持设备新增、编辑、删除、远程控制、心跳上报和数据写入。
- 首页展示设备汇总、环境趋势和最近控制记录。
- 首次启动会自动写入初始化数据，页面打开后即可看到真实设备数据。
