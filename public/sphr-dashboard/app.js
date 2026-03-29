/* ============================================================
   SPHR DASHBOARD — JavaScript
   ============================================================ */

// ─── SIDEBAR TOGGLE ────────────────────────────────────────
const sidebar = document.getElementById('sidebar');
const sidebarToggle = document.getElementById('sidebarToggle');
sidebarToggle.addEventListener('click', () => {
    sidebar.classList.toggle('collapsed');
    const mc = document.querySelector('.main-content');
    mc.style.marginLeft = sidebar.classList.contains('collapsed') ? '56px' : 'var(--sidebar-width)';
});

// ─── NAV ITEM CLICK ─────────────────────────────────────────
document.querySelectorAll('.nav-item').forEach(item => {
    item.addEventListener('click', () => {
        document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
        item.classList.add('active');
    });
});

// ─── PRODUCT TABS ───────────────────────────────────────────
document.querySelectorAll('.ptab').forEach(tab => {
    tab.addEventListener('click', function () {
        document.querySelectorAll('.ptab').forEach(t => t.classList.remove('active'));
        this.classList.add('active');
    });
});

// ─── KPI COUNTER ANIMATION ──────────────────────────────────
function animateCounter(el) {
    const raw = el.dataset.target;
    const suffix = el.dataset.suffix || '';
    const target = parseFloat(raw);
    const isFloat = String(raw).includes('.');
    const decimals = isFloat ? 1 : 0;
    const duration = 1400;
    const startTime = performance.now();

    function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }

    function update(currentTime) {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const eased = easeOutCubic(progress);
        const value = target * eased;

        let display;
        if (target >= 100000) {
            display = '$' + (value / 1000).toFixed(1) + 'K';
        } else if (target >= 1000) {
            display = value.toLocaleString('en-US', { maximumFractionDigits: 0 });
        } else {
            display = value.toFixed(decimals) + suffix;
        }
        el.textContent = display;

        if (progress < 1) requestAnimationFrame(update);
    }
    requestAnimationFrame(update);
}

const counterObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            animateCounter(entry.target);
            counterObserver.unobserve(entry.target);
        }
    });
}, { threshold: 0.3 });

document.querySelectorAll('.kpi-value[data-target]').forEach(el => {
    counterObserver.observe(el);
});

// ─── CHART DEFAULTS ─────────────────────────────────────────
Chart.defaults.color = '#555555';
Chart.defaults.font.family = "'Space Grotesk', system-ui, sans-serif";
Chart.defaults.font.size = 11;

const PURPLE = '#c084fc';
const CYAN = '#22d3ee';
const GREEN = '#C8F100';   // SPHR neon lime
const ORANGE = '#f59e0b';
const RED = '#ef4444';

// ─── SPARKLINES ─────────────────────────────────────────────
function createSparkline(id, data, color) {
    const ctx = document.getElementById(id);
    if (!ctx) return;
    return new Chart(ctx, {
        type: 'line',
        data: {
            labels: data.map((_, i) => i),
            datasets: [{
                data,
                borderColor: color,
                borderWidth: 1.5,
                tension: 0.45,
                fill: true,
                backgroundColor: (ctx) => {
                    const gradient = ctx.chart.ctx.createLinearGradient(0, 0, 0, 32);
                    gradient.addColorStop(0, color + '44');
                    gradient.addColorStop(1, color + '00');
                    return gradient;
                },
                pointRadius: 0,
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false }, tooltip: { enabled: false } },
            scales: { x: { display: false }, y: { display: false } },
            animation: { duration: 900, easing: 'easeOutQuart' }
        }
    });
}

createSparkline('spark1', [42, 58, 45, 70, 65, 80, 74, 90, 85, 95, 88, 100], PURPLE);
createSparkline('spark2', [30, 45, 38, 55, 50, 68, 62, 72, 66, 78, 72, 85], CYAN);
createSparkline('spark3', [18, 20, 22, 19, 23, 21, 24, 22, 25, 23, 24, 25], GREEN);
createSparkline('spark4', [6, 5.8, 6.2, 5.5, 5.8, 5.3, 5.9, 5.7, 5.4, 5.6, 5.5, 5.83], ORANGE);

// ─── AREA CHART ─────────────────────────────────────────────
const areaCtx = document.getElementById('areaChart').getContext('2d');

const gradientPurple = areaCtx.createLinearGradient(0, 0, 0, 240);
gradientPurple.addColorStop(0, 'rgba(192,132,252,0.28)');
gradientPurple.addColorStop(1, 'rgba(192,132,252,0.00)');

const gradientCyan = areaCtx.createLinearGradient(0, 0, 0, 240);
gradientCyan.addColorStop(0, 'rgba(34,211,238,0.18)');
gradientCyan.addColorStop(1, 'rgba(34,211,238,0.00)');

const gradientGreen = areaCtx.createLinearGradient(0, 0, 0, 240);
gradientGreen.addColorStop(0, 'rgba(200,241,0,0.20)');
gradientGreen.addColorStop(1, 'rgba(200,241,0,0.00)');

const areaLabels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const areaChart = new Chart(areaCtx, {
    type: 'line',
    data: {
        labels: areaLabels,
        datasets: [
            {
                label: 'Revenue',
                data: [18500, 22000, 19800, 28000, 24500, 32000, 28500, 35000, 30500, 38000, 34500, 42000],
                borderColor: PURPLE,
                borderWidth: 2,
                fill: true,
                backgroundColor: gradientPurple,
                tension: 0.45,
                pointRadius: 2,
                pointHoverRadius: 5,
                pointBackgroundColor: PURPLE,
                pointBorderColor: '#111111',
                pointBorderWidth: 1.5,
            },
            {
                label: 'Expenses',
                data: [12000, 14000, 13500, 16000, 15000, 18000, 17000, 19500, 18000, 21000, 19500, 22500],
                borderColor: CYAN,
                borderWidth: 2,
                fill: true,
                backgroundColor: gradientCyan,
                tension: 0.45,
                pointRadius: 2,
                pointHoverRadius: 5,
                pointBackgroundColor: CYAN,
                pointBorderColor: '#111111',
                pointBorderWidth: 1.5,
            },
            {
                label: 'Profit',
                data: [6500, 8000, 6300, 12000, 9500, 14000, 11500, 15500, 12500, 17000, 15000, 19500],
                borderColor: GREEN,
                borderWidth: 2,
                fill: true,
                backgroundColor: gradientGreen,
                tension: 0.45,
                pointRadius: 2,
                pointHoverRadius: 5,
                pointBackgroundColor: GREEN,
                pointBorderColor: '#111111',
                pointBorderWidth: 1.5,
                borderDash: [4, 3],
            }
        ]
    },
    options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
            legend: { display: false },
            tooltip: {
                backgroundColor: 'rgba(0,0,0,0.95)',
                borderColor: 'rgba(200,241,0,0.2)',
                borderWidth: 1,
                padding: 12,
                titleColor: '#ffffff',
                bodyColor: '#999999',
                titleFont: { weight: '700', size: 11, family: "'Space Mono'" },
                bodyFont: { size: 11, family: "'Space Mono'" },
                callbacks: {
                    label: (ctx) => ` ${ctx.dataset.label}: $${ctx.parsed.y.toLocaleString()}`
                }
            }
        },
        scales: {
            x: {
                grid: { color: 'rgba(255,255,255,0.04)', drawBorder: false },
                ticks: { color: '#444444', font: { size: 10, family: "'Space Mono'" } },
                border: { display: false }
            },
            y: {
                grid: { color: 'rgba(255,255,255,0.04)', drawBorder: false },
                ticks: {
                    color: '#444444',
                    font: { size: 10, family: "'Space Mono'" },
                    callback: v => '$' + (v / 1000).toFixed(0) + 'K'
                },
                border: { display: false }
            }
        },
        animation: { duration: 1000, easing: 'easeOutQuart' }
    }
});

// Period control buttons
document.querySelectorAll('.ctrl-btn').forEach(btn => {
    btn.addEventListener('click', function () {
        document.querySelectorAll('.ctrl-btn').forEach(b => b.classList.remove('active'));
        this.classList.add('active');

        const period = this.dataset.period;
        const datasets = areaChart.data.datasets;

        if (period === '1w') {
            areaChart.data.labels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
            datasets[0].data = [4200, 5800, 5000, 6800, 6200, 7500, 7800];
            datasets[1].data = [2800, 3200, 3000, 3800, 3500, 4200, 4500];
            datasets[2].data = [1400, 2600, 2000, 3000, 2700, 3300, 3300];
        } else if (period === '1m') {
            areaChart.data.labels = ['W1', 'W2', 'W3', 'W4'];
            datasets[0].data = [18000, 22000, 20500, 28000];
            datasets[1].data = [12000, 14500, 13000, 17000];
            datasets[2].data = [6000, 7500, 7500, 11000];
        } else if (period === '3m') {
            areaChart.data.labels = ['Jan', 'Feb', 'Mar'];
            datasets[0].data = [55000, 68000, 72000];
            datasets[1].data = [36000, 42000, 44000];
            datasets[2].data = [19000, 26000, 28000];
        } else {
            areaChart.data.labels = areaLabels;
            datasets[0].data = [18500, 22000, 19800, 28000, 24500, 32000, 28500, 35000, 30500, 38000, 34500, 42000];
            datasets[1].data = [12000, 14000, 13500, 16000, 15000, 18000, 17000, 19500, 18000, 21000, 19500, 22500];
            datasets[2].data = [6500, 8000, 6300, 12000, 9500, 14000, 11500, 15500, 12500, 17000, 15000, 19500];
        }
        areaChart.update('active');
    });
});

// ─── DONUT CHART ─────────────────────────────────────────────
const donutCtx = document.getElementById('donutChart').getContext('2d');
new Chart(donutCtx, {
    type: 'doughnut',
    data: {
        labels: ['Organic', 'Social', 'Direct', 'Referral'],
        datasets: [{
            data: [42, 28, 18, 12],
            backgroundColor: [PURPLE, CYAN, GREEN, ORANGE],
            borderColor: '#111111',
            borderWidth: 3,
            hoverOffset: 6,
        }]
    },
    options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '72%',
        plugins: {
            legend: { display: false },
            tooltip: {
                backgroundColor: 'rgba(0,0,0,0.95)',
                borderColor: 'rgba(200,241,0,0.2)',
                borderWidth: 1,
                padding: 10,
                titleColor: '#ffffff',
                bodyColor: '#999999',
                titleFont: { family: "'Space Mono'", size: 11 },
                bodyFont: { family: "'Space Mono'", size: 11 },
                callbacks: {
                    label: (ctx) => ` ${ctx.label}: ${ctx.parsed}%`
                }
            }
        },
        animation: { animateRotate: true, duration: 900, easing: 'easeOutQuart' }
    }
});

// ─── BAR CHART ──────────────────────────────────────────────
const barCtx = document.getElementById('barChart').getContext('2d');

const barGrad = barCtx.createLinearGradient(0, 0, 0, 160);
barGrad.addColorStop(0, '#C8F100');
barGrad.addColorStop(1, 'rgba(200,241,0,0.2)');

new Chart(barCtx, {
    type: 'bar',
    data: {
        labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
        datasets: [{
            label: 'Sales',
            data: [4200, 5800, 5100, 6900, 6300, 7800, 5400],
            backgroundColor: barGrad,
            borderRadius: 3,
            borderSkipped: false,
        }]
    },
    options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: { display: false },
            tooltip: {
                backgroundColor: 'rgba(0,0,0,0.95)',
                borderColor: 'rgba(200,241,0,0.2)',
                borderWidth: 1,
                padding: 10,
                titleColor: '#ffffff',
                bodyColor: '#999999',
                titleFont: { family: "'Space Mono'", size: 11 },
                bodyFont: { family: "'Space Mono'", size: 11 },
                callbacks: {
                    label: (ctx) => ` $${ctx.parsed.y.toLocaleString()}`
                }
            }
        },
        scales: {
            x: {
                grid: { display: false },
                ticks: { color: '#444444', font: { size: 10, family: "'Space Mono'" } },
                border: { display: false }
            },
            y: {
                grid: { color: 'rgba(255,255,255,0.04)', drawBorder: false },
                ticks: {
                    color: '#444444', font: { size: 10, family: "'Space Mono'" },
                    callback: v => '$' + (v / 1000).toFixed(0) + 'K'
                },
                border: { display: false }
            }
        },
        animation: { duration: 900, easing: 'easeOutQuart' }
    }
});

// ─── VIEW ALL BUTTON ─────────────────────────────────────────
document.getElementById('viewAllBtn').addEventListener('click', () => {
    alert('Navigate to full transactions page!');
});

// ─── LIVE CLOCK ────────────────────────────────────────────
(function () {
    const el = document.getElementById('liveClock');
    if (!el) return;
    function updateClock() {
        const now = new Date();
        el.textContent = now.toLocaleDateString('en-US', {
            month: 'short', day: 'numeric', year: 'numeric'
        }) + ' — Live';
    }
    updateClock();
    setInterval(updateClock, 1000);
})();

// ─── RIPPLE on NAV ITEMs ────────────────────────────────────
document.querySelectorAll('.nav-item').forEach(item => {
    item.addEventListener('click', function (e) {
        const rect = this.getBoundingClientRect();
        const ripple = document.createElement('span');
        ripple.style.cssText = `
      position:absolute; border-radius:50%; background:rgba(200,241,0,0.15);
      transform:scale(0); animation:sphrRipple 0.5s linear;
      width:80px; height:80px;
      left:${e.clientX - rect.left - 40}px;
      top:${e.clientY - rect.top - 40}px;
      pointer-events:none;
    `;
        this.style.position = 'relative';
        this.style.overflow = 'hidden';
        this.appendChild(ripple);
        setTimeout(() => ripple.remove(), 520);
    });
});

const _rippleStyle = document.createElement('style');
_rippleStyle.textContent = `@keyframes sphrRipple { to { transform: scale(2.5); opacity: 0; } }`;
document.head.appendChild(_rippleStyle);
