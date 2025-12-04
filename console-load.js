// 直接在浏览器控制台执行此脚本以加载考试数据
const userExams = [
  {"id":"1764756895636","subject":"离散数学","date":"2025-12-15","time":"10:30","notes":""},
  {"id":"1764756948851","subject":"六级考试","date":"2025-12-13","time":"15:00","notes":""},
  {"id":"1764756985541","subject":"计算机组成","date":"2025-12-18","time":"10:00","notes":""},
  {"id":"1764757000424","subject":"数据结构","date":"2025-12-19","time":"19:16","notes":""},
  {"id":"1764757023550","subject":"交离散数学大作业","date":"2025-12-21","time":"19:16","notes":""},
  {"id":"1764757036825","subject":"马原","date":"2025-12-27","time":"18:17","notes":""},
  {"id":"1764757047609","subject":"英语","date":"2025-12-30","time":"20:17","notes":""},
  {"id":"1764757062163","subject":"交英语口语作业","date":"2025-12-12","time":"19:17","notes":"现代教育中心"}
];

// 调试信息：检查当前localStorage内容
console.log('==================================');
console.log('调试信息：当前localStorage内容');
console.log('==================================');
console.log('localStorage中是否有exams数据:', localStorage.getItem('exams') !== null);
if (localStorage.getItem('exams')) {
  const currentData = JSON.parse(localStorage.getItem('exams'));
  console.log('当前数据条数:', currentData.length);
}

// 加载数据到localStorage
localStorage.setItem('exams', JSON.stringify(userExams));

// 调试信息：检查数据是否正确保存
console.log('==================================');
console.log('调试信息：数据保存结果');
console.log('==================================');
const savedData = JSON.parse(localStorage.getItem('exams'));
console.log('保存后的数据条数:', savedData.length);
console.log('保存后的数据内容:', savedData);

// 尝试刷新页面以重新加载数据
console.log('==================================');
console.log('正在刷新页面以加载新数据...');
console.log('==================================');
location.reload(); // 刷新页面以加载新数据