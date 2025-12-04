# 期末备考网站 - 迭代开发指南

## 项目架构概述

### 技术栈
- **前端框架**: Vue.js 3 (Composition API)
- **样式框架**: Tailwind CSS
- **动画库**: Anime.js
- **图表库**: ECharts.js
- **数据存储**: localStorage (本地存储)
- **字体**: Noto Sans SC / Noto Serif SC

### 文件结构
```
/
├── index.html          # 主页面
├── main.js            # Vue.js 核心逻辑
├── animation.js       # 动画配置
├── test-data.js       # 测试数据生成器
├── design.md          # 设计规范
├── interaction.md     # 交互设计文档
├── outline.md         # 项目大纲
└── resources/         # 资源文件夹
    ├── hero-bg.jpg    # 背景图
    └── study-icon.png # 图标
```

## 迭代开发建议

### 第一阶段：功能增强 (建议优先)

#### 1. 数据持久化升级
```javascript
// 当前：localStorage
// 建议：添加数据导出/导入功能
const DataManager = {
    exportData: () => {
        const data = localStorage.getItem('exams');
        const blob = new Blob([data], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `exams-backup-${new Date().toISOString().split('T')[0]}.json`;
        a.click();
    },
    
    importData: (file) => {
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = JSON.parse(e.target.result);
                localStorage.setItem('exams', JSON.stringify(data));
                location.reload();
            } catch (error) {
                alert('导入失败：文件格式错误');
            }
        };
        reader.readAsText(file);
    }
};
```

#### 2. 添加考试类型分类
```javascript
// 在表单中添加考试类型选择
const examTypes = ['期中考试', '期末考试', '月考', '模拟考试', '补考'];

// 在考试卡片中显示类型标签
<div class="exam-type-badge" :class="getTypeClass(exam.type)">
    {{ exam.type }}
</div>
```

#### 3. 增加复习计划功能
```javascript
const StudyPlanManager = {
    createPlan: (examId, milestones) => {
        // 为每个考试创建复习里程碑
        return {
            examId,
            milestones: milestones.map((milestone, index) => ({
                id: Date.now() + index,
                title: milestone,
                completed: false,
                dueDate: calculateMilestoneDate(examId, index, milestones.length)
            }))
        };
    }
};
```

### 第二阶段：用户体验优化

#### 1. 添加主题切换功能
```javascript
const ThemeManager = {
    themes: {
        light: {
            primary: '#2563eb',
            background: '#ffffff',
            surface: '#f8fafc'
        },
        dark: {
            primary: '#3b82f6',
            background: '#1f2937',
            surface: '#374151'
        },
        academic: {
            primary: '#7c3aed',
            background: '#faf5ff',
            surface: '#f3e8ff'
        }
    },
    
    switchTheme: (themeName) => {
        const theme = ThemeManager.themes[themeName];
        Object.keys(theme).forEach(key => {
            document.documentElement.style.setProperty(`--${key}`, theme[key]);
        });
        localStorage.setItem('theme', themeName);
    }
};
```

#### 2. 增加提醒通知功能
```javascript
const NotificationManager = {
    requestPermission: async () => {
        if ('Notification' in window) {
            const permission = await Notification.requestPermission();
            return permission === 'granted';
        }
        return false;
    },
    
    scheduleNotification: (exam, hoursBefore = 24) => {
        const examTime = new Date(`${exam.date}T${exam.time}`);
        const notifyTime = new Date(examTime.getTime() - hoursBefore * 60 * 60 * 1000);
        
        if (notifyTime > new Date()) {
            setTimeout(() => {
                new Notification(`考试提醒`, {
                    body: `${exam.subject}考试将在${hoursBefore}小时后开始`,
                    icon: '/resources/study-icon.png'
                });
            }, notifyTime.getTime() - Date.now());
        }
    }
};
```

### 第三阶段：高级功能扩展

#### 1. 添加成绩管理
```javascript
const GradeManager = {
    addGrade: (examId, score, maxScore = 100) => {
        const exam = exams.value.find(e => e.id === examId);
        if (exam) {
            exam.grade = {
                score,
                maxScore,
                percentage: (score / maxScore * 100).toFixed(1),
                letterGrade: calculateLetterGrade(score / maxScore * 100)
            };
            saveExams();
        }
    }
};
```

#### 2. 增加学习资料管理
```javascript
const ResourceManager = {
    addResource: (examId, resource) => {
        const exam = exams.value.find(e => e.id === examId);
        if (exam) {
            if (!exam.resources) exam.resources = [];
            exam.resources.push({
                id: Date.now(),
                type: resource.type, // 'file', 'link', 'note'
                title: resource.title,
                content: resource.content,
                uploadedAt: new Date().toISOString()
            });
            saveExams();
        }
    }
};
```

#### 3. 统计分析功能
```javascript
const AnalyticsManager = {
    generateReport: () => {
        const totalExams = exams.value.length;
        const completedExams = exams.value.filter(e => e.grade).length;
        const averageScore = exams.value
            .filter(e => e.grade)
            .reduce((sum, e) => sum + parseFloat(e.grade.percentage), 0) / completedExams;
        
        return {
            totalExams,
            completedExams,
            averageScore: averageScore.toFixed(1),
            completionRate: (completedExams / totalExams * 100).toFixed(1)
        };
    }
};
```

## 代码维护最佳实践

### 1. 组件化重构
建议将大型功能拆分为独立组件：

```javascript
// ExamCard.vue
const ExamCard = {
    props: ['exam', 'index'],
    template: `
        <div class="exam-card">
            <!-- 考试卡片内容 -->
        </div>
    `,
    methods: {
        getCountdown() { /* ... */ },
        getProgress() { /* ... */ }
    }
};

// CalendarView.vue
const CalendarView = {
    props: ['exams', 'currentMonth', 'currentYear'],
    template: `
        <div class="calendar-view">
            <!-- 日历视图内容 -->
        </div>
    `
};
```

### 2. 状态管理优化
```javascript
// 使用 Pinia 进行状态管理
import { defineStore } from 'pinia';

export const useExamStore = defineStore('exam', {
    state: () => ({
        exams: [],
        currentView: 'list',
        selectedDate: null
    }),
    
    getters: {
        sortedExams: (state) => {
            return [...state.exams].sort((a, b) => new Date(a.date) - new Date(b.date));
        },
        upcomingExams: (state) => {
            const now = new Date();
            return state.exams.filter(exam => new Date(exam.date) > now);
        }
    },
    
    actions: {
        addExam(exam) {
            this.exams.push({
                id: Date.now().toString(),
                ...exam
            });
            this.saveToStorage();
        },
        
        removeExam(id) {
            this.exams = this.exams.filter(exam => exam.id !== id);
            this.saveToStorage();
        },
        
        saveToStorage() {
            localStorage.setItem('exams', JSON.stringify(this.exams));
        }
    }
});
```

### 3. 性能优化建议

#### 虚拟滚动优化
```javascript
// 当考试数量很多时，使用虚拟滚动
const VirtualList = {
    props: ['items', 'itemHeight'],
    template: `
        <div class="virtual-list" @scroll="onScroll">
            <div class="virtual-spacer" :style="{ height: totalHeight + 'px' }">
                <div class="virtual-items" :style="{ transform: 'translateY(' + offset + 'px' }">
                    <div v-for="item in visibleItems" :key="item.id" :style="{ height: itemHeight + 'px' }">
                        <slot :item="item"></slot>
                    </div>
                </div>
            </div>
        </div>
    `,
    
    computed: {
        totalHeight() {
            return this.items.length * this.itemHeight;
        },
        visibleItems() {
            const start = Math.floor(this.offset / this.itemHeight);
            const end = start + Math.ceil(this.containerHeight / this.itemHeight);
            return this.items.slice(start, end);
        }
    }
};
```

#### 懒加载实现
```javascript
// 图片懒加载
const LazyImage = {
    props: ['src', 'alt'],
    template: `
        <img 
            :src="loaded ? src : placeholder" 
            :alt="alt"
            @load="onLoad"
            loading="lazy"
        >
    `,
    
    data() {
        return {
            loaded: false,
            placeholder: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMSIgaGVpZ2h0PSIxIiB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciPjxyZWN0IHdpZHRoPSIxMDAlIiBoZWlnaHQ9IjEwMCUiIGZpbGw9IiNkZGQiLz48L3N2Zz4='
        };
    },
    
    methods: {
        onLoad() {
            this.loaded = true;
        }
    }
};
```

## 部署和版本管理

### 1. 版本控制
```bash
# 初始化Git仓库
git init
git add .
git commit -m "Initial commit: 期末备考助手 v1.0"

# 创建开发分支
git checkout -b feature/grade-management
git checkout -b feature/theme-system
git checkout -b feature/notification-system
```

### 2. 自动化部署
```yaml
# .github/workflows/deploy.yml
name: Deploy to GitHub Pages
on:
  push:
    branches: [ main ]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - name: Setup Node.js
        uses: actions/setup-node@v2
        with:
          node-version: '16'
      - name: Install dependencies
        run: npm install
      - name: Build
        run: npm run build
      - name: Deploy
        uses: peaceiris/actions-gh-pages@v3
        with:
          github_token: ${{ secrets.GITHUB_TOKEN }}
          publish_dir: ./dist
```

### 3. 测试策略
```javascript
// 单元测试示例
import { test, expect } from 'vitest';
import { getCountdown, getProgress } from './utils';

test('计算倒计时', () => {
    const exam = {
        date: '2024-12-31',
        time: '10:00'
    };
    const countdown = getCountdown(exam);
    expect(countdown.days).toBeGreaterThan(0);
});

test('计算进度', () => {
    const exam = {
        date: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
    };
    const progress = getProgress(exam);
    expect(progress).toBe(50);
});
```

## 总结

这个迭代指南为你提供了完整的扩展路径：

1. **短期目标**：添加数据导入导出、考试分类、复习计划
2. **中期目标**：主题切换、消息通知、成绩管理
3. **长期目标**：学习资料管理、统计分析、数据可视化

每次迭代都建议：
- 创建功能分支进行开发
- 添加相应的测试用例
- 更新文档和示例数据
- 进行充分的用户测试

这样的迭代策略能确保你的网站持续改进，同时保持代码质量和用户体验。