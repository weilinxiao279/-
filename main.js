// 期末备考助手 - Vue.js 应用
const { createApp, ref, computed, onMounted, onUnmounted, watch, nextTick } = Vue;

createApp({
    setup() {
        // 响应式数据
        const exams = ref([]);
        const currentView = ref('list');
        const showAddModal = ref(false);
        const showEditModal = ref(false);
        const editingExam = ref(null);
        const selectedDate = ref(null);
        const currentMonth = ref(new Date().getMonth() + 1);
        const currentYear = ref(new Date().getFullYear());
        
        // 表单数据
        const form = ref({
            subject: '',
            date: '',
            time: '',
            notes: '',
            type: 'exam' // 'exam' 表示考试，'assignment' 表示作业
        });
        
        // 计时器
        let countdownInterval = null;
        
        // 星期名称
        const weekDays = ['日', '一', '二', '三', '四', '五', '六'];
        
        // 计算属性
        const sortedExams = computed(() => {
            return [...exams.value].sort((a, b) => new Date(a.date) - new Date(b.date));
        });
        
        const upcomingExams = computed(() => {
            const now = new Date();
            return sortedExams.value.filter(exam => new Date(exam.date) > now);
        });
        
        const urgentExams = computed(() => {
            const now = new Date();
            const threeDaysLater = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);
            return upcomingExams.value.filter(exam => {
                const examDate = new Date(exam.date);
                return examDate <= threeDaysLater;
            });
        });
        
        const thisWeekExams = computed(() => {
            const now = new Date();
            const oneWeekLater = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
            return upcomingExams.value.filter(exam => {
                const examDate = new Date(exam.date);
                return examDate <= oneWeekLater;
            });
        });
        
        const calendarDays = computed(() => {
            const year = currentYear.value;
            const month = currentMonth.value - 1;
            const firstDay = new Date(year, month, 1);
            const lastDay = new Date(year, month + 1, 0);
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
        
        // 方法
        const loadExams = () => {
            try {
                const saved = localStorage.getItem('exams');
                if (saved) {
                    exams.value = JSON.parse(saved);
                }
            } catch (error) {
                console.error('加载考试数据失败:', error);
                exams.value = [];
            }
        };
        
        const saveExams = () => {
            try {
                localStorage.setItem('exams', JSON.stringify(exams.value));
            } catch (error) {
                console.error('保存考试数据失败:', error);
            }
        };
        
        const formatDate = (dateString) => {
            const date = new Date(dateString);
            const year = date.getFullYear();
            const month = String(date.getMonth() + 1).padStart(2, '0');
            const day = String(date.getDate()).padStart(2, '0');
            const weekdays = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
            const weekday = weekdays[date.getDay()];
            return `${year}-${month}-${day} ${weekday}`;
        };
        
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
        
        const getCountdownClass = (exam) => {
            const countdown = getCountdown(exam);
            if (countdown.isOverdue) return 'bg-red-100 text-red-800';
            if (countdown.days < 1) return 'bg-red-100 text-red-800';
            if (countdown.days < 3) return 'bg-orange-100 text-orange-800';
            if (countdown.days < 7) return 'bg-yellow-100 text-yellow-800';
            return 'bg-green-100 text-green-800';
        };
        
        const getCountdownStatus = (exam) => {
            const countdown = getCountdown(exam);
            if (countdown.isOverdue) return '已结束';
            if (countdown.days < 1) return '紧急';
            if (countdown.days < 3) return '较急';
            if (countdown.days < 7) return '临近';
            return '充足';
        };
        
        const getProgress = (exam) => {
            const now = new Date();
            const examDate = new Date(exam.date);
            
            // 假设备考周期为30天
            const totalDays = 30;
            const remainingDays = Math.ceil((examDate - now) / (1000 * 60 * 60 * 24));
            const progress = Math.max(0, Math.min(100, ((totalDays - remainingDays) / totalDays) * 100));
            
            return Math.round(progress);
        };
        
        const isToday = (date) => {
            const today = new Date();
            return date.toDateString() === today.toDateString();
        };
        
        const isCurrentMonth = (date) => {
            return date.getMonth() + 1 === currentMonth.value && date.getFullYear() === currentYear.value;
        };
        
        const hasExamOnDate = (date) => {
            const dateString = date.toISOString().split('T')[0];
            return exams.value.some(exam => exam.date === dateString);
        };
        
        const getExamsForDate = (date) => {
            const dateString = date.toISOString().split('T')[0];
            return exams.value.filter(exam => exam.date === dateString);
        };
        
        const selectDate = (date) => {
            selectedDate.value = date;
        };
        
        const previousMonth = () => {
            if (currentMonth.value === 1) {
                currentMonth.value = 12;
                currentYear.value--;
            } else {
                currentMonth.value--;
            }
        };
        
        const nextMonth = () => {
            if (currentMonth.value === 12) {
                currentMonth.value = 1;
                currentYear.value++;
            } else {
                currentMonth.value++;
            }
        };
        
        const openAddModal = () => {
            resetForm();
            showAddModal.value = true;
        };
        
        const editExam = (exam) => {
            editingExam.value = exam;
            form.value = {
                subject: exam.subject,
                date: exam.date,
                time: exam.time,
                notes: exam.notes || '',
                type: exam.type || 'exam' // 默认为考试
            };
            showEditModal.value = true;
        };
        
        const deleteExam = (exam) => {
            if (confirm(`确定要删除"${exam.subject}"的考试安排吗？`)) {
                exams.value = exams.value.filter(e => e.id !== exam.id);
                saveExams();
                showNotification('考试已删除', 'success');
            }
        };
        
        const saveExam = () => {
            if (!form.value.subject || !form.value.date || !form.value.time) {
                showNotification('请填写完整信息', 'error');
                return;
            }
            
            if (showEditModal.value && editingExam.value) {
                // 编辑现有考试/作业
                const index = exams.value.findIndex(e => e.id === editingExam.value.id);
                if (index !== -1) {
                    exams.value[index] = {
                        ...editingExam.value,
                        ...form.value
                    };
                }
                showNotification(form.value.type === 'exam' ? '考试信息已更新' : '作业信息已更新', 'success');
            } else {
                // 添加新考试/作业
                const newItem = {
                    id: Date.now().toString(),
                    ...form.value
                };
                exams.value.push(newItem);
                showNotification(form.value.type === 'exam' ? '考试已添加' : '作业已添加', 'success');
            }
            
            saveExams();
            closeModal();
        };
        
        const closeModal = () => {
            showAddModal.value = false;
            showEditModal.value = false;
            editingExam.value = null;
            resetForm();
        };
        
        const resetForm = () => {
            form.value = {
                subject: '',
                date: '',
                time: '',
                notes: '',
                type: 'exam' // 默认值为考试
            };
        };
        
        const showNotification = (message, type = 'info') => {
            // 简单的通知实现
            const notification = document.createElement('div');
            notification.className = `fixed top-4 right-4 z-50 px-4 py-2 rounded-lg text-white font-medium ${
                type === 'success' ? 'bg-green-500' : 
                type === 'error' ? 'bg-red-500' : 'bg-blue-500'
            }`;
            notification.textContent = message;
            document.body.appendChild(notification);
            
            // 动画显示
            anime({
                targets: notification,
                translateX: [300, 0],
                opacity: [0, 1],
                duration: 300,
                easing: 'easeOutQuart'
            });
            
            // 3秒后移除
            setTimeout(() => {
                anime({
                    targets: notification,
                    translateX: 300,
                    opacity: 0,
                    duration: 300,
                    easing: 'easeInQuart',
                    complete: () => {
                        document.body.removeChild(notification);
                    }
                });
            }, 3000);
        };
        
        const initProgressChart = () => {
            const chartDom = document.getElementById('progressChart');
            if (!chartDom) return;
            
            const myChart = echarts.init(chartDom);
            const option = {
                series: [{
                    type: 'pie',
                    radius: ['60%', '80%'],
                    center: ['50%', '50%'],
                    data: [
                        { value: upcomingExams.value.length, name: '待考', itemStyle: { color: '#2563eb' } },
                        { value: exams.value.length - upcomingExams.value.length, name: '已考', itemStyle: { color: '#e5e7eb' } }
                    ],
                    label: {
                        show: false
                    },
                    emphasis: {
                        disabled: true
                    }
                }],
                graphic: {
                    type: 'text',
                    left: 'center',
                    top: 'center',
                    style: {
                        text: exams.value.length.toString(),
                        fontSize: 24,
                        fontWeight: 'bold',
                        fill: '#374151'
                    }
                }
            };
            
            myChart.setOption(option);
        };
        
        const startCountdown = () => {
            countdownInterval = setInterval(() => {
                // 触发响应式更新
                exams.value = [...exams.value];
            }, 1000);
        };
        
        const stopCountdown = () => {
            if (countdownInterval) {
                clearInterval(countdownInterval);
                countdownInterval = null;
            }
        };
        
        const initAnimations = () => {
            // 页面加载动画
            anime({
                targets: '.exam-card',
                translateY: [50, 0],
                opacity: [0, 1],
                delay: anime.stagger(100),
                duration: 600,
                easing: 'easeOutQuart'
            });
            
            // 倒计时数字动画
            setInterval(() => {
                const digits = document.querySelectorAll('.countdown-digit');
                digits.forEach(digit => {
                    anime({
                        targets: digit,
                        scale: [1, 1.05, 1],
                        duration: 200,
                        easing: 'easeInOutQuad'
                    });
                });
            }, 1000);
        };
        
        // 生命周期
        onMounted(() => {
            loadExams();
            startCountdown();
            
            // 延迟初始化图表和动画
            nextTick(() => {
                setTimeout(() => {
                    initProgressChart();
                    initAnimations();
                }, 500);
            });
            
            // 每分钟更新一次图表
            setInterval(() => {
                initProgressChart();
            }, 60000);
        });
        
        onUnmounted(() => {
            stopCountdown();
        });
        
        // 监听数据变化
        watch(exams, () => {
            saveExams();
            nextTick(() => {
                initProgressChart();
            });
        }, { deep: true });
        
        // 返回给模板使用
        return {
            exams,
            currentView,
            showAddModal,
            showEditModal,
            editingExam,
            selectedDate,
            currentMonth,
            currentYear,
            form,
            weekDays,
            sortedExams,
            upcomingExams,
            urgentExams,
            thisWeekExams,
            calendarDays,
            formatDate,
            getCountdown,
            getCountdownClass,
            getCountdownStatus,
            getProgress,
            isToday,
            isCurrentMonth,
            hasExamOnDate,
            getExamsForDate,
            selectDate,
            previousMonth,
            nextMonth,
            openAddModal,
            editExam,
            deleteExam,
            saveExam,
            closeModal,
            showNotification
        };
    }
}).mount('#app');