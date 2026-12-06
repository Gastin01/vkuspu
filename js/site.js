/* ==========================================================================
   Генератор квадратных уравнений
   ========================================================================== */

// ---------- Вспомогательная математика ----------

function randInt(min, max) {
    min = Math.ceil(min);
    max = Math.floor(max);
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

function gcd(a, b) {
    a = Math.abs(Math.round(a));
    b = Math.abs(Math.round(b));
    while (b) {
        [a, b] = [b, a % b];
    }
    return a || 1;
}

function formatFraction(num, den) {
    num = Math.round(num);
    den = Math.round(den);
    if (den < 0) { num = -num; den = -den; }
    if (num === 0) return '0';
    const g = gcd(num, den);
    num /= g;
    den /= g;
    if (den === 1) return `${num}`;
    return `${num}/${den}`;
}

function formatFractionLatex(num, den) {
    num = Math.round(num);
    den = Math.round(den);
    if (den < 0) { num = -num; den = -den; }
    if (num === 0) return '0';
    const g = gcd(num, den);
    num /= g;
    den /= g;
    if (den === 1) return `${num}`;
    return `\\frac{${num}}{${den}}`;
}

// ---------- Форматирование уравнения (Текст) ----------
function formatEquationText(a, b, c) {
    const terms = [];
    if (a === 1) terms.push('x²');
    else if (a === -1) terms.push('-x²');
    else terms.push(`${a}x²`);

    if (b !== 0) {
        const sign = b > 0 ? '+' : '-';
        const absB = Math.abs(b);
        const bStr = absB === 1 ? 'x' : `${absB}x`;
        terms.push(`${sign} ${bStr}`);
    }
    if (c !== 0) {
        const sign = c > 0 ? '+' : '-';
        terms.push(`${sign} ${Math.abs(c)}`);
    }
    return terms.join(' ') + ' = 0';
}

// ---------- Форматирование уравнения (LaTeX) ----------
function formatEquationLatex(a, b, c) {
    const terms = [];
    if (a === 1) terms.push('x^2');
    else if (a === -1) terms.push('-x^2');
    else terms.push(`${a}x^2`);

    if (b !== 0) {
        const sign = b > 0 ? '+' : '-';
        const absB = Math.abs(b);
        const bStr = absB === 1 ? 'x' : `${absB}x`;
        terms.push(`${sign} ${bStr}`);
    }
    if (c !== 0) {
        const sign = c > 0 ? '+' : '-';
        terms.push(`${sign} ${Math.abs(c)}`);
    }
    return terms.join(' ') + ' = 0';
}

// ---------- Генераторы коэффициентов ----------
function hasRequiredRoots(a, b, c) {
    if (a === 0 || b === 0 || c === 0) return false;
    const D = b * b - 4 * a * c;
    return D > 0;
}

function genDiscriminantCandidate(min, max, parity) {
    const a = randInt(min, max);
    if (a === 0) return null;
    const b = randInt(min, max);
    if (b === 0) return null;
    if (parity === 'even' && b % 2 !== 0) return null;
    if (parity === 'odd' && b % 2 === 0) return null;
    const c = randInt(min, max);
    if (!hasRequiredRoots(a, b, c)) return null;
    if (a + b + c === 0) return null;
    if (a - b + c === 0) return null;
    return { a, b, c };
}

function genSumZeroCandidate(min, max) {
    const a = randInt(min, max);
    if (a === 0) return null;
    const c = randInt(min, max);
    if (c === a) return null; 
    const b = -(a + c);
    if (b < min || b > max) return null;
    if (!hasRequiredRoots(a, b, c)) return null;
    return { a, b, c };
}

function genSumBCCandidate(min, max) {
    const a = randInt(min, max);
    if (a === 0) return null;
    const c = randInt(min, max);
    if (c === a) return null; 
    const b = a + c;
    if (b < min || b > max) return null;
    if (!hasRequiredRoots(a, b, c)) return null;
    return { a, b, c };
}

const METHODS = [
    { id: 'discriminantEven', title: 'Через сокращенный дискриминант', shortTitle: 'D, b чёт.', generate: (min, max) => genDiscriminantCandidate(min, max, 'even') },
    { id: 'discriminantOdd', title: 'Через обычный дискриминант', shortTitle: 'D, b нечёт.', generate: (min, max) => genDiscriminantCandidate(min, max, 'odd') },
    { id: 'sumZero', title: 'Через a + b + c = 0', shortTitle: 'a+b+c=0', generate: genSumZeroCandidate },
    { id: 'sumBC', title: 'Через a + c = b', shortTitle: 'a+c=b', generate: genSumBCCandidate }
];

// ---------- Решение уравнения (Текст) ----------
function solveEquationText(eq) {
    const { a, b, c, method } = eq;
    if (method === 'sumZero') {
        return `x₁ = 1,  x₂ = ${formatFraction(c, a)}`;
    }
    if (method === 'sumBC') {
        return `x₁ = -1,  x₂ = ${formatFraction(-c, a)}`;
    }
    if (method === 'discriminantEven') {
    const k = b / 2;
    const D4 = k * k - a * c;

    if (D4 < 0) return `D/4 = ${D4} < 0 — действительных корней нет`;
    if (D4 === 0) return `D/4 = 0,  x = ${formatFraction(-k, a)}`;

    const sqrtD4 = Math.sqrt(D4);

    if (Number.isInteger(sqrtD4)) {
        return `D/4 = ${D4},  x₁ = ${formatFraction(-k + sqrtD4, a)},  x₂ = ${formatFraction(-k - sqrtD4, a)}`;
    }

    return `D/4 = ${D4},  x₁ = (${-k} + √${D4}) / ${a},  x₂ = (${-k} - √${D4}) / ${a}`;
}
    // discriminantOdd
    const D = b * b - 4 * a * c;
    if (D < 0) return `D = ${D} < 0 — действительных корней нет`;
    if (D === 0) return `D = 0,  x = ${formatFraction(-b, 2 * a)}`;
    const sqrtD = Math.sqrt(D);
    if (Number.isInteger(sqrtD)) {
        return `D = ${D},  x₁ = ${formatFraction(-b + sqrtD, 2 * a)},  x₂ = ${formatFraction(-b - sqrtD, 2 * a)}`;
    }
    return `D = ${D},  x₁ = (${-b} + √${D}) / ${2 * a},  x₂ = (${-b} - √${D}) / ${2 * a}`;
}

// ---------- Решение уравнения (LaTeX) ----------
function solveEquationLatex(eq) {
    const { a, b, c, method } = eq;
    if (method === 'sumZero') {
        return `x_1 = 1, \\quad x_2 = ${formatFractionLatex(c, a)}`;
    }
    if (method === 'sumBC') {
        return `x_1 = -1, \\quad x_2 = ${formatFractionLatex(-c, a)}`;
    }
    if (method === 'discriminantEven') {
    const k = b / 2;
    const D4 = k * k - a * c;
    const label = '\\frac{D}{4}';

    if (D4 < 0) {
        return `${label} = ${D4} < 0 \\text{ — корней нет}`;
    }

    if (D4 === 0) {
        return `${label} = 0, \\quad x = ${formatFractionLatex(-k, a)}`;
    }

    const sqrtD4 = Math.sqrt(D4);

    if (Number.isInteger(sqrtD4)) {
        return `${label} = ${D4}, \\quad x_1 = ${formatFractionLatex(-k + sqrtD4, a)}, \\quad x_2 = ${formatFractionLatex(-k - sqrtD4, a)}`;
    }

    return `${label} = ${D4}, \\quad x_1 = \\frac{${-k} + \\sqrt{${D4}}}{${a}}, \\quad x_2 = \\frac{${-k} - \\sqrt{${D4}}}{${a}}`;
}
    // discriminantOdd
    const D = b * b - 4 * a * c;
    if (D < 0) return `D = ${D} < 0 \\text{ — корней нет}`;
    if (D === 0) return `D = 0, \\quad x = ${formatFractionLatex(-b, 2 * a)}`;
    const sqrtD = Math.sqrt(D);
    if (Number.isInteger(sqrtD)) {
        return `D = ${D}, \\quad x_1 = ${formatFractionLatex(-b + sqrtD, 2 * a)}, \\quad x_2 = ${formatFractionLatex(-b - sqrtD, 2 * a)}`;
    }
    return `D = ${D}, \\quad x_1 = \\frac{${-b} + \\sqrt{${D}}}{${2 * a}}, \\quad x_2 = \\frac{${-b} - \\sqrt{${D}}}{${2 * a}}`;
}

// ---------- Основная генерация ----------
function shuffleArray(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
}

function generateEquationSet(settings, n, shuffle) {
    const rawCounts = settings.map(s => (s.percent / 100) * n);
    const counts = rawCounts.map(Math.round);
    let diff = n - counts.reduce((sum, v) => sum + v, 0);

    let guard = 0;
    while (diff !== 0 && guard < 1000) {
        guard++;
        for (let i = 0; i < settings.length && diff !== 0; i++) {
            if (diff > 0 && settings[i].percent > 0) { counts[i]++; diff--; }
            else if (diff < 0 && counts[i] > 0) { counts[i]--; diff++; }
        }
    }

    const usedKeys = new Set();
    const equations = [];
    const warnings = [];

    settings.forEach((s, idx) => {
        const count = counts[idx];
        if (count <= 0) return;

        const methodDef = METHODS[idx];
        const min = s.min;
        const max = s.max;
        let generated = 0;
        let attempts = 0;
        const maxAttempts = Math.max(3000, count * 300);

        while (generated < count && attempts < maxAttempts) {
            attempts++;
            const candidate = methodDef.generate(min, max);
            if (!candidate) continue;
            const key = `${candidate.a}_${candidate.b}_${candidate.c}`;
            if (usedKeys.has(key)) continue;
            usedKeys.add(key);
            equations.push({ ...candidate, method: methodDef.id });
            generated++;
        }
        if (generated < count) {
            warnings.push(`Метод «${methodDef.title}»: удалось сгенерировать только ${generated} из ${count}.`);
        }
    });

    if (shuffle) shuffleArray(equations);
    equations.forEach((eq, i) => (eq.index = i + 1));
    return { equations, warnings };
}

// ---------- Экспорт в Word (.doc) ----------
function escapeHtml(str) {
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function exportToWord(equations) {
    if (!equations || equations.length === 0) return;
    // Используем ТЕКСТОВЫЕ функции для Word
    const equationsHtml = equations.map(eq => `<p>${eq.index}. ${escapeHtml(formatEquationText(eq.a, eq.b, eq.c))}</p>`).join('\n');
    const answersHtml = equations.map(eq => `<p>${eq.index}. ${escapeHtml(solveEquationText(eq))}</p>`).join('\n');

    const html = `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
<head>
<meta charset="utf-8">
<title>Квадратные уравнения</title>
<!--[if gte mso 9]><xml><w:WordDocument><w:View>Print</w:View><w:Zoom>100</w:Zoom><w:DoNotOptimizeForBrowser/></w:WordDocument></xml><![endif]-->
<style>body { font-family: 'Times New Roman', serif; font-size: 14pt; } h2 { font-size: 16pt; } .answers-heading { page-break-before: always; break-before: page; mso-break-before: page; } p { margin: 8pt 0; }</style>
</head>
<body>
<h2>Квадратные уравнения</h2>
${equationsHtml}
<h2 class="answers-heading">Ответы</h2>
${answersHtml}
</body>
</html>`;

    const blob = new Blob(['\ufeff', html], { type: 'application/msword' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'quadratic_equations.doc';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

// ---------- DOM / UI ----------
let currentEquations = [];

function getSettingsFromForm() {
    return METHODS.map(m => ({
        id: m.id,
        percent: Number(document.getElementById(`percent-${m.id}`).value) || 0,
        min: Number(document.getElementById(`min-${m.id}`).value),
        max: Number(document.getElementById(`max-${m.id}`).value)
    }));
}

function updateSumIndicator() {
    const settings = getSettingsFromForm();
    const sum = settings.reduce((s, m) => s + m.percent, 0);
    const el = document.getElementById('sumIndicator');
    el.textContent = `Сумма частот: ${sum}%`;
    el.className = 'sum-indicator ' + (sum === 100 ? 'ok' : 'bad');
    return sum === 100;
}

function showMessages(list, type) {
    const container = document.getElementById('messages');
    container.innerHTML = '';
    list.forEach(text => {
        const div = document.createElement('div');
        div.className = `message ${type}`;
        div.textContent = text;
        container.appendChild(div);
    });
}

function renderEquations(equations) {
    const panel = document.getElementById('equationsPanel');
    panel.innerHTML = '';

    equations.forEach(eq => {
        const item = document.createElement('div');
        item.className = 'equation-item';

        const index = document.createElement('span');
        index.className = 'equation-index';
        index.textContent = `${eq.index}.`;

        const text = document.createElement('span');
        text.className = 'equation-text';
        
        // Рендерим LaTeX, если доступен KaTeX
        if (window.katex) {
            katex.render(formatEquationLatex(eq.a, eq.b, eq.c), text, { throwOnError: false });
        } else {
            text.textContent = formatEquationText(eq.a, eq.b, eq.c);
        }

        const answer = document.createElement('span');
        answer.className = 'answer-text';
        
        if (window.katex) {
            katex.render(solveEquationLatex(eq), answer, { throwOnError: false });
        } else {
            answer.textContent = solveEquationText(eq);
        }

        item.appendChild(index);
        item.appendChild(text);
        item.appendChild(answer);
        panel.appendChild(item);
    });

    document.getElementById('resultsPanel').style.display = equations.length ? 'block' : 'none';
}

function handleGenerate() {
    const sumOk = updateSumIndicator();
    const errors = [];
    const settings = getSettingsFromForm();
    const n = Number(document.getElementById('countN').value);

    if (!sumOk) errors.push('Сумма частот всех методов должна быть равна 100%.');
    if (!Number.isFinite(n) || n < 1) errors.push('Количество уравнений (N) должно быть не меньше 1.');
    
    settings.forEach((s, idx) => {
        if (s.percent > 0 && s.min > s.max) {
            errors.push(`Метод «${METHODS[idx].title}»: значение "от" не может быть больше "до".`);
        }
    });

    if (errors.length) {
        showMessages(errors, 'error');
        return;
    }

    const shuffle = document.getElementById('shuffleCheckbox').checked;
    const { equations, warnings } = generateEquationSet(settings, n, shuffle);

    currentEquations = equations;
    renderEquations(equations);

    document.getElementById('toggleAnswersBtn').textContent = 'Показать ответы';
    document.getElementById('equationsPanel').classList.remove('answers-visible');
    document.getElementById('exportBtn').disabled = equations.length === 0;

    // Включаем кнопку копирования
    const copyBtn = document.getElementById('copyBtn');
    if (copyBtn) copyBtn.disabled = equations.length === 0;

    if (equations.length === 0) {
        showMessages(['Не удалось сгенерировать ни одного уравнения.'], 'error');
    } else if (warnings.length) {
        showMessages(warnings, 'warning');
    } else {
        showMessages([`Сгенерировано уравнений: ${equations.length}.`], 'success');
    }
}

function handleToggleAnswers() {
    const panel = document.getElementById('equationsPanel');
    const btn = document.getElementById('toggleAnswersBtn');
    const visible = panel.classList.toggle('answers-visible');
    btn.textContent = visible ? 'Скрыть ответы' : 'Показать ответы';
}

function handleExport() {
    exportToWord(currentEquations);
}

document.addEventListener('DOMContentLoaded', () => {
    METHODS.forEach(m => {
        document.getElementById(`percent-${m.id}`).addEventListener('input', updateSumIndicator);
    });
    updateSumIndicator();

    document.getElementById('generateBtn').addEventListener('click', handleGenerate);
    document.getElementById('toggleAnswersBtn').addEventListener('click', handleToggleAnswers);
    document.getElementById('exportBtn').addEventListener('click', handleExport);
});



