// 测试数据生成器
const TestDataGenerator = {
    // 生成示例考试和作业数据
    generateSampleExams: () => {
        const today = new Date();
        const items = [];
        
        // 考试科目列表
        const subjects = [
            '高等数学', '线性代数', '概率论', '大学英语', '程序设计', 
            '数据结构', '计算机网络', '操作系统', '数据库原理', '软件工程',
            '计算机组成原理', '编译原理', '人工智能', '机器学习', '深度学习'
        ];
        
        // 作业题目列表
        const assignments = [
            '高等数学课后习题', '线性代数矩阵作业', '概率论统计实验', '大学英语作文', '程序设计实践',
            '数据结构算法实现', '计算机网络实验报告', '操作系统课程设计', '数据库原理作业', '软件工程文档',
            '计算机组成原理实验', '编译原理语法分析', '人工智能项目', '机器学习模型训练', '深度学习论文阅读'
        ];
        
        // 生成10个示例考试
        for (let i = 0; i < 10; i++) {
            const examDate = new Date(today);
            // 随机生成未来1-30天内的考试
            examDate.setDate(today.getDate() + Math.floor(Math.random() * 30) + 1);
            
            // 随机生成考试时间（8:00-20:00）
            const hour = Math.floor(Math.random() * 12) + 8;
            const minute = Math.floor(Math.random() * 4) * 15; // 0, 15, 30, 45
            
            items.push({
                id: `exam_${i + 1}`,
                subject: subjects[i % subjects.length],
                date: examDate.toISOString().split('T')[0],
                time: `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`,
                notes: `这是${subjects[i % subjects.length]}的期末考试，请认真准备。`,
                type: 'exam', // 考试类型
                pinned: false // 顶置状态
            });
        }
        
        // 生成10个示例作业
        for (let i = 0; i < 10; i++) {
            const assignmentDate = new Date(today);
            // 随机生成未来1-30天内的作业截止日期
            assignmentDate.setDate(today.getDate() + Math.floor(Math.random() * 30) + 1);
            
            // 随机生成截止时间（8:00-20:00）
            const hour = Math.floor(Math.random() * 12) + 8;
            const minute = Math.floor(Math.random() * 4) * 15; // 0, 15, 30, 45
            
            items.push({
                id: `assignment_${i + 1}`,
                subject: assignments[i % assignments.length],
                date: assignmentDate.toISOString().split('T')[0],
                time: `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`,
                notes: `完成${assignments[i % assignments.length]}，并提交到教学平台。`,
                type: 'assignment', // 作业类型
                pinned: false // 顶置状态
            });
        }
        
        return items;
    },
    
    // 添加测试数据到本地存储
    loadTestData: () => {
        const sampleExams = TestDataGenerator.generateSampleExams();
        localStorage.setItem('exams', JSON.stringify(sampleExams));
        console.log('测试数据已加载完成！');
        console.log(`共添加了 ${sampleExams.length} 个考试安排`);
        
        // 显示即将到期的考试
        const urgentExams = sampleExams.filter(exam => {
            const examDate = new Date(exam.date);
            const today = new Date();
            const diffDays = Math.ceil((examDate - today) / (1000 * 60 * 60 * 24));
            return diffDays <= 7 && diffDays > 0;
        });
        
        console.log('即将到期的考试（7天内）：');
        urgentExams.forEach(exam => {
            const examDate = new Date(exam.date);
            const today = new Date();
            const diffDays = Math.ceil((examDate - today) / (1000 * 60 * 60 * 24));
            console.log(`- ${exam.subject}: ${exam.date} (${diffDays}天后)`);
        });
    },
    
    // 清除所有数据
    clearAllData: () => {
        localStorage.removeItem('exams');
        console.log('所有考试数据已清除！');
    },
    
    // 显示当前数据状态
    showDataStatus: () => {
        const saved = localStorage.getItem('exams');
        if (saved) {
            const exams = JSON.parse(saved);
            console.log(`当前共有 ${exams.length} 个考试安排`);
            
            const today = new Date();
            const upcomingExams = exams.filter(exam => new Date(exam.date) > today);
            console.log(`其中 ${upcomingExams.length} 个是即将到来的考试`);
        } else {
            console.log('当前没有任何考试数据');
        }
    }
};

// 全局测试接口
window.TestDataGenerator = TestDataGenerator;

// 添加控制台快捷命令
console.log('===============================');
console.log('期末备考助手 - 测试工具');
console.log('===============================');
console.log('TestDataGenerator.loadTestData() - 加载测试数据');
console.log('TestDataGenerator.clearAllData() - 清除所有数据');
console.log('TestDataGenerator.showDataStatus() - 显示数据状态');
console.log('===============================');
