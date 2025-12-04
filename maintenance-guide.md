# 期末备考网站 - 维护开发手册

## 快速开始

### 环境要求
- 现代浏览器（Chrome 80+, Firefox 75+, Safari 13+）
- 本地HTTP服务器（用于开发测试）
- 文本编辑器（推荐VS Code）

### 本地开发
```bash
# 1. 进入项目目录
cd /mnt/okcomputer/output

# 2. 启动本地服务器
python -m http.server 8000

# 3. 访问网站
http://localhost:8000
```

## 代码结构详解

### 核心文件

#### `index.html` - 主页面结构
- **导航栏**: 网站标题、添加按钮、视图切换
- **英雄区域**: 背景图片、统计信息、激励文案
- **主要内容**: 考试列表/日历视图切换
- **侧边栏**: 统计面板、即将到来的考试
- **模态框**: 添加/编辑考试表单

#### `main.js` - Vue.js 应用逻辑
- **数据管理**: exams数组、视图状态、表单数据
- **计算属性**: 排序、筛选、统计计算
- **方法函数**: CRUD操作、日期处理、倒计时计算
- **生命周期**: 页面加载、定时器管理

#### `animation.js` - 动画效果配置
- **页面动画**: 加载、滚动、悬停效果
- **交互反馈**: 按钮波纹、卡片动效
- **工具函数**: 数字动画、打字机效果

### 关键功能实现

#### 1. 数据存储和读取
```javascript
// 保存数据
const saveExams = () => {
    localStorage.setItem('exams', JSON.stringify(exams.value));
};

// 读取数据
const loadExams = () => {
    const saved = localStorage.getItem('exams');
    if (saved) {
        exams.value = JSON.parse(saved);
    }
};
```

#### 2. 倒计时计算
```javascript
const getCountdown = (exam) => {
    const now = new Date();
    const examDate = new Date(`${exam.date}T${exam.time}`);
    const diff = examDate - now;
    
    if (diff <= 0) {
        return { days: 0, hours: 0, minutes: 0, seconds: 0, isOverdue: true };
    }
    
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((diff % (1000 * 60)) / 1000);
    
    return { days, hours, minutes, seconds, isOverdue: false };
};
```

#### 3. 日历生成
```javascript
const calendarDays = computed(() => {
    const year = currentYear.value;
    const month = currentMonth.value - 1;
    const firstDay = new Date(year, month, 1);
    const startDate = new Date(firstDay);
    startDate.setDate(startDate.getDate() - firstDay.getDay());
    
    const days = [];
    for (let i = 0; i < 42; i++) {
        const date = new Date(startDate);
        date.setDate(startDate.getDate() + i);
        days.push(date);
    }
    return days;
});
```

## 常见问题解决

### 1. 数据不显示
- **检查**: 浏览器控制台是否有错误信息
- **解决**: 清除localStorage后刷新页面
```javascript
localStorage.clear();
location.reload();
```

### 2. 倒计时不更新
- **检查**: 定时器是否正常启动
- **解决**: 检查startCountdown函数是否被调用

### 3. 动画效果异常
- **检查**: 元素选择器是否正确
- **解决**: 确保DOM元素已渲染后再执行动画

### 4. 移动端显示问题
- **检查**: 响应式断点设置
- **解决**: 调整Tailwind CSS的响应式类

## 性能优化建议

### 1. 大数据量优化
```javascript
// 虚拟滚动实现
const VirtualList = {
    props: ['items', 'itemHeight'],
    computed: {
        visibleItems() {
            const start = Math.floor(this.scrollTop / this.itemHeight);
            const end = start + Math.ceil(this.containerHeight / this.itemHeight);
            return this.items.slice(start, end);
        }
    }
};
```

### 2. 图片优化
```javascript
// 懒加载图片
const lazyImages = document.querySelectorAll('img[data-src]');
const imageObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            const img = entry.target;
            img.src = img.dataset.src;
            imageObserver.unobserve(img);
        }
    });
});

lazyImages.forEach(img => imageObserver.observe(img));
```

### 3. 内存管理
```javascript
// 及时清理定时器
onUnmounted(() => {
    if (countdownInterval) {
        clearInterval(countdownInterval);
    }
});
```

## 扩展功能开发

### 1. 添加新功能模块
```javascript
// 1. 在data中添加新状态
const newFeature = ref(false);

// 2. 添加相关方法
const toggleNewFeature = () => {
    newFeature.value = !newFeature.value;
};

// 3. 在模板中添加UI元素
<button @click="toggleNewFeature">新功能</button>
<div v-if="newFeature">新功能内容</div>
```

### 2. 修改现有功能
```javascript
// 1. 找到相关函数
const getCountdown = (exam) => {
    // 原有逻辑
};

// 2. 添加新逻辑
const getCountdown = (exam) => {
    // 原有逻辑
    // + 新增逻辑
    if (countdown.days < 1) {
        // 紧急提醒
    }
};
```

### 3. 样式定制
```css
/* 在index.html的<style>标签中添加 */
.custom-style {
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    border-radius: 12px;
    box-shadow: 0 8px 32px rgba(0,0,0,0.1);
}
```

## 测试和调试

### 1. 单元测试
```javascript
// 测试倒计时函数
const testGetCountdown = () => {
    const exam = {
        date: '2024-12-31',
        time: '10:00'
    };
    const result = getCountdown(exam);
    console.assert(result.days > 0, '倒计时应该返回正数天数');
};

// 运行测试
testGetCountdown();
```

### 2. 集成测试
```javascript
// 测试完整的CRUD流程
const testCRUD = () => {
    // 添加考试
    const newExam = {
        subject: '测试科目',
        date: '2024-12-31',
        time: '10:00'
    };
    
    exams.value.push(newExam);
    saveExams();
    
    // 验证数据已保存
    const saved = localStorage.getItem('exams');
    console.assert(saved.includes('测试科目'), '数据应该被保存');
};
```

### 3. 性能测试
```javascript
// 测试大数据量性能
const performanceTest = () => {
    const startTime = performance.now();
    
    // 生成1000个考试数据
    for (let i = 0; i < 1000; i++) {
        exams.value.push({
            id: i,
            subject: `考试科目${i}`,
            date: '2024-12-31',
            time: '10:00'
        });
    }
    
    const endTime = performance.now();
    console.log(`处理1000条数据耗时: ${endTime - startTime}ms`);
};
```

## 部署和发布

### 1. 静态部署
```bash
# 1. 压缩文件
tar -czf exam-helper.tar.gz index.html main.js animation.js resources/

# 2. 上传到服务器
scp exam-helper.tar.gz user@server:/var/www/html/

# 3. 解压并设置权限
ssh user@server 'cd /var/www/html && tar -xzf exam-helper.tar.gz && chmod -R 755 .'
```

### 2. CDN加速
```html
<!-- 使用CDN加速第三方库 -->
<script src="https://cdn.jsdelivr.net/npm/vue@3/dist/vue.global.min.js"></script>
<script src="https://cdn.tailwindcss.com"></script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/animejs/3.2.1/anime.min.js"></script>
```

### 3. 监控和分析
```javascript
// 添加用户行为追踪
const trackUserAction = (action, data) => {
    if (window.gtag) {
        gtag('event', action, data);
    }
};

// 使用示例
trackUserAction('add_exam', {
    subject: form.value.subject,
    date: form.value.date
});
```

## 总结

这个维护手册为你提供了：

1. **快速开发指南**: 从环境搭建到功能实现
2. **问题解决方案**: 常见问题的排查和修复
3. **性能优化技巧**: 提升用户体验的方法
4. **测试和调试**: 确保代码质量
5. **部署和监控**: 上线和维护的最佳实践

通过这套完整的文档，你可以轻松地进行二次开发和功能扩展，同时保证代码质量和用户体验。