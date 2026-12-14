const STORAGE_KEY = 'math_6_sem_test_storage_v2';

function getSavedData() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        return raw ? JSON.parse(raw) : {};
    } catch (e) {
        return {};
    }
}

function saveAllInputs() {
    const data = getSavedData();
    document.querySelectorAll('input, select').forEach(el => {
        if (el.id) {
            data[el.id] = el.value;
        }
    });
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {}
}

function restoreAllInputs() {
    const data = getSavedData();
    document.querySelectorAll('input, select').forEach(el => {
        if (el.id && data[el.id] !== undefined) {
            el.value = data[el.id];
        }
    });

    const dateEl = document.getElementById('testDate');
    if (dateEl && !dateEl.value) {
        dateEl.value = new Date().toISOString().split('T')[0];
        saveAllInputs();
    }

    const infoEl = document.getElementById('headerStudentInfo');
    if (infoEl) {
        const name = (data.studentName || '').trim();
        const cls = (data.studentClass || '').trim();
        if (name || cls) {
            infoEl.textContent = `${name}${cls ? ' (' + cls + ')' : ''}`;
        }
    }
}

document.addEventListener('DOMContentLoaded', () => {
    restoreAllInputs();
    updateAllBadges();

    // Збереження при кожному вводі
    document.querySelectorAll('input, select').forEach(el => {
        el.addEventListener('input', () => {
            saveAllInputs();
            updateAllBadges();
        });
        el.addEventListener('change', () => {
            saveAllInputs();
            updateAllBadges();
        });
    });

    // Кнопки теоретичних підказок
    document.querySelectorAll('.btn-hint').forEach(btn => {
        btn.addEventListener('click', () => {
            const targetId = btn.getAttribute('data-target');
            const panel = document.getElementById(targetId);
            if (panel) {
                panel.classList.toggle('open');
            }
        });
    });

    // Кнопка старту на 1-му аркуші
    const btnStart = document.getElementById('btnStart');
    if (btnStart) {
        btnStart.addEventListener('click', (e) => {
            saveAllInputs();
            const name = document.getElementById('studentName').value.trim();
            const cls = document.getElementById('studentClass').value.trim();
            const warn = document.getElementById('warnMsg');
            if (!name || !cls) {
                e.preventDefault();
                if (warn) warn.style.display = 'block';
            }
        });
    }

    // Якщо це сторінка звіту (page8.html)
    if (document.getElementById('reportPrintable')) {
        renderReport();
        const btnRecalc = document.getElementById('btnRecalc');
        if (btnRecalc) btnRecalc.addEventListener('click', renderReport);

        const btnPdf = document.getElementById('btnDownloadPdf');
        if (btnPdf) btnPdf.addEventListener('click', exportPdf);
    }
});

// --- Математичні парсери ---
function val(data, id) {
    return (data[id] || '').trim();
}

function parseNumList(str) {
    if (!str) return [];
    return str
        .split(/[,;\s]+/)
        .map(s => s.trim())
        .filter(s => s !== '' && !isNaN(Number(s)))
        .map(Number);
}

function sameSet(arr1, arr2) {
    const s1 = new Set(arr1);
    const s2 = new Set(arr2);
    if (s1.size !== s2.size) return false;
    for (const x of s1) {
        if (!s2.has(x)) return false;
    }
    return true;
}

function parseMath(raw) {
    if (!raw) return NaN;
    let s = raw.trim().replace(',', '.').replace(/\s+/g, ' ');
    if (!s) return NaN;

    const mixed = s.match(/^([+-]?\d+)\s+(\d+)\/(\d+)$/);
    if (mixed) {
        const w = parseFloat(mixed[1]);
        const n = parseFloat(mixed[2]);
        const d = parseFloat(mixed[3]);
        return d === 0 ? NaN : (w >= 0 ? w + n / d : w - n / d);
    }

    const frac = s.match(/^([+-]?\d+)\/(\d+)$/);
    if (frac) {
        const n = parseFloat(frac[1]);
        const d = parseFloat(frac[2]);
        return d === 0 ? NaN : n / d;
    }

    const num = Number(s);
    return isNaN(num) ? NaN : num;
}

function eq(a, b) {
    return !isNaN(a) && !isNaN(b) && Math.abs(a - b) < 1e-5;
}

// --- Оцінювання 6 розділів (по 12 балів кожен) ---
function evaluateAll() {
    const d = getSavedData();
    const sections = [];

    // РОЗДІЛ 1
    {
        const items = [];
        const c2 = sameSet(parseNumList(val(d, 't1_1_2')), [234, 360, 728]);
        const c3 = sameSet(parseNumList(val(d, 't1_1_3')), [234, 360, 945]);
        const c5 = sameSet(parseNumList(val(d, 't1_1_5')), [125, 360, 415, 945]);
        const c9 = sameSet(parseNumList(val(d, 't1_1_9')), [234, 360, 945]);
        const c10 = sameSet(parseNumList(val(d, 't1_1_10')), [360]);
        const p1 = ([c2, c3, c5, c9, c10].filter(Boolean).length / 5) * 2;
        items.push({ label: '1. Подільність на 2, 3, 5, 9, 10', pts: p1, max: 2, ans: `2: [${val(d,'t1_1_2')||'—'}]; 3: [${val(d,'t1_1_3')||'—'}]; 5: [${val(d,'t1_1_5')||'—'}]; 9: [${val(d,'t1_1_9')||'—'}]; 10: [${val(d,'t1_1_10')||'—'}]` });

        const okDigit3 = (s) => {
            const arr = parseNumList(s);
            return arr.length > 0 && arr.every(x => [0, 3, 6, 9].includes(x));
        };
        const p2 = ([okDigit3(val(d, 't1_2_a')), okDigit3(val(d, 't1_2_b')), okDigit3(val(d, 't1_2_c'))].filter(Boolean).length / 3) * 2;
        items.push({ label: '2. Підбір цифри для подільності на 3', pts: p2, max: 2, ans: `24*: ${val(d,'t1_2_a')||'—'}; 5*1: ${val(d,'t1_2_b')||'—'}; 73*5: ${val(d,'t1_2_c')||'—'}` });

        const n3 = parseNumList(val(d, 't1_3_nums'));
        const exp3 = val(d, 't1_3_exp');
        let p3 = 0;
        if (sameSet(n3, [126, 225, 342])) p3 += 1.5;
        else if (n3.length > 0 && n3.every(x => [126, 225, 342].includes(x))) p3 += 0.75;
        if (exp3.length >= 4) p3 += 0.5;
        items.push({ label: '3. Кратність числу 9 та пояснення', pts: p3, max: 2, ans: `${val(d,'t1_3_nums')||'—'} (${exp3||'без пояснення'})` });

        const v4 = val(d, 't1_4').toLowerCase();
        const ok4 = ['немає', 'жодного', 'не існує', 'пусто', 'ні', '-', '—', '0'].some(w => v4 === w || v4.includes('нема'));
        items.push({ label: '4. Натуральні значення цифри а для 47а', pts: ok4 ? 2 : 0, max: 2, ans: val(d, 't1_4') || '—' });

        const n5 = parseNumList(val(d, 't1_5')).filter(x => Number.isInteger(x) && x >= 1000 && x <= 9999 && x % 30 === 0);
        const p5 = (Math.min(new Set(n5).size, 3) / 3) * 2;
        items.push({ label: '5. Три чотирицифрові числа, кратні 2, 3 і 5', pts: p5, max: 2, ans: val(d, 't1_5') || '—' });

        const v6a = Number(val(d, 't1_6_a'));
        const v6b = Number(val(d, 't1_6_b'));
        const ok6 = (x) => Number.isInteger(x) && x >= 1000 && x <= 9999 && x % 30 === 0 && String(x).includes('42');
        let p6 = 0;
        if (ok6(v6a)) p6 += 1;
        if (ok6(v6b) && v6b !== v6a) p6 += 1;
        items.push({ label: '6. Два варіанти числа з 42, кратні 2, 3 і 5', pts: p6, max: 2, ans: `${val(d,'t1_6_a')||'—'}, ${val(d,'t1_6_b')||'—'}` });

        sections.push({ id: 1, title: 'Розділ 1. Ознаки подільності', items });
    }

    // РОЗДІЛ 2
    {
        const items = [];
        const p1 = (eq(parseMath(val(d, 't2_1_a')), 12) ? 1 : 0) + (eq(parseMath(val(d, 't2_1_b')), 14) ? 1 : 0);
        items.push({ label: '1. НСД чисел (24 і 36; 42 і 56)', pts: p1, max: 2, ans: `${val(d,'t2_1_a')||'—'}; ${val(d,'t2_1_b')||'—'}` });

        const p2 = (eq(parseMath(val(d, 't2_2_a')), 36) ? 1 : 0) + (eq(parseMath(val(d, 't2_2_b')), 60) ? 1 : 0);
        items.push({ label: '2. НСК чисел (12 і 18; 15 і 20)', pts: p2, max: 2, ans: `${val(d,'t2_2_a')||'—'}; ${val(d,'t2_2_b')||'—'}` });

        const okFac = (s, target) => {
            const parts = s.split(/[*·×xX\s,]+/).map(Number).filter(n => !isNaN(n) && n > 1);
            return parts.length >= 2 && parts.reduce((a, b) => a * b, 1) === target && parts.every(p => [2, 3, 5, 7, 11, 13].includes(p));
        };
        let p3 = 0;
        if (okFac(val(d, 't2_3_84'), 84)) p3 += 0.5;
        if (okFac(val(d, 't2_3_126'), 126)) p3 += 0.5;
        if (eq(parseMath(val(d, 't2_3_nsd')), 42)) p3 += 1;
        items.push({ label: '3. Розклад 84 і 126 та їхній НСД', pts: p3, max: 2, ans: `84=${val(d,'t2_3_84')||'—'}; 126=${val(d,'t2_3_126')||'—'}; НСД=${val(d,'t2_3_nsd')||'—'}` });

        const p4 = (eq(parseMath(val(d, 't2_4_nsd')), 12) ? 1 : 0) + (eq(parseMath(val(d, 't2_4_nsk')), 180) ? 1 : 0);
        items.push({ label: '4. НСД і НСК чисел 36 і 60', pts: p4, max: 2, ans: `НСД=${val(d,'t2_4_nsd')||'—'}; НСК=${val(d,'t2_4_nsk')||'—'}` });

        let p5 = 0;
        if (eq(parseMath(val(d, 't2_5_sets')), 12)) p5 += 1;
        if (eq(parseMath(val(d, 't2_5_notebooks')), 4)) p5 += 0.5;
        if (eq(parseMath(val(d, 't2_5_pens')), 5)) p5 += 0.5;
        items.push({ label: '5. Задача про однакові набори', pts: p5, max: 2, ans: `наборів: ${val(d,'t2_5_sets')||'—'}, зош.: ${val(d,'t2_5_notebooks')||'—'}, ручок: ${val(d,'t2_5_pens')||'—'}` });

        const p6 = eq(parseMath(val(d, 't2_6')), 72) ? 2 : 0;
        items.push({ label: '6. Задача про два автобуси', pts: p6, max: 2, ans: `${val(d,'t2_6')||'—'} хв` });

        sections.push({ id: 2, title: 'Розділ 2. НСД і НСК', items });
    }

    // РОЗДІЛ 3
    {
        const items = [];
        const p1 = (eq(parseMath(val(d, 't3_1_a')), 5/7) ? 1 : 0) + (eq(parseMath(val(d, 't3_1_b')), 5/11) ? 1 : 0);
        items.push({ label: '1. Дроби з однаковими знаменниками', pts: p1, max: 2, ans: `${val(d,'t3_1_a')||'—'}; ${val(d,'t3_1_b')||'—'}` });

        const p2 = (eq(parseMath(val(d, 't3_2_a')), 5/6) ? 1 : 0) + (eq(parseMath(val(d, 't3_2_b')), 5/8) ? 1 : 0);
        items.push({ label: '2. Дроби з різними знаменниками', pts: p2, max: 2, ans: `${val(d,'t3_2_a')||'—'}; ${val(d,'t3_2_b')||'—'}` });

        const p3 = (eq(parseMath(val(d, 't3_3_a')), 29/36) ? 1 : 0) + (eq(parseMath(val(d, 't3_3_b')), 23/45) ? 1 : 0);
        items.push({ label: '3. Додавання і віднімання дробів', pts: p3, max: 2, ans: `${val(d,'t3_3_a')||'—'}; ${val(d,'t3_3_b')||'—'}` });

        const p4 = eq(parseMath(val(d, 't3_4')), 1.25) ? 2 : 0;
        items.push({ label: '4. Вираз 3/4 + 5/6 − 1/3', pts: p4, max: 2, ans: val(d, 't3_4') || '—' });

        const p5 = eq(parseMath(val(d, 't3_5')), 1.25) ? 2 : 0;
        items.push({ label: '5. Вираз 2 1/3 − 1 5/6 + 3/4', pts: p5, max: 2, ans: val(d, 't3_5') || '—' });

        const p6 = eq(parseMath(val(d, 't3_6')), 9/40) ? 2 : 0;
        items.push({ label: '6. Задача про маршрут туристів', pts: p6, max: 2, ans: val(d, 't3_6') || '—' });

        sections.push({ id: 3, title: 'Розділ 3. Додавання і віднімання звичайних дробів', items });
    }

    // РОЗДІЛ 4
    {
        const items = [];
        const p1 = (eq(parseMath(val(d, 't4_1_a')), 6/35) ? 1 : 0) + (eq(parseMath(val(d, 't4_1_b')), 1/6) ? 1 : 0);
        items.push({ label: '1. Множення звичайних дробів', pts: p1, max: 2, ans: `${val(d,'t4_1_a')||'—'}; ${val(d,'t4_1_b')||'—'}` });

        const p2 = (eq(parseMath(val(d, 't4_2_a')), 15/8) ? 1 : 0) + (eq(parseMath(val(d, 't4_2_b')), 3/4) ? 1 : 0);
        items.push({ label: '2. Ділення звичайних дробів', pts: p2, max: 2, ans: `${val(d,'t4_2_a')||'—'}; ${val(d,'t4_2_b')||'—'}` });

        const p3 = (eq(parseMath(val(d, 't4_3_a')), 1) ? 1 : 0) + (eq(parseMath(val(d, 't4_3_b')), 2) ? 1 : 0);
        items.push({ label: '3. Множення і ділення мішаних чисел', pts: p3, max: 2, ans: `${val(d,'t4_3_a')||'—'}; ${val(d,'t4_3_b')||'—'}` });

        const p4 = eq(parseMath(val(d, 't4_4')), 0.5) ? 2 : 0;
        items.push({ label: '4. Вираз 5/8 · 4/15 + 1/3', pts: p4, max: 2, ans: val(d, 't4_4') || '—' });

        const p5 = eq(parseMath(val(d, 't4_5')), 1) ? 2 : 0;
        items.push({ label: '5. Вираз (3/4 − 1/6) · 12/7', pts: p5, max: 2, ans: val(d, 't4_5') || '—' });

        const p6 = eq(parseMath(val(d, 't4_6')), 21/20) ? 2 : 0;
        items.push({ label: '6. Вираз (2 1/4 : 1 1/2) · (3/5 + 1/10)', pts: p6, max: 2, ans: val(d, 't4_6') || '—' });

        sections.push({ id: 4, title: 'Розділ 4. Множення та ділення звичайних дробів', items });
    }

    // РОЗДІЛ 5
    {
        const items = [];
        const p1 = (eq(parseMath(val(d, 't5_1_a')), 12) ? 1 : 0) + (eq(parseMath(val(d, 't5_1_b')), 18) ? 1 : 0);
        items.push({ label: '1. Знаходження дробу від числа', pts: p1, max: 2, ans: `${val(d,'t5_1_a')||'—'}; ${val(d,'t5_1_b')||'—'}` });

        const p2 = (eq(parseMath(val(d, 't5_2_a')), 48) ? 1 : 0) + (eq(parseMath(val(d, 't5_2_b')), 27) ? 1 : 0);
        items.push({ label: '2. Знаходження числа за його дробом', pts: p2, max: 2, ans: `${val(d,'t5_2_a')||'—'}; ${val(d,'t5_2_b')||'—'}` });

        const p3 = eq(parseMath(val(d, 't5_3')), 90) ? 2 : 0;
        items.push({ label: '3. Задача про бібліотечні книжки', pts: p3, max: 2, ans: val(d, 't5_3') || '—' });

        const p4 = eq(parseMath(val(d, 't5_4')), 30) ? 2 : 0;
        items.push({ label: '4. Задача про довжину маршруту', pts: p4, max: 2, ans: `${val(d,'t5_4')||'—'} км` });

        const p5 = eq(parseMath(val(d, 't5_5')), 144) ? 2 : 0;
        items.push({ label: '5. Задача про яблука в магазині', pts: p5, max: 2, ans: `${val(d,'t5_5')||'—'} кг` });

        const p6 = eq(parseMath(val(d, 't5_6')), 60) ? 2 : 0;
        items.push({ label: '6. Задача про сторінки книжки', pts: p6, max: 2, ans: `${val(d,'t5_6')||'—'} стор.` });

        sections.push({ id: 5, title: 'Розділ 5. Знаходження дробу від числа та числа за його дробом', items });
    }

    // РОЗДІЛ 6
    {
        const items = [];
        const c1 = eq(parseMath(val(d, 't6_1_a')), 3);
        const c2 = eq(parseMath(val(d, 't6_1_b')), 5/7);
        const c3 = eq(parseMath(val(d, 't6_1_c')), 3);
        const p1 = ([c1, c2, c3].filter(Boolean).length / 3) * 2;
        items.push({ label: '1. Значення відношень', pts: p1, max: 2, ans: `${val(d,'t6_1_a')||'—'}; ${val(d,'t6_1_b')||'—'}; ${val(d,'t6_1_c')||'—'}` });

        const p2 = (eq(parseMath(val(d, 't6_2_a')), 4) ? 1 : 0) + (eq(parseMath(val(d, 't6_2_b')), 6) ? 1 : 0);
        items.push({ label: '2. Невідомий член пропорції', pts: p2, max: 2, ans: `x=${val(d,'t6_2_a')||'—'}; x=${val(d,'t6_2_b')||'—'}` });

        const p3 = (val(d, 't6_3_a') === 'так' ? 1 : 0) + (val(d, 't6_3_b') === 'ні' ? 1 : 0);
        items.push({ label: '3. Перевірка рівностей на пропорцію', pts: p3, max: 2, ans: `${val(d,'t6_3_a')||'—'}; ${val(d,'t6_3_b')||'—'}` });

        const p4 = (eq(parseMath(val(d, 't6_4_a')), 15) ? 1 : 0) + (eq(parseMath(val(d, 't6_4_b')), 15) ? 1 : 0);
        items.push({ label: "4. Розв'язування рівнянь", pts: p4, max: 2, ans: `x=${val(d,'t6_4_a')||'—'}; x=${val(d,'t6_4_b')||'—'}` });

        const p5 = eq(parseMath(val(d, 't6_5')), 1500) ? 2 : 0;
        items.push({ label: '5. Задача про порції напою', pts: p5, max: 2, ans: `${val(d,'t6_5')||'—'} мл` });

        const p6 = eq(parseMath(val(d, 't6_6')), 40) ? 2 : 0;
        items.push({ label: '6. Задача на масштаб карти', pts: p6, max: 2, ans: `${val(d,'t6_6')||'—'} км` });

        sections.push({ id: 6, title: 'Розділ 6. Відношення та пропорції', items });
    }

    sections.forEach(sec => {
        const sum = sec.items.reduce((a, b) => a + b.pts, 0);
        sec.raw = Math.round(sum * 10) / 10;
        const filled = sec.items.some(it => it.ans.replace(/[—;:\s]/g, '').length > 0);
        sec.grade = (!filled && sum === 0) ? 0 : Math.max(1, Math.min(12, Math.round(sum)));
    });

    return { data: d, sections };
}

function updateAllBadges() {
    const { sections } = evaluateAll();
    sections.forEach(sec => {
        const badge = document.getElementById(`gradeBadge${sec.id}`);
        if (badge) {
            badge.textContent = `Оцінка: ${sec.grade} / 12`;
        }
    });
}

function levelText(g) {
    if (g === 0) return 'Не виконано';
    if (g >= 10) return 'Високий';
    if (g >= 7) return 'Достатній';
    if (g >= 4) return 'Середній';
    return 'Початковий';
}

function renderReport() {
    const { data, sections } = evaluateAll();
    document.getElementById('outName').textContent = val(data, 'studentName') || 'Не вказано';
    document.getElementById('outClass').textContent = val(data, 'studentClass') || 'Не вказано';
    document.getElementById('outDate').textContent = val(data, 'testDate') || new Date().toLocaleDateString('uk-UA');

    const tbody = document.getElementById('gradesBody');
    tbody.innerHTML = '';

    let total = 0;
    sections.forEach(sec => {
        total += sec.grade;
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${sec.id}</td>
            <td><strong>${sec.title}</strong></td>
            <td>${sec.raw} / 12</td>
            <td class="td-grade">${sec.grade}</td>
            <td>${levelText(sec.grade)}</td>
        `;
        tbody.appendChild(tr);
    });

    document.getElementById('outAvg').textContent = (total / 6).toFixed(1);

    const details = document.getElementById('detailsContainer');
    details.innerHTML = '';

    sections.forEach(sec => {
        const div = document.createElement('div');
        div.className = 'detail-card';
        const rows = sec.items.map(it => {
            const ok = it.pts >= it.max - 0.01;
            const pts = Math.round(it.pts * 10) / 10;
            return `<li><span>${it.label}: <em>${it.ans}</em></span><span class="${ok ? 'ok' : 'bad'}">${pts} / ${it.max} б.</span></li>`;
        }).join('');
        div.innerHTML = `<h4><span>${sec.title}</span><span>Оцінка: ${sec.grade} / 12</span></h4><ul>${rows}</ul>`;
        details.appendChild(div);
    });
}

function exportPdf() {
    renderReport();
    const { data } = evaluateAll();
    const el = document.getElementById('reportPrintable');
    const safeName = (val(data, 'studentName') || 'Uchen').replace(/\s+/g, '_');
    const filename = `Zvit_Matematyka_6_klas_${safeName}.pdf`;

    if (typeof html2pdf !== 'undefined') {
        html2pdf().set({
            margin: [10, 10, 10, 10],
            filename: filename,
            image: { type: 'jpeg', quality: 0.98 },
            html2canvas: { scale: 2, useCORS: true },
            jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
        }).from(el).save();
    } else {
        window.print();
    }
}
