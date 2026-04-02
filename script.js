/* =========================================================
   Loan EMI Calculator – Lite Shades Dashboard (Scrollable)
   ========================================================= */

// --------- Element References ---------
const amountInput   = document.getElementById('amount-input');
const amountSlider  = document.getElementById('amount-slider');
const interestInput = document.getElementById('interest-input');
const interestSlider= document.getElementById('interest-slider');
const tenureInput   = document.getElementById('tenure-input');
const tenureSlider  = document.getElementById('tenure-slider');

const btnYears   = document.getElementById('btn-years');
const btnMonths  = document.getElementById('btn-months');
const tenureLabels = document.getElementById('tenure-labels');
const resetBtn   = document.getElementById('reset-btn');

const monthlyEmiEl  = document.getElementById('monthly-emi');
const principalEl   = document.getElementById('principal-label');
const interestEl    = document.getElementById('interest-label');
const totalEl       = document.getElementById('total-label');
const interestPercEl= document.getElementById('interest-perc');

// --------- State ---------
let isYearly = true;
let chart;

// --------- Format INR ---------
const INR = (val) =>
    new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(val);

// --------- Slider Fill ---------
function updateSliderFill(slider) {
    const min = parseFloat(slider.min);
    const max = parseFloat(slider.max);
    const val = parseFloat(slider.value);
    const pct = ((val - min) / (max - min)) * 100;
    slider.style.setProperty('--track-fill', pct + '%');
}

// --------- Validate Inputs ---------
function validate() {
    let valid = true;
    const P = parseFloat(amountInput.value);
    const R = parseFloat(interestInput.value);
    const T = parseFloat(tenureInput.value);

    // Amount
    if (isNaN(P) || P < 0 || P > 10000000) {
        amountInput.classList.add('input-error');
        valid = false;
    } else {
        amountInput.classList.remove('input-error');
    }

    // Interest
    if (isNaN(R) || R < 0 || R > 30) {
        interestInput.classList.add('input-error');
        valid = false;
    } else {
        interestInput.classList.remove('input-error');
    }

    // Tenure
    const maxTenure = isYearly ? 30 : 360;
    if (isNaN(T) || T < 0 || T > maxTenure) {
        tenureInput.classList.add('input-error');
        valid = false;
    } else {
        tenureInput.classList.remove('input-error');
    }

    return valid;
}

// --------- Core EMI Calculation ---------
function calculate() {
    if (!validate()) {
        monthlyEmiEl.textContent = INR(0);
        principalEl.textContent  = INR(0);
        interestEl.textContent   = INR(0);
        totalEl.textContent      = INR(0);
        interestPercEl.textContent = '0%';
        if (chart) {
            chart.data.datasets[0].data = [0, 0];
            chart.update();
        }
        return;
    }

    const P = parseFloat(amountInput.value) || 0;
    const annualR = parseFloat(interestInput.value) || 0;
    const T = parseFloat(tenureInput.value) || 0;

    if (P === 0 || annualR === 0 || T === 0) {
        monthlyEmiEl.textContent = INR(0);
        principalEl.textContent  = INR(P);
        interestEl.textContent   = INR(0);
        totalEl.textContent      = INR(P);
        interestPercEl.textContent = '0%';
        if (chart) {
            chart.data.datasets[0].data = [P || 0, 0];
            chart.update();
        }
        return;
    }

    const N = isYearly ? T * 12 : T;         // total months
    const R = annualR / 12 / 100;             // monthly rate

    // EMI = [P × R × (1+R)^N] / [(1+R)^N – 1]
    const emi = (P * R * Math.pow(1 + R, N)) / (Math.pow(1 + R, N) - 1);
    const totalPayment  = emi * N;
    const totalInterest = totalPayment - P;

    // Update displays
    animateEMI(INR(emi));
    principalEl.textContent  = INR(P);
    interestEl.textContent   = INR(totalInterest);
    totalEl.textContent      = INR(totalPayment);

    const interestPct = Math.round((totalInterest / totalPayment) * 100) || 0;
    interestPercEl.textContent = interestPct + '%';

    // Update chart
    if (chart) {
        chart.data.datasets[0].data = [P, totalInterest];
        chart.update();
    }
}

// --------- Flash animation for EMI ---------
function animateEMI(value) {
    monthlyEmiEl.classList.remove('emi-flash');
    void monthlyEmiEl.offsetWidth; // reflow
    monthlyEmiEl.classList.add('emi-flash');
    monthlyEmiEl.textContent = value;
}

// --------- Chart.js Init (Lite Shades Mode) ---------
function initChart() {
    const ctx = document.getElementById('emiChart').getContext('2d');
    chart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: ['Principal', 'Interest'],
            datasets: [{
                data: [1000000, 289640],
                backgroundColor: ['#4f46e5', '#ede9fe'], // Indigo-600, Indigo-100
                borderWidth: 0,
                hoverOffset: 15,
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    backgroundColor: 'rgba(255, 255, 255, 0.95)',
                    titleColor: '#1e1b4b',
                    bodyColor: '#1e1b4b',
                    borderColor: '#4f46e5',
                    borderWidth: 1,
                    padding: 12,
                    callbacks: {
                        label: (ctx) => `  ${ctx.label}: ${INR(ctx.parsed)}`
                    }
                }
            },
            cutout: '80%',
            animation: { animateScale: true, animateRotate: true, duration: 1000, easing: 'easeOutQuart' }
        }
    });
}

// --------- Sync Slider ↔ Input ---------
function syncPair(input, slider) {
    input.addEventListener('input', () => {
        const v = parseFloat(input.value);
        if (!isNaN(v)) slider.value = v;
        updateSliderFill(slider);
        calculate();
    });

    slider.addEventListener('input', () => {
        input.value = slider.value;
        updateSliderFill(slider);
        calculate();
    });
}

// --------- Year / Month Toggle ---------
function setTenureMode(yearly) {
    isYearly = yearly;
    if (yearly) {
        btnYears.classList.add('bg-indigo-600', 'text-white', 'shadow');
        btnYears.classList.remove('text-indigo-400');
        btnMonths.classList.remove('bg-indigo-600', 'text-white', 'shadow');
        btnMonths.classList.add('text-indigo-400');

        tenureSlider.min = 0; tenureSlider.max = 30; tenureSlider.step = 1;
        const prev = parseFloat(tenureInput.value);
        tenureInput.min = 0; tenureInput.max = 30;
        tenureInput.value = isNaN(prev) ? 0 : Math.round(prev / 12);
        tenureSlider.value = tenureInput.value;
        tenureLabels.innerHTML = '<span>0 YR</span><span>30 YRS</span>';
    } else {
        btnMonths.classList.add('bg-indigo-600', 'text-white', 'shadow');
        btnMonths.classList.remove('text-indigo-400');
        btnYears.classList.remove('bg-indigo-600', 'text-white', 'shadow');
        btnYears.classList.add('text-indigo-400');

        tenureSlider.min = 0; tenureSlider.max = 360; tenureSlider.step = 1;
        const prev = parseFloat(tenureInput.value);
        tenureInput.min = 0; tenureInput.max = 360;
        tenureInput.value = isNaN(prev) ? 0 : prev * 12;
        tenureSlider.value = tenureInput.value;
        tenureLabels.innerHTML = '<span>0 MO</span><span>360 MOS</span>';
    }
    updateSliderFill(tenureSlider);
    calculate();
}

btnYears.addEventListener('click', () => setTenureMode(true));
btnMonths.addEventListener('click', () => setTenureMode(false));

// --------- Reset (Zero-Reset Logic) ---------
resetBtn.addEventListener('click', () => {
    isYearly = true;
    btnYears.classList.add('bg-indigo-600', 'text-white', 'shadow');
    btnMonths.classList.remove('bg-indigo-600', 'text-white', 'shadow');
    
    amountInput.value   = 0;
    interestInput.value = 0;
    tenureInput.value   = 0;

    tenureSlider.min = 0; tenureSlider.max = 30;
    tenureLabels.innerHTML = '<span>0 YR</span><span>30 YRS</span>';

    [amountSlider, interestSlider, tenureSlider].forEach(s => {
        s.value = 0;
        updateSliderFill(s);
    });

    ['amount', 'interest', 'tenure'].forEach(id => {
        const el = document.getElementById(id + '-input');
        if (el) el.classList.remove('input-error');
    });

    calculate();
});

// --------- Quick Presets ---------
window.setPreset = function(amount, rate, years) {
    amountInput.value   = amount;
    interestInput.value = rate;
    tenureInput.value   = years;
    setTenureMode(true);
    amountSlider.value  = amount;
    interestSlider.value = rate;
    tenureSlider.value  = years;
    [amountSlider, interestSlider, tenureSlider].forEach(updateSliderFill);
    calculate();
};

// --------- Service Worker (Offline) ---------
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js')
            .then(() => console.log('✅ Restoration Protocol: Offline Access Active'))
            .catch(err => console.warn('⚠ Service Worker Warning:', err));
    });
}

// --------- Init ---------
syncPair(amountInput, amountSlider);
syncPair(interestInput, interestSlider);
syncPair(tenureInput, tenureSlider);

[amountSlider, interestSlider, tenureSlider].forEach(updateSliderFill);
initChart();
calculate();
