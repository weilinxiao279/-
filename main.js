// 期末备考助手 - Vue.js 应用
const { createApp, ref, computed, onMounted, onUnmounted, watch, nextTick } = Vue;

createApp({
    setup() {
        // 响应式数据
        const exams = ref([]);
        const currentView = ref('list');
        const listType = ref('all');
        const showAddModal = ref(false);
        const showEditModal = ref(false);
        const showDetailModal = ref(false);
        const viewingExam = ref(null);
        const editingExam = ref(null);
        const selectedDate = ref(null);
        const currentMonth = ref(new Date().getMonth() + 1);
        const currentYear = ref(new Date().getFullYear());

        // ── 认证状态 ──
        const user = ref(JSON.parse(localStorage.getItem('user') || 'null'));
        const token = ref(localStorage.getItem('token') || '');
        const showLoginModal = ref(false);
        const loginForm = ref({ username: '', password: '', isRegister: false, avatar: 'blue', major: '' });
        const loginError = ref('');
        const isAuthenticated = computed(() => !!token.value);

        const login = async () => {
            try {
                loginError.value = '';
                if (loginForm.value.isRegister) {
                    const res = await API.register(loginForm.value.username, loginForm.value.password, loginForm.value.avatar, loginForm.value.major);
                    token.value = res.token;
                    user.value = res.user;
                } else {
                    const res = await API.login(loginForm.value.username, loginForm.value.password);
                    token.value = res.token;
                    user.value = res.user;
                }
                localStorage.setItem('token', token.value);
                localStorage.setItem('user', JSON.stringify(user.value));
                loginForm.value.password = '';
                await loadExams();
                await loadLocations();
                scrollToCurrentWeek();
            } catch (e) { loginError.value = e.message; }
        };

        const logout = () => {
            token.value = '';
            user.value = null;
            exams.value = [];
            locations.value = [];
            localStorage.removeItem('token');
            localStorage.removeItem('user');
        };

        const checkAuth = async () => {
            if (!token.value) return;
            try { const res = await API.me(); user.value = res.user; localStorage.setItem('user', JSON.stringify(res.user)); await loadExams(); await loadLocations(); scrollToCurrentWeek(); }
            catch { logout(); }
        };
        

        
        // 当前视图类型（月视图/周视图）
        const calendarViewType = ref('month'); // 'month' 或 'week'
        
        // 当前周的日期范围
        const currentWeekStart = ref(new Date());
        const currentWeekEnd = ref(new Date());
        
        // 初始化当前周范围
        const initCurrentWeek = () => {
            const today = new Date();
            const dayOfWeek = today.getDay() === 0 ? 7 : today.getDay(); // 将周日转换为7
            const start = new Date(today);
            start.setDate(today.getDate() - dayOfWeek + 1); // 设置为周一
            const end = new Date(start);
            end.setDate(start.getDate() + 6); // 设置为周日
            currentWeekStart.value = start;
            currentWeekEnd.value = end;
        };
        
        // 初始化周视图
        initCurrentWeek();
        
        // 表单数据
        const form = ref({
            subject: '',
            date: '',
            time: '',
            notes: '',
            type: 'exam', // 'exam' 表示考试，'assignment' 表示作业
            progress: 0,
            location: {
                place: '',
                room: ''
            },
            pinned: false
        });
        
        // 计时器
        let countdownInterval = null;
        
        // 星期名称
        const weekDays = ['日', '一', '二', '三', '四', '五', '六'];

        // ── 学期周数 ──
        const showWeekSettings = ref(false);
        const semesterSettings = ref(JSON.parse(localStorage.getItem('semesterSettings') || '{"startDate":"","manualWeek":0}'));

        const saveSemesterSettings = () => {
            localStorage.setItem('semesterSettings', JSON.stringify(semesterSettings.value));
            showWeekSettings.value = false;
            scrollToCurrentWeek();
        };

        const weekDateRange = computed(() => {
            const today = new Date();
            const dow = today.getDay() || 7;
            const monday = new Date(today);
            monday.setDate(today.getDate() - dow + 1);
            const sunday = new Date(monday);
            sunday.setDate(monday.getDate() + 6);
            const fmt = (d) => `${d.getMonth()+1}月${d.getDate()}日`;
            return `${fmt(monday)} - ${fmt(sunday)}`;
        });

        const currentWeekDisplay = computed(() => {
            const s = semesterSettings.value;
            if (s.manualWeek > 0) return s.manualWeek;
            if (s.startDate) {
                const start = new Date(s.startDate);
                const diff = Math.floor((new Date() - start) / (7 * 86400000)) + 1;
                return diff > 0 ? diff : 1;
            }
            return null;
        });

        const weekAxis = computed(() => {
            const cur = currentWeekDisplay.value;
            if (!cur) return [];
            // 根据开学日期或当前周反算各周日期
            const today = new Date();
            const getMon = (weekNum) => {
                if (semesterSettings.value.startDate) {
                    const d = new Date(semesterSettings.value.startDate);
                    d.setDate(d.getDate() + (weekNum - 1) * 7);
                    return d;
                }
                // 无开学日期：以当前周为基准偏移
                const dow = today.getDay() || 7;
                const thisMon = new Date(today);
                thisMon.setDate(today.getDate() - dow + 1);
                thisMon.setDate(thisMon.getDate() + (weekNum - cur) * 7);
                return thisMon;
            };
            const fmt = (d) => `${d.getMonth()+1}/${d.getDate()}`;
            const weeks = [];
            for (let i = Math.max(1, cur - 5); i <= cur + 5; i++) {
                const mon = getMon(i);
                const sun = new Date(mon);
                sun.setDate(mon.getDate() + 6);
                weeks.push({ num: i, dateRange: `${fmt(mon)}-${fmt(sun)}`, mon, sun, isCurrent: i === cur });
            }
            return weeks;
        });

        const hoveredWeek = ref(null);
        const hoverPos = ref({ left: 0, top: 0 });

        const onWeekEnter = (num, e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            hoverPos.value = { left: rect.left + rect.width / 2, top: rect.bottom + 8 };
            hoveredWeek.value = num;
        };
        const onWeekLeave = () => { hoveredWeek.value = null; };

        const scrollToCurrentWeek = () => {
            nextTick(() => {
                setTimeout(() => {
                    const cur = currentWeekDisplay.value;
                    if (!cur) return;
                    const el = document.querySelector(`[data-week="${cur}"]`);
                    if (el) el.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
                }, 100);
            });
        };

        const getWeekFromDate = (dateStr) => {
            const s = semesterSettings.value;
            if (!s.startDate && !s.manualWeek) return null;
            const date = new Date(dateStr);
            if (s.startDate) {
                const start = new Date(s.startDate);
                const diff = Math.floor((date - start) / (7 * 86400000)) + 1;
                return diff > 0 ? diff : 1;
            }
            const today = new Date();
            const dow = today.getDay() || 7;
            const thisMon = new Date(today);
            thisMon.setDate(today.getDate() - dow + 1);
            const weekDiff = Math.round((date - thisMon) / (7 * 86400000));
            return (s.manualWeek || 1) + weekDiff;
        };

        const getWeekDayName = (dateStr) => {
            const names = ['日', '一', '二', '三', '四', '五', '六'];
            return '周' + names[new Date(dateStr).getDay()];
        };
        const useWeekPicker = ref(false);
        const formWeekNum = ref(currentWeekDisplay.value || 1);
        const formWeekDay = ref(new Date().getDay() || 7);

        const getDateFromWeek = (weekNum, dayOfWeek) => {
            if (!currentWeekDisplay.value) return '';
            const today = new Date();
            const dow = today.getDay() || 7;
            const thisMon = new Date(today);
            thisMon.setDate(today.getDate() - dow + 1);
            thisMon.setDate(thisMon.getDate() + (weekNum - currentWeekDisplay.value) * 7);
            thisMon.setDate(thisMon.getDate() + (dayOfWeek - 1));
            const y = thisMon.getFullYear();
            const m = String(thisMon.getMonth() + 1).padStart(2, '0');
            const d = String(thisMon.getDate()).padStart(2, '0');
            return `${y}-${m}-${d}`;
        };

        const onWeekDayChange = () => {
            form.value.date = getDateFromWeek(formWeekNum.value, formWeekDay.value);
        };

        const getExamsForWeek = (weekNum) => {
            const wk = weekAxis.value.find(w => w.num === weekNum);
            if (!wk) return [];
            return exams.value.filter(exam => {
                const d = new Date(exam.date);
                return d >= wk.mon && d <= wk.sun;
            }).sort((a, b) => new Date(a.date) - new Date(b.date) || a.time.localeCompare(b.time));
        };
        
        // 计算属性
        const pinnedExams = computed(() => {
            // 筛选所有已顶置的项目
            return exams.value.filter(exam => exam.pinned && !exam.completed).sort((a, b) => new Date(a.date) - new Date(b.date));
        });
        
        const sortedExams = computed(() => {
            let filteredExams = [...exams.value];
            
            // 根据listType过滤
            if (listType.value === 'exam') {
                filteredExams = filteredExams.filter(item => item.type === 'exam');
            } else if (listType.value === 'homework') {
                filteredExams = filteredExams.filter(item => item.type === 'assignment');
            }
            
            // 排序：顶置项目优先，然后按日期排序
            return filteredExams.sort((a, b) => {
                // 顶置项目排在前面
                if (a.pinned && !b.pinned) return -1;
                if (!a.pinned && b.pinned) return 1;
                // 日期升序排序
                return new Date(a.date) - new Date(b.date);
            });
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
        
        // 作业相关计算属性
        // 总数量（包括已完成和未完成）
        const totalExamsAll = computed(() => {
            return exams.value.filter(item => item.type === 'exam').length;
        });
        
        const totalHomeworksAll = computed(() => {
            return exams.value.filter(item => item.type === 'assignment').length;
        });
        
        // 未完成数量
        const totalExams = computed(() => {
            return exams.value.filter(item => item.type === 'exam' && !item.completed).length;
        });
        
        const totalHomeworks = computed(() => {
            return exams.value.filter(item => item.type === 'assignment' && !item.completed).length;
        });
        
        const urgentExamsOnly = computed(() => {
            return urgentExams.value.filter(item => item.type === 'exam' && !item.completed).length;
        });
        
        const urgentHomeworksOnly = computed(() => {
            return urgentExams.value.filter(item => item.type === 'assignment' && !item.completed).length;
        });
        
        const thisWeekExams = computed(() => {
            const now = new Date();
            const oneWeekLater = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
            return upcomingExams.value.filter(exam => {
                const examDate = new Date(exam.date);
                return examDate <= oneWeekLater;
            });
        });
        
        // 计算当前月份的日历数据
        const calendarDays = computed(() => {
            const year = currentYear.value;
            const month = currentMonth.value - 1; // Vue月份是从0开始的
            const daysInMonth = new Date(year, month + 1, 0).getDate();
            const firstDay = new Date(year, month, 1).getDay();
            const calendar = [];
            
            // 添加上个月的剩余天数
            for (let i = firstDay - 1; i >= 0; i--) {
                const day = new Date(year, month, 0).getDate() - i;
                calendar.push(new Date(year, month - 1, day));
            }
            
            // 添加当前月份的天数
            for (let day = 1; day <= daysInMonth; day++) {
                calendar.push(new Date(year, month, day));
            }
            
            // 添加下个月的天数，使日历保持完整的6行
            const remaining = 42 - calendar.length;
            for (let day = 1; day <= remaining; day++) {
                calendar.push(new Date(year, month + 1, day));
            }
            
            return calendar;
        });
        
        // 计算当前周的日历数据
        const weekCalendarDays = computed(() => {
            const week = [];
            const start = new Date(currentWeekStart.value);
            
            for (let i = 0; i < 7; i++) {
                const day = new Date(start);
                day.setDate(start.getDate() + i);
                week.push(day);
            }
            
            return week;
        });
        
        // 切换视图类型（月视图/周视图）
        const toggleCalendarView = () => {
            calendarViewType.value = calendarViewType.value === 'month' ? 'week' : 'month';
        };
        
        // 导航到上一个周期（上月或上周）
        const prevPeriod = () => {
            if (calendarViewType.value === 'month') {
                currentMonth.value--;
                if (currentMonth.value < 0) {
                    currentMonth.value = 11;
                    currentYear.value--;
                }
            } else {
                currentWeekStart.value.setDate(currentWeekStart.value.getDate() - 7);
                currentWeekEnd.value.setDate(currentWeekEnd.value.getDate() - 7);
            }
        };
        
        // 导航到下一个周期（下月或下周）
        const nextPeriod = () => {
            if (calendarViewType.value === 'month') {
                currentMonth.value++;
                if (currentMonth.value > 11) {
                    currentMonth.value = 0;
                    currentYear.value++;
                }
            } else {
                currentWeekStart.value.setDate(currentWeekStart.value.getDate() + 7);
                currentWeekEnd.value.setDate(currentWeekEnd.value.getDate() + 7);
            }
        };
        
        // 跳转到今天
        const goToToday = () => {
            const today = new Date();
            currentMonth.value = today.getMonth();
            currentYear.value = today.getFullYear();
            initCurrentWeek();
        };
        
        // 方法
        // ── 地点 ──
        const locations = ref([]);
        const newLocationName = ref('');
        const managingLocations = ref(false);
        const roomInput = ref(null);

        const selectLocation = (name) => {
            form.value.location.place = (form.value.location.place === name ? '' : name);
            nextTick(() => { roomInput.value?.focus(); });
        };

        const loadLocations = async () => {
            if (!token.value) return;
            try { locations.value = await API.getLocations(); }
            catch { locations.value = []; }
        };

        const addLocation = async () => {
            const name = newLocationName.value.trim();
            if (!name) return;
            try {
                const loc = await API.createLocation(name);
                locations.value.push(loc);
                newLocationName.value = '';
            } catch (e) { showNotification(e.message || '添加失败', 'error'); }
        };

        const deleteLocation = async (id) => {
            try {
                await API.deleteLocation(id);
                locations.value = locations.value.filter(l => l.id !== id);
                if (form.value.location.place === locations.value.find(l => l.id === id)?.name) {
                    form.value.location.place = '';
                }
            } catch (e) { showNotification(e.message || '删除失败', 'error'); }
        };

        const loadExams = async () => {
            if (!token.value) return;
            try { exams.value = await API.getExams(); }
            catch { exams.value = []; }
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
        
        const getRemainingTime = (exam) => {
            const countdown = getCountdown(exam);
            
            if (countdown.isOverdue) {
                return '已过期';
            }
            
            let result = '';
            if (countdown.days > 0) {
                result += `${countdown.days}天`;
            }
            if (countdown.hours > 0 || countdown.days > 0) {
                result += `${countdown.hours}小时`;
            }
            
            if (result === '') {
                result = `${countdown.minutes}分钟内`;
            }
            
            return `剩余${result}`;
        };
        
        const getCountdownClass = (exam) => {
            const examDate = new Date(`${exam.date}T${exam.time}`);
            const now = new Date();
            const diffMs = examDate - now;
            const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
            const diffHours = Math.floor((diffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));

            if (diffMs < 0) return 'text-gray-500';
            if (diffDays < 1 && diffHours < 24) return 'text-red-600';
            if (diffDays < 3) return 'text-orange-600';
            return 'text-green-600';
        };
        
        const getCountdownLabel = (exam) => exam.type === 'assignment' ? '距离截止' : '距离考试';

        const getCountdownStatus = (exam) => {
            const examDate = new Date(`${exam.date}T${exam.time}`);
            const now = new Date();
            const diffMs = examDate - now;
            const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
            const diffHours = Math.floor((diffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));

            if (diffMs < 0) return '已过期';
            if (diffDays > 0) return `${getCountdownLabel(exam)} ${diffDays} 天`;
            if (diffHours > 0) return `${getCountdownLabel(exam)} ${diffHours} 小时`;
            return `即将开始`;
        };
        
        const getProgress = (exam) => {
            // 这里可以根据实际需求从exam对象中获取进度，或通过其他方式计算
            return exam.progress || 0;
        };
        
        // 获取整体备考进度
        const getOverallProgress = () => {
            if (exams.value.length === 0) return 0;
            const totalProgress = exams.value.reduce((sum, exam) => sum + (exam.progress || 0), 0);
            return Math.round(totalProgress / exams.value.length);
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
        
        const getExamsCountForDate = (date) => {
            const dateString = date.toISOString().split('T')[0];
            const examsOnDate = exams.value.filter(exam => exam.date === dateString);
            return {
                total: examsOnDate.length,
                exams: examsOnDate.filter(e => e.type === 'exam').length,
                assignments: examsOnDate.filter(e => e.type === 'assignment').length
            };
        };
        
        const getSubjectAbbreviations = (date) => {
            const dateString = date.toISOString().split('T')[0];
            const examsOnDate = exams.value.filter(exam => exam.date === dateString);
            // 只显示前两个科目，取前1-2个字符
            return examsOnDate.slice(0, 2).map(exam => exam.subject.substring(0, 2));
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
            tasks.value = [];
            importMode.value = false;
            jsonInput.value = '';
            aiResponse.value = '';
            showTaskAi.value = false;
            taskAiInput.value = '';
            taskAiResponse.value = '';
            showAddModal.value = true;
        };

        const viewExam = (exam) => {
            viewingExam.value = exam;
            showDetailModal.value = true;
        };

        const editExam = async (exam) => {
            showDetailModal.value = false;
            editingExam.value = exam;
            form.value = {
                subject: exam.subject,
                date: exam.date,
                time: exam.time,
                notes: exam.notes || '',
                type: exam.type || 'exam', // 默认为考试
                location: {
                    place: exam.location?.place || '',
                    room: exam.location?.room || ''
                }, // 地点信息
                progress: exam.progress || 0,
                pinned: exam.pinned || false
            };
            await loadTasks(exam.id);
            showEditModal.value = true;
        };
        
        const deleteExam = async (exam) => {
            if (confirm(`确定要删除"${exam.subject}"的考试安排吗？`)) {
                try {
                    await API.deleteExam(exam.id);
                    exams.value = exams.value.filter(e => e.id !== exam.id);
                    showNotification('考试已删除', 'success');
                    closeModal();
                } catch (e) { showNotification('删除失败', 'error'); }
            }
        };

        const toggleCompleted = async (exam) => {
            try {
                const updated = await API.toggleCompleted(exam.id);
                const idx = exams.value.findIndex(e => e.id === exam.id);
                if (idx !== -1) exams.value[idx] = updated;
                showNotification(updated.completed ? '任务已标记为完成' : '任务已取消完成', 'success');
            } catch (e) { showNotification('操作失败', 'error'); }
        };

        const togglePinned = async (exam) => {
            try {
                const updated = await API.togglePinned(exam.id);
                const idx = exams.value.findIndex(e => e.id === exam.id);
                if (idx !== -1) exams.value[idx] = updated;
                showNotification(updated.pinned ? '已顶置' : '已取消顶置', 'success');
            } catch (e) { showNotification('操作失败', 'error'); }
        };
        
        const formToApi = (f) => ({
            subject: f.subject, date: f.date, time: f.time, type: f.type,
            progress: calcProgress(), notes: f.notes || '',
            pinned: f.pinned || false, completed: f.completed || false,
            location_place: f.location?.place || '',
            location_room: f.location?.room || '',
        });

        const saveExam = async () => {
            if (!form.value.subject || !form.value.date || !form.value.time) {
                showNotification('请填写完整信息', 'error');
                return;
            }
            try {
                if (showEditModal.value && editingExam.value) {
                    const updated = await API.updateExam(editingExam.value.id, formToApi(form.value));
                    const idx = exams.value.findIndex(e => e.id === editingExam.value.id);
                    if (idx !== -1) exams.value[idx] = updated;
                    showNotification(form.value.type === 'exam' ? '考试信息已更新' : '作业信息已更新', 'success');
                } else {
                    const created = await API.createExam(formToApi(form.value));
                    exams.value.push(created);
                    showNotification(form.value.type === 'exam' ? '考试已添加' : '作业已添加', 'success');
                }
                closeModal();
            } catch (e) { showNotification(e.message, 'error'); }
        };
        
        const closeModal = () => {
            showAddModal.value = false;
            showEditModal.value = false;
            editingExam.value = null;
            tasks.value = [];
            showTaskAi.value = false;
            taskAiInput.value = '';
            taskAiResponse.value = '';
            resetForm();
        };
        
        const resetForm = () => {
            form.value = {
                subject: '',
                date: '',
                time: '',
                notes: '',
                type: 'exam', // 默认值为考试
                location: { place: '', room: '' }, // 地点信息
                progress: 0,
                pinned: false
            };
            editingExam.value = null;
        };

        // ── 任务清单 ──
        const tasks = ref([]);
        const newTaskContent = ref('');
        const showTaskAi = ref(false);
        const taskAiInput = ref('');
        const taskAiResponse = ref('');

        const TASK_PROMPT = '请根据以下复习计划生成JSON格式的任务清单，只输出JSON数组，不要任何其他文字说明。\n\n要求：\n- 将复习计划拆解为多个具体的、可执行的小任务\n- 每个任务内容简短明了（如"复习第一章""完成课后习题"）\n- 按学习顺序排列，先基础后提高\n- 如果用户提到了具体章节/页码/知识点，请完整覆盖\n- 如果没有指定章节，按常规学习节奏合理拆分\n\n输出格式：\n[\n  {"content":"复习第一章 函数与极限"},\n  {"content":"复习第二章 导数与微分"}\n]';

        const copyTaskPrompt = async () => {
            const text = TASK_PROMPT + '\n\n复习计划：\n' + taskAiInput.value;
            try { await navigator.clipboard.writeText(text); showNotification('提示词已复制', 'success'); }
            catch { showNotification('复制失败', 'error'); }
        };

        const importTasks = async () => {
            if (!editingExam.value) return;
            try {
                const items = JSON.parse(taskAiResponse.value);
                if (!Array.isArray(items)) throw new Error('需要JSON数组');
                let count = 0;
                for (const item of items) {
                    if (!item.content) continue;
                    await API.createTask(editingExam.value.id, item.content);
                    count++;
                }
                await loadTasks(editingExam.value.id);
                showNotification(`成功导入 ${count} 个任务`, 'success');
                taskAiResponse.value = '';
                showTaskAi.value = false;
            } catch (e) { showNotification('导入失败：' + (e.message || '格式错误'), 'error'); }
        };

        const loadTasks = async (examId) => {
            try { tasks.value = await API.getTasks(examId); }
            catch { tasks.value = []; }
        };

        const addTask = async () => {
            const content = newTaskContent.value.trim();
            if (!content || !editingExam.value) return;
            try {
                const task = await API.createTask(editingExam.value.id, content);
                tasks.value.push(task);
                newTaskContent.value = '';
            } catch (e) { showNotification('添加失败', 'error'); }
        };

        const toggleTaskItem = async (task) => {
            try {
                const updated = await API.toggleTask(task.id);
                const idx = tasks.value.findIndex(t => t.id === task.id);
                if (idx !== -1) tasks.value[idx] = updated;
                // 刷新进度到考试卡片
                if (editingExam.value) {
                    const newProgress = calcProgress();
                    await API.updateExam(editingExam.value.id, { progress: newProgress });
                    const eIdx = exams.value.findIndex(e => e.id === editingExam.value.id);
                    if (eIdx !== -1) exams.value[eIdx] = { ...exams.value[eIdx], progress: newProgress };
                }
            } catch (e) { showNotification('操作失败', 'error'); }
        };

        const deleteTaskItem = async (id) => {
            try {
                await API.deleteTask(id);
                tasks.value = tasks.value.filter(t => t.id !== id);
            } catch (e) { showNotification('删除失败', 'error'); }
        };

        const calcProgress = () => {
            if (tasks.value.length === 0) return 0;
            return Math.round((tasks.value.filter(t => t.completed).length / tasks.value.length) * 100);
        };

        // ── JSON 导入 ──
        const importMode = ref(false);
        const jsonInput = ref('');
        const aiResponse = ref('');

        const SYSTEM_PROMPT = `请将以下考试/作业信息转换为严格的JSON格式，只输出JSON数组（支持批量多条），不要任何其他文字说明。

要求：
- 根据内容自动判断每条是考试(type="exam")还是作业(type="assignment")
- 日期格式为YYYY-MM-DD，时间格式为HH:MM
- 如果未提供具体时间，time设为"23:59"
- 如果未提供具体日期，跳过该条不输出
- location_place填地点，location_room填房间号
- progress默认为0，notes填备注
- 多条数据放在一个JSON数组中

输出格式：
[
  { "subject": "科目名称", "date": "2026-06-15", "time": "14:00", "type": "exam", "location_place": "", "location_room": "", "progress": 0, "notes": "" }
]`;

        const fullPrompt = computed(() => {
            const now = new Date();
            const dateStr = `${now.getFullYear()}年${now.getMonth()+1}月${now.getDate()}日`;
            const weekNum = currentWeekDisplay.value;
            const semesterInfo = weekNum ? `当前为第${weekNum}周` : '未设置学期周数';
            const weekHint = weekNum && semesterSettings.value.startDate
                ? `\n开学日期：${semesterSettings.value.startDate}，第1周从该日期开始计算`
                : (weekNum ? `\n注意：周数基于当前周偏移计算` : '');
            const context = `【时间上下文】当前日期：${dateStr}，${semesterInfo}${weekHint}\n【转换规则】若用户提到"第X周周Y"，请根据当前周数推算具体日期。\n【智能分类】根据内容自动判断每条是考试还是作业。`;
            const base = context + '\n\n' + SYSTEM_PROMPT;
            if (!jsonInput.value.trim()) return base;
            return base + '\n\n用户输入：\n' + jsonInput.value;
        });

        const switchToForm = () => { importMode.value = false; };
        const switchToJson = () => { importMode.value = true; };
        const setJsonMode = (mode) => { importMode.value = mode; };

        const copyPrompt = async () => {
            try {
                await navigator.clipboard.writeText(fullPrompt.value);
                showNotification('提示词已复制', 'success');
            } catch {
                const el = document.getElementById('generatedPrompt');
                if (el) { el.select(); document.execCommand('copy'); showNotification('提示词已复制', 'success'); }
                else { showNotification('复制失败，请手动选择复制', 'error'); }
            }
        };

        const pasteResponse = async () => {
            try {
                const text = await navigator.clipboard.readText();
                aiResponse.value = text;
                showNotification('已粘贴', 'success');
            } catch {
                showNotification('无法读取剪贴板，请手动粘贴', 'error');
            }
        };

        const importJson = async () => {
            try {
                const items = JSON.parse(aiResponse.value);
                if (!Array.isArray(items)) throw new Error('需要JSON数组格式');
                let count = 0;
                for (const item of items) {
                    if (!item.subject || !item.date) continue;
                    await API.createExam({
                        subject: item.subject, date: item.date, time: item.time || '23:59',
                        type: item.type || 'exam',
                        location_place: item.location_place || '',
                        location_room: item.location_room || '',
                        progress: item.progress || 0, notes: item.notes || '',
                        pinned: false, completed: false,
                    });
                    count++;
                }
                showNotification(`成功导入 ${count} 项`, 'success');
                await loadExams();
                scrollToCurrentWeek();
                closeModal();
            } catch (e) {
                showNotification('导入失败：' + (e.message || '格式错误'), 'error');
            }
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
                        { value: upcomingExams.value.length, name: '未完成', itemStyle: { color: '#2563eb' } },
                        { value: exams.value.length - upcomingExams.value.length, name: '已完成', itemStyle: { color: '#e5e7eb' } }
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
            checkAuth();
            startCountdown();
            nextTick(() => {
                setTimeout(() => {
                    initProgressChart();
                    initAnimations();
                }, 500);
            });
            setInterval(() => { initProgressChart(); }, 60000);
        });
        
        onUnmounted(() => {
            stopCountdown();
        });
        
        // 监听数据变化
        watch(exams, () => {
            nextTick(() => { initProgressChart(); });
        }, { deep: true });

        // ── 头像 ──
        const avatarColors = [
            { name: 'blue', bg: 'bg-blue-500' },
            { name: 'green', bg: 'bg-emerald-500' },
            { name: 'purple', bg: 'bg-violet-500' },
            { name: 'orange', bg: 'bg-amber-500' },
            { name: 'pink', bg: 'bg-pink-500' },
            { name: 'teal', bg: 'bg-cyan-500' },
            { name: 'red', bg: 'bg-red-500' },
            { name: 'gray', bg: 'bg-gray-600' },
        ];
        const avatarColorMap = Object.fromEntries(avatarColors.map(c => [c.name, c.bg]));
        const getAvatarBg = (color) => avatarColorMap[color] || 'bg-blue-500';

        // 返回给模板使用
        return {
                exams,
                user, isAuthenticated, loginForm, loginError, login, logout,
                currentView,
                listType,
                showAddModal,
                showDetailModal,
                showEditModal,
                viewingExam,
                viewExam,
                editingExam,
                selectedDate,
                currentMonth,
                currentYear,
                form,
                weekDays,
                calendarViewType,
                semesterSettings,
                showWeekSettings,
                currentWeekDisplay,
                weekAxis,
                weekDateRange,
                hoveredWeek,
                hoverPos,
                onWeekEnter,
                onWeekLeave,
                getExamsForWeek,
                getWeekFromDate,
                getWeekDayName,
                scrollToCurrentWeek,
                useWeekPicker,
                formWeekNum,
                formWeekDay,
                getDateFromWeek,
                onWeekDayChange,
                weekDays,
                saveSemesterSettings,
                sortedExams,
                upcomingExams,
                totalExams,
                totalHomeworks,
                urgentExamsOnly,
                urgentHomeworksOnly,
                totalExamsAll,
                totalHomeworksAll,
                urgentExams,
                thisWeekExams,
                calendarDays,
                weekCalendarDays,
                pinnedExams,
                locations,
                newLocationName,
                managingLocations,
                roomInput,
                selectLocation,
                addLocation,
                deleteLocation,
                importMode,
                setJsonMode,
                tasks,
                newTaskContent,
                addTask,
                toggleTaskItem,
                deleteTaskItem,
                calcProgress,
                showTaskAi,
                taskAiInput,
                taskAiResponse,
                copyTaskPrompt,
                importTasks,
                jsonInput,
                fullPrompt,
                aiResponse,
                copyPrompt,
                pasteResponse,
                importJson,
                formatDate,
                getCountdown,
                getCountdownLabel,
                getCountdownClass,
                getCountdownStatus,
                getProgress,
                getOverallProgress,
                isToday,
                isCurrentMonth,
                hasExamOnDate,
                getExamsCountForDate,
                getSubjectAbbreviations,
                getExamsForDate,
                getRemainingTime,
                selectDate,
                previousMonth,
                nextMonth,
                openAddModal,
                editExam,
                deleteExam,
                saveExam,
                closeModal,
                toggleCompleted,
                togglePinned,
                showNotification,
                avatarColors,
                getAvatarBg
            };
    }
}).mount('#app');