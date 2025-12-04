// 动画效果配置文件
const AnimationConfig = {
    // 页面加载动画
    pageLoad: {
        targets: '.hero-content',
        translateY: [50, 0],
        opacity: [0, 1],
        duration: 1000,
        easing: 'easeOutQuart',
        delay: 200
    },
    
    // 卡片进入动画
    cardEntry: {
        targets: '.exam-card',
        translateY: [30, 0],
        opacity: [0, 1],
        duration: 600,
        delay: anime.stagger(100),
        easing: 'easeOutQuart'
    },
    
    // 倒计时数字翻转动画
    countdownFlip: {
        targets: '.countdown-digit',
        rotateX: [0, 90, 0],
        duration: 600,
        easing: 'easeInOutQuart'
    },
    
    // 按钮点击波纹效果
    buttonRipple: {
        scale: [0, 1],
        opacity: [0.6, 0],
        duration: 600,
        easing: 'easeOutQuart'
    },
    
    // 模态框进入动画
    modalEnter: {
        targets: '.modal-content',
        scale: [0.8, 1],
        opacity: [0, 1],
        duration: 400,
        easing: 'easeOutQuart'
    },
    
    // 日历日期悬停动画
    calendarHover: {
        scale: [1, 1.05],
        duration: 200,
        easing: 'easeOutQuart'
    },
    
    // 进度条动画
    progressBar: {
        width: ['0%', '100%'],
        duration: 1000,
        easing: 'easeOutQuart'
    },
    
    // 通知消息动画
    notification: {
        translateX: [300, 0],
        opacity: [0, 1],
        duration: 300,
        easing: 'easeOutQuart'
    }
};

// 动画工具函数
const AnimationUtils = {
    // 创建波纹效果
    createRipple: (event) => {
        const button = event.currentTarget;
        const rect = button.getBoundingClientRect();
        const size = Math.max(rect.width, rect.height);
        const x = event.clientX - rect.left - size / 2;
        const y = event.clientY - rect.top - size / 2;
        
        const ripple = document.createElement('span');
        ripple.className = 'ripple-effect';
        ripple.style.cssText = `
            position: absolute;
            width: ${size}px;
            height: ${size}px;
            left: ${x}px;
            top: ${y}px;
            background: rgba(255, 255, 255, 0.3);
            border-radius: 50%;
            pointer-events: none;
            transform: scale(0);
        `;
        
        button.style.position = 'relative';
        button.style.overflow = 'hidden';
        button.appendChild(ripple);
        
        anime({
            targets: ripple,
            scale: [0, 1],
            opacity: [0.6, 0],
            duration: 600,
            easing: 'easeOutQuart',
            complete: () => {
                ripple.remove();
            }
        });
    },
    
    // 数字递增动画
    animateNumber: (element, start, end, duration = 1000) => {
        const obj = { value: start };
        anime({
            targets: obj,
            value: end,
            duration: duration,
            easing: 'easeOutQuart',
            update: () => {
                element.textContent = Math.round(obj.value);
            }
        });
    },
    
    // 打字机效果
    typewriter: (element, text, speed = 100) => {
        element.textContent = '';
        let i = 0;
        
        const typeInterval = setInterval(() => {
            if (i < text.length) {
                element.textContent += text.charAt(i);
                i++;
            } else {
                clearInterval(typeInterval);
            }
        }, speed);
    },
    
    // 滚动触发动画
    scrollTrigger: (selector, animation) => {
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    anime({
                        targets: entry.target,
                        ...animation
                    });
                    observer.unobserve(entry.target);
                }
            });
        }, { threshold: 0.1 });
        
        document.querySelectorAll(selector).forEach(el => {
            observer.observe(el);
        });
    }
};

// 页面加载完成后初始化动画
document.addEventListener('DOMContentLoaded', () => {
    // 初始化页面加载动画
    setTimeout(() => {
        anime(AnimationConfig.pageLoad);
    }, 100);
    
    // 初始化滚动触发动画
    AnimationUtils.scrollTrigger('.exam-card', {
        translateY: [50, 0],
        opacity: [0, 1],
        duration: 800,
        delay: anime.stagger(100),
        easing: 'easeOutQuart'
    });
    
    // 为所有按钮添加波纹效果
    document.addEventListener('click', (event) => {
        if (event.target.matches('.ripple')) {
            AnimationUtils.createRipple(event);
        }
    });
    
    // 日历日期悬停效果
    document.addEventListener('mouseover', (event) => {
        if (event.target.matches('.calendar-day')) {
            anime({
                targets: event.target,
                ...AnimationConfig.calendarHover
            });
        }
    });
    
    document.addEventListener('mouseout', (event) => {
        if (event.target.matches('.calendar-day')) {
            anime({
                targets: event.target,
                scale: 1,
                duration: 200,
                easing: 'easeOutQuart'
            });
        }
    });
});

// 导出配置供其他模块使用
window.AnimationConfig = AnimationConfig;
window.AnimationUtils = AnimationUtils;