# 期末备考助手

> 智能管理考试与作业，科学规划复习进度

多用户全栈 Web 应用，支持考试/作业管理、倒计时追踪、日历视图、学期周数轴、AI 辅助 JSON 导入等功能。

![主页展示](screenshots/期末备考助手-主页展示.png)

---

## 功能一览

### 📋 考试与作业管理
- **添加/编辑/删除** 考试或作业安排
- **标记完成** 与 **顶置** 功能
- **自动按时间排序**
- **支持周次选择**：可按「第几周 星期几」快速设定日期

### ⏰ 倒计时系统
- 实时显示距考试/截止的 **天、时、分、秒**
- 紧急状态颜色标识（红/橙/黄）

### 📅 日历视图
- 月历模式，有考试的日期自动标记
- 点击日期查看当日安排

### 📊 周数轴
- 根据学期设置显示当前第几周
- 鼠标悬停显示该周考试/作业详情
- 有考试的周显示小圆点标记

### 🤖 JSON 导入（AI 辅助）
- 自然语言输入 → 系统拼接提示词 → 发给任意 AI
- AI 自动判断考试/作业类型、转换周次、生成 JSON
- **一键批量导入**

### 👤 多用户系统
- 注册/登录（JWT 认证）
- 自定义头像颜色与专业信息
- 每个用户数据独立隔离

### 📍 自定义地点
- 每个用户可自由增删考试地点
- 选择地点后自动聚焦房间号输入

---

## 技术栈

| 层级 | 技术 |
|------|------|
| 前端 | Vue 3 (Composition API) + Tailwind CSS |
| 动画 | Anime.js |
| 图表 | ECharts |
| 后端 | Python FastAPI |
| 数据库 | SQLite + SQLAlchemy |
| 认证 | JWT (pyjwt) |
| 密码 | SHA-256 + salt |

---

## 快速开始

```bash
# 1. 安装依赖
pip install fastapi uvicorn pyjwt sqlalchemy

# 2. 启动服务器
python -m uvicorn server:app --port 3000 --reload

# 3. 打开浏览器访问
http://localhost:3000
```

或直接运行 `快速启动.bat`。

---

## 截图展示

| 主页 | 主页（深色数据） |
|:---:|:---:|
| ![主页1](screenshots/期末备考助手-主页展示.png) | ![主页2](screenshots/期末备考助手-主页展示2.png) |

| 添加考试 | 周数轴设置 | JSON 导入 |
|:---:|:---:|:---:|
| ![添加考试](screenshots/期末备考助手-添加考试展示.png) | ![周数轴](screenshots/期末备考助手-自定义学期周展示.png) | ![JSON导入](screenshots/期末备考助手-Json导入展示.png) |

---

## 项目结构

```
├── server.py          # FastAPI 后端（路由 + API）
├── database.py        # SQLAlchemy 模型定义
├── auth.py            # JWT 创建/验证 + 密码加密
├── index.html         # 前端页面（Vue 3 模板）
├── main.js            # Vue 3 应用逻辑
├── api.js             # 前端 fetch 封装
├── animation.js       # 动画效果
├── test-data.js       # 测试数据工具
├── resources/         # 静态资源
├── screenshots/       # README 截图
└── 快速启动.bat       # 一键启动脚本
```

---

## API 接口

### 认证
| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/api/auth/register` | 注册 |
| POST | `/api/auth/login` | 登录 |
| GET | `/api/auth/me` | 获取当前用户 |

### 考试/作业
| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/exams` | 获取列表 |
| POST | `/api/exams` | 创建 |
| PUT | `/api/exams/{id}` | 更新 |
| DELETE | `/api/exams/{id}` | 删除 |
| PATCH | `/api/exams/{id}/toggle-completed` | 切换完成 |
| PATCH | `/api/exams/{id}/toggle-pinned` | 切换顶置 |

### 地点
| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/locations` | 获取地点列表 |
| POST | `/api/locations` | 新增地点 |
| DELETE | `/api/locations/{id}` | 删除地点 |

---

## 开发

Git 提交格式：

```
「新增：」— 新增功能
「更新：」— 功能更新/改进
「修复：」— Bug 修复
```
