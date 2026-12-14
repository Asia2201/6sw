// Логіка навігації, підказок, перевірки відповідей (6 оцінок по 12 балів) та PDF-звіту

document.addEventListener('DOMContentLoaded', () => {
    const dateInput = document.getElementById('testDate');
    if (dateInput && !dateInput.value) {
        const today = new Date().toISOString().split('T')[0];
        dateInput.value = today;
    }

    // Навігація по вкладках
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const targetPage = parseInt(btn.getAttribute('data-page'), 10);
            goToPage(targetPage);
        });
    });

    // Кнопка старту на 1 аркуші
    document.getElementById('startTestBtn').addEventListener('click', () => {
        if (validateStudentInfo()) {
            goToPage(2);
        }
    });

    // Кнопка завершення на 7 аркуші
    document.getElementById('finishTestBtn').addEventListener('click', () => {
        goToPage(8);
    });

    // Кнопка завантаження PDF
    document.getElementById('downloadPdfBtn').addEventListener('click', downloadReportPDF);

    // Автозбереження та оновлення оцінок при введенні
    document.querySelectorAll('input, select').forEach(el => {
        el.addEventListener('input', () => {
            saveState();
            updateLivePills();
        });
        el.addEventListener('change', () => {
            saveState();
            updateLivePills();
        });
    });

    loadState();
    updateLivePills();
});

function validateStudentInfo() {
    const name = document.getElementById('studentName').value.trim();
    const sClass = document.getElementById('studentClass').value.trim();
    const errBox = document.getElementById('formError');

    if (!name || !sClass) {
        errBox.hidden = false;
        return false;
    }
    errBox.hidden = true;
    return true;
}

function goToPage(pageNum) {
    if (pageNum > 1 && !validateStudentInfo()) {
        pageNum = 1;
    }

    document.querySelectorAll('.sheet').forEach(s => s.classList.remove('active'));
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));

    const targetSheet = document.getElementById(`sheet-${pageNum}`);
    const targetBtn = document.querySelector(`.tab-btn[data-page="${pageNum}"]`);

    if (targetSheet) targetSheet.classList.add('active');
    if (targetBtn) targetBtn.classList.add('active');

    if (pageNum === 8) {
        recalculateAll();
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function toggleHint(hintId) {
    const el = document.getElementById(hintId);
    if (el) {
        el.hidden = !el.hidden;
    }
}

// --- Допоміжні математичні парсери ---

function parseNumberList(str) {
    if (!str) return [];
    return str
        .split(/[,;\s]+/)
        .map(s => s.trim())
        .filter(s => s.length > 0 && !isNaN(Number(s)))
        .map(s => Number(s));
}

function setsEqual(arrA, arrB) {
    const setA = new Set(arrA);
    const setB = new Set(arrB);
    if (setA.size !== setB.size) return false;
    for (const item of setA) {
        if (!setB.has(item)) return false;
    }
    return true;
}

// Парсер дробів, мішаних чисел та десяткових дробів у числове значення (float)
function parseMathValue(raw) {
    if (!raw) return NaN;
    let s = raw.trim().replace(',', '.').replace(/\s+/g, ' ');
    if (!s) return NaN;

    // Мішане число типу "1 1/4" або "-2 3/5"
    const mixedMatch = s.match(/^([+-]?\d+)\s+(\d+)\/(\d+)$/);
    if (mixedMatch) {
        const whole = parseFloat(mixedMatch[1]);
        const num = parseFloat(mixedMatch[2]);
        const den = parseFloat(mixedMatch[3]);
        if (den === 0) return NaN;
        return whole >= 0 ? whole + num / den : whole - num / den;
    }

    // Звичайний дріб типу "5/7"
    const fracMatch = s.match(/^([+-]?\d+)\/(\d+)$/);
    if (fracMatch) {
        const num = parseFloat(fracMatch[1]);
        const den = parseFloat(fracMatch[2]);
        if (den === 0) return NaN;
        return num / den;
    }

    // Звичайне або десяткове число
    const val = Number(s);
    return isNaN(val) ? NaN : val;
}

function approxEqual(val1, val2, eps = 1e-5) {
    if (isNaN(val1) || isNaN(val2)) return false;
    return Math.abs(val1 - val2) < eps;
}

function getVal(id) {
    const el = document.getElementById(id);
    return el ? el.value.trim() : '';
}

// --- Оцінювання 6 розділів (кожен розділ = 6 завдань по 2 бали = 12 балів) ---

function evaluateSections() {
    const sections = [];

    // РОЗДІЛ 1. ОЗНАКИ ПОДІЛЬНОСТІ
    {
        const items = [];
        // 1.1: 125, 234, 360, 415, 728, 945
        const c2 = setsEqual(parseNumberList(getVal('t1_1_2')), [234, 360, 728]);
        const c3 = setsEqual(parseNumberList(getVal('t1_1_3')), [234, 360, 945]);
        const c5 = setsEqual(parseNumberList(getVal('t1_1_5')), [125, 360, 415, 945]);
        const c9 = setsEqual(parseNumberList(getVal('t1_1_9')), [234, 360, 945]);
        const c10 = setsEqual(parseNumberList(getVal('t1_1_10')), [360]);
        const sub1 = [c2, c3, c5, c9, c10].filter(Boolean).length / 5;
        items.push({ label: 'Завдання 1 (подільність на 2, 3, 5, 9, 10)', pts: sub1 * 2, max: 2, user: `на 2: [${getVal('t1_1_2') || '—'}]; на 3: [${getVal('t1_1_3') || '—'}]; на 5: [${getVal('t1_1_5') || '—'}]; на 9: [${getVal('t1_1_9') || '—'}]; на 10: [${getVal('t1_1_10') || '—'}]` });

        // 1.2: 24* -> {0,3,6,9}; 5*1 -> {0,3,6,9}; 73*5 -> {0,3,6,9}
        const checkDigit3 = (str) => {
            const nums = parseNumberList(str);
            if (nums.length === 0) return false;
            return nums.every(d => [0, 3, 6, 9].includes(d));
        };
        const sub2 = [checkDigit3(getVal('t1_2_a')), checkDigit3(getVal('t1_2_b')), checkDigit3(getVal('t1_2_c'))].filter(Boolean).length / 3;
        items.push({ label: 'Завдання 2 (підбір цифри для подільності на 3)', pts: sub2 * 2, max: 2, user: `24*: ${getVal('t1_2_a') || '—'}; 5*1: ${getVal('t1_2_b') || '—'}; 73*5: ${getVal('t1_2_c') || '—'}` });

        // 1.3: 126, 225, 342 (кратні 9), 455 (ні)
        const nums3 = parseNumberList(getVal('t1_3_nums'));
        const exp3 = getVal('t1_3_exp');
        let pts3 = 0;
        if (setsEqual(nums3, [126, 225, 342])) pts3 += 1.5;
        else if (nums3.length > 0 && nums3.every(n => [126, 225, 342].includes(n))) pts3 += 0.75;
        if (exp3.length >= 5) pts3 += 0.5;
        items.push({ label: 'Завдання 3 (кратність числу 9 та пояснення)', pts: pts3, max: 2, user: `${getVal('t1_3_nums') || '—'} (${exp3 || 'без пояснення'})` });

        // 1.4: 47а ділиться на 5 і на 3 -> а = 0 або а = 5 -> 4+7+0=11 (ні), 4+7+5=16 (ні). Чекайте! 4+7=11 -> 11+0=11, 11+5=16? Або якщо 47а -> немає натуральних значень, або 4+7+а -> 12, 15, 18 -> а = 1, 4, 7 (для 3), а для 5 тільки 0 або 5. Тобто жодного! Або якщо 4+7+а=15 -> а=4 (не діл на 5). Якщо учень пише "немає" / "жодного" / "0" (якщо вважає 0) або пояснює — перевіряємо гнучко.
        const v4 = getVal('t1_4').toLowerCase();
        const noSol = ['немає', 'жодного', 'не існує', 'пусто', 'ні', '-', '—', '0'].some(w => v4 === w || v4.includes('нема'));
        items.push({ label: 'Завдання 4 (значення цифри а для 47а)', pts: noSol ? 2 : 0, max: 2, user: getVal('t1_4') || '—' });

        // 1.5: три чотирицифрові числа, кратні 30
        const nums5 = parseNumberList(getVal('t1_5'));
        const valid5 = nums5.filter(n => Number.isInteger(n) && n >= 1000 && n <= 9999 && n % 30 === 0);
        const uniqueValid5 = new Set(valid5);
        const pts5 = Math.min(uniqueValid5.size, 3) / 3 * 2;
        items.push({ label: 'Завдання 5 (три чотирицифрові числа, кратні 2, 3 і 5)', pts: pts5, max: 2, user: getVal('t1_5') || '—' });

        // 1.6: *42* -> 3420, 6420, 9420 (або 4200, 4230, 4260, 4290 якщо 42**)
        const v6a = Number(getVal('t1_6_a'));
        const v6b = Number(getVal('t1_6_b'));
        const isGood6 = (n) => Number.isInteger(n) && n >= 1000 && n <= 9999 && n % 30 === 0 && String(n).includes('42');
        let pts6 = 0;
        if (isGood6(v6a)) pts6 += 1;
        if (isGood6(v6b) && v6b !== v6a) pts6 += 1;
        items.push({ label: 'Завдання 6 (два варіанти числа з 42, кратні 2, 3 і 5)', pts: pts6, max: 2, user: `${getVal('t1_6_a') || '—'}, ${getVal('t1_6_b') || '—'}` });

        sections.push({ id: 1, title: 'Розділ 1. Ознаки подільності', items });
    }

    // РОЗДІЛ 2. НСД І НСК
    {
        const items = [];
        // 2.1: НСД(24,36)=12; НСД(42,56)=14
        const s1 = (approxEqual(parseMathValue(getVal('t2_1_a')), 12) ? 1 : 0) + (approxEqual(parseMathValue(getVal('t2_1_b')), 14) ? 1 : 0);
        items.push({ label: 'Завдання 1 (НСД чисел)', pts: s1, max: 2, user: `НСД(24;36)=${getVal('t2_1_a') || '—'}; НСД(42;56)=${getVal('t2_1_b') || '—'}` });

        // 2.2: НСК(12,18)=36; НСК(15,20)=60
        const s2 = (approxEqual(parseMathValue(getVal('t2_2_a')), 36) ? 1 : 0) + (approxEqual(parseMathValue(getVal('t2_2_b')), 60) ? 1 : 0);
        items.push({ label: 'Завдання 2 (НСК чисел)', pts: s2, max: 2, user: `НСК(12;18)=${getVal('t2_2_a') || '—'}; НСК(15;20)=${getVal('t2_2_b') || '—'}` });

        // 2.3: 84 = 2*2*3*7, 126 = 2*3*3*7, НСД = 42
        const checkFactors = (str, target) => {
            const parts = str.split(/[*·×xX\s,]+/).map(Number).filter(n => !isNaN(n) && n > 1);
            if (parts.length < 2) return false;
            const prod = parts.reduce((a, b) => a * b, 1);
            const primes = [2, 3, 5, 7, 11, 13];
            return prod === target && parts.every(p => primes.includes(p));
        };
        let s3 = 0;
        if (checkFactors(getVal('t2_3_84'), 84)) s3 += 0.5;
        if (checkFactors(getVal('t2_3_126'), 126)) s3 += 0.5;
        if (approxEqual(parseMathValue(getVal('t2_3_nsd')), 42)) s3 += 1;
        items.push({ label: 'Завдання 3 (розклад 84 і 126 та НСД)', pts: s3, max: 2, user: `84=${getVal('t2_3_84') || '—'}; 126=${getVal('t2_3_126') || '—'}; НСД=${getVal('t2_3_nsd') || '—'}` });

        // 2.4: НСД(36,60)=12, НСК(36,60)=180
        const s4 = (approxEqual(parseMathValue(getVal('t2_4_nsd')), 12) ? 1 : 0) + (approxEqual(parseMathValue(getVal('t2_4_nsk')), 180) ? 1 : 0);
        items.push({ label: 'Завдання 4 (НСД і НСК чисел 36 і 60)', pts: s4, max: 2, user: `НСД=${getVal('t2_4_nsd') || '—'}; НСК=${getVal('t2_4_nsk') || '—'}` });

        // 2.5: 12 наборів, 4 зошити, 5 ручок
        let s5 = 0;
        if (approxEqual(parseMathValue(getVal('t2_5_sets')), 12)) s5 += 1;
        if (approxEqual(parseMathValue(getVal('t2_5_notebooks')), 4)) s5 += 0.5;
        if (approxEqual(parseMathValue(getVal('t2_5_pens')), 5)) s5 += 0.5;
        items.push({ label: 'Завдання 5 (задача на набори зошитів і ручок)', pts: s5, max: 2, user: `наборів: ${getVal('t2_5_sets') || '—'}, зошитів: ${getVal('t2_5_notebooks') || '—'}, ручок: ${getVal('t2_5_pens') || '—'}` });

        // 2.6: НСК(24, 36) = 72 хв
        const s6 = approxEqual(parseMathValue(getVal('t2_6')), 72) ? 2 : 0;
        items.push({ label: 'Завдання 6 (задача про автобуси)', pts: s6, max: 2, user: `${getVal('t2_6') || '—'} хв` });

        sections.push({ id: 2, title: 'Розділ 2. НСД і НСК', items });
    }

    // РОЗДІЛ 3. ДОДАВАННЯ І ВІДНІМАННЯ ЗВИЧАЙНИХ ДРОБІВ
    {
        const items = [];
        // 3.1: 5/7 та 5/11
        const s1 = (approxEqual(parseMathValue(getVal('t3_1_a')), 5/7) ? 1 : 0) + (approxEqual(parseMathValue(getVal('t3_1_b')), 5/11) ? 1 : 0);
        items.push({ label: 'Завдання 1 (дроби з однаковими знаменниками)', pts: s1, max: 2, user: `${getVal('t3_1_a') || '—'}; ${getVal('t3_1_b') || '—'}` });

        // 3.2: 2/3+1/6 = 5/6; 7/8-1/4 = 5/8
        const s2 = (approxEqual(parseMathValue(getVal('t3_2_a')), 5/6) ? 1 : 0) + (approxEqual(parseMathValue(getVal('t3_2_b')), 5/8) ? 1 : 0);
        items.push({ label: 'Завдання 2 (дроби з різними знаменниками)', pts: s2, max: 2, user: `${getVal('t3_2_a') || '—'}; ${getVal('t3_2_b') || '—'}` });

        // 3.3: 5/12+7/18 = 29/36; 11/15-2/9 = 23/45
        const s3 = (approxEqual(parseMathValue(getVal('t3_3_a')), 29/36) ? 1 : 0) + (approxEqual(parseMathValue(getVal('t3_3_b')), 23/45) ? 1 : 0);
        items.push({ label: 'Завдання 3 (додавання і віднімання дробів)', pts: s3, max: 2, user: `${getVal('t3_3_a') || '—'}; ${getVal('t3_3_b') || '—'}` });

        // 3.4: 3/4 + 5/6 - 1/3 = 9/12 + 10/12 - 4/12 = 15/12 = 5/4 = 1 1/4
        const s4 = approxEqual(parseMathValue(getVal('t3_4')), 1.25) ? 2 : 0;
        items.push({ label: 'Завдання 4 (значення виразу 3/4 + 5/6 − 1/3)', pts: s4, max: 2, user: getVal('t3_4') || '—' });

        // 3.5: 2 1/3 - 1 5/6 + 3/4 = 2 4/12 - 1 10/12 + 9/12 = 1 3/12 = 1 1/4
        const s5 = approxEqual(parseMathValue(getVal('t3_5')), 1.25) ? 2 : 0;
        items.push({ label: 'Завдання 5 (обчислення з мішаними числами)', pts: s5, max: 2, user: getVal('t3_5') || '—' });

        // 3.6: 1 - (3/8 + 2/5) = 1 - 31/40 = 9/40
        const s6 = approxEqual(parseMathValue(getVal('t3_6')), 9/40) ? 2 : 0;
        items.push({ label: 'Завдання 6 (задача про маршрут туристів)', pts: s6, max: 2, user: getVal('t3_6') || '—' });

        sections.push({ id: 3, title: 'Розділ 3. Додавання і віднімання звичайних дробів', items });
    }

    // РОЗДІЛ 4. МНОЖЕННЯ ТА ДІЛЕННЯ ЗВИЧАЙНИХ ДРОБІВ
    {
        const items = [];
        // 4.1: 6/35 та 1/6
        const s1 = (approxEqual(parseMathValue(getVal('t4_1_a')), 6/35) ? 1 : 0) + (approxEqual(parseMathValue(getVal('t4_1_b')), 1/6) ? 1 : 0);
        items.push({ label: 'Завдання 1 (множення звичайних дробів)', pts: s1, max: 2, user: `${getVal('t4_1_a') || '—'}; ${getVal('t4_1_b') || '—'}` });

        // 4.2: 15/8 (1 7/8) та 3/4
        const s2 = (approxEqual(parseMathValue(getVal('t4_2_a')), 15/8) ? 1 : 0) + (approxEqual(parseMathValue(getVal('t4_2_b')), 3/4) ? 1 : 0);
        items.push({ label: 'Завдання 2 (ділення звичайних дробів)', pts: s2, max: 2, user: `${getVal('t4_2_a') || '—'}; ${getVal('t4_2_b') || '—'}` });

        // 4.3: 7/3 * 3/7 = 1; 3/2 : 3/4 = 2
        const s3 = (approxEqual(parseMathValue(getVal('t4_3_a')), 1) ? 1 : 0) + (approxEqual(parseMathValue(getVal('t4_3_b')), 2) ? 1 : 0);
        items.push({ label: 'Завдання 3 (дії з мішаними числами)', pts: s3, max: 2, user: `${getVal('t4_3_a') || '—'}; ${getVal('t4_3_b') || '—'}` });

        // 4.4: 5/8 * 4/15 + 1/3 = 1/6 + 2/6 = 3/6 = 1/2
        const s4 = approxEqual(parseMathValue(getVal('t4_4')), 0.5) ? 2 : 0;
        items.push({ label: 'Завдання 4 (вираз 5/8 · 4/15 + 1/3)', pts: s4, max: 2, user: getVal('t4_4') || '—' });

        // 4.5: (3/4 - 1/6) * 12/7 = 7/12 * 12/7 = 1
        const s5 = approxEqual(parseMathValue(getVal('t4_5')), 1) ? 2 : 0;
        items.push({ label: 'Завдання 5 (вираз (3/4 − 1/6) · 12/7)', pts: s5, max: 2, user: getVal('t4_5') || '—' });

        // 4.6: (9/4 : 3/2) * (6/10 + 1/10) = (3/2) * (7/10) = 21/20 = 1 1/20
        const s6 = approxEqual(parseMathValue(getVal('t4_6')), 21/20) ? 2 : 0;
        items.push({ label: 'Завдання 6 (комбінований вираз з дужками)', pts: s6, max: 2, user: getVal('t4_6') || '—' });

        sections.push({ id: 4, title: 'Розділ 4. Множення та ділення звичайних дробів', items });
    }

    // РОЗДІЛ 5. ЗНАХОДЖЕННЯ ДРОБУ ВІД ЧИСЛА ТА ЧИСЛА ЗА ЙОГО ДРОБОМ
    {
        const items = [];
        // 5.1: 12 та 18
        const s1 = (approxEqual(parseMathValue(getVal('t5_1_a')), 12) ? 1 : 0) + (approxEqual(parseMathValue(getVal('t5_1_b')), 18) ? 1 : 0);
        items.push({ label: 'Завдання 1 (знаходження дробу від числа)', pts: s1, max: 2, user: `${getVal('t5_1_a') || '—'}; ${getVal('t5_1_b') || '—'}` });

        // 5.2: 48 та 27
        const s2 = (approxEqual(parseMathValue(getVal('t5_2_a')), 48) ? 1 : 0) + (approxEqual(parseMathValue(getVal('t5_2_b')), 27) ? 1 : 0);
        items.push({ label: 'Завдання 2 (знаходження числа за його дробом)', pts: s2, max: 2, user: `${getVal('t5_2_a') || '—'}; ${getVal('t5_2_b') || '—'}` });

        // 5.3: 240 * 3/8 = 90
        const s3 = approxEqual(parseMathValue(getVal('t5_3')), 90) ? 2 : 0;
        items.push({ label: 'Завдання 3 (задача про пригодницькі книжки)', pts: s3, max: 2, user: getVal('t5_3') || '—' });

        // 5.4: 18 : 3/5 = 30
        const s4 = approxEqual(parseMathValue(getVal('t5_4')), 30) ? 2 : 0;
        items.push({ label: 'Завдання 4 (задача про довжину маршруту)', pts: s4, max: 2, user: `${getVal('t5_4') || '—'} км` });

        // 5.5: 360 -> 1-й день 144, залишок 216 -> 2-й день 72 -> залишок 144 кг
        const s5 = approxEqual(parseMathValue(getVal('t5_5')), 144) ? 2 : 0;
        items.push({ label: 'Завдання 5 (задача про яблука в магазині)', pts: s5, max: 2, user: `${getVal('t5_5') || '—'} кг` });

        // 5.6: 48 : 4/9 = 108; 108 - 48 = 60 сторінок
        const s6 = approxEqual(parseMathValue(getVal('t5_6')), 60) ? 2 : 0;
        items.push({ label: 'Завдання 6 (задача про прочитані сторінки)', pts: s6, max: 2, user: `${getVal('t5_6') || '—'} стор.` });

        sections.push({ id: 5, title: 'Розділ 5. Знаходження дробу від числа та числа за його дробом', items });
    }

    // РОЗДІЛ 6. ВІДНОШЕННЯ ТА ПРОПОРЦІЇ
    {
        const items = [];
        // 6.1: 3; 5/7; 3
        const c61a = approxEqual(parseMathValue(getVal('t6_1_a')), 3);
        const c61b = approxEqual(parseMathValue(getVal('t6_1_b')), 5/7);
        const c61c = approxEqual(parseMathValue(getVal('t6_1_c')), 3);
        const s1 = ([c61a, c61b, c61c].filter(Boolean).length / 3) * 2;
        items.push({ label: 'Завдання 1 (значення відношень)', pts: s1, max: 2, user: `${getVal('t6_1_a') || '—'}; ${getVal('t6_1_b') || '—'}; ${getVal('t6_1_c') || '—'}` });

        // 6.2: x=4 та x=6
        const s2 = (approxEqual(parseMathValue(getVal('t6_2_a')), 4) ? 1 : 0) + (approxEqual(parseMathValue(getVal('t6_2_b')), 6) ? 1 : 0);
        items.push({ label: 'Завдання 2 (невідомий член пропорції)', pts: s2, max: 2, user: `x=${getVal('t6_2_a') || '—'}; x=${getVal('t6_2_b') || '—'}` });

        // 6.3: так та ні
        const s3 = (getVal('t6_3_a') === 'так' ? 1 : 0) + (getVal('t6_3_b') === 'ні' ? 1 : 0);
        items.push({ label: 'Завдання 3 (перевірка рівності на пропорцію)', pts: s3, max: 2, user: `${getVal('t6_3_a') || '—'}; ${getVal('t6_3_b') || '—'}` });

        // 6.4: x=15 та x=15
        const s4 = (approxEqual(parseMathValue(getVal('t6_4_a')), 15) ? 1 : 0) + (approxEqual(parseMathValue(getVal('t6_4_b')), 15) ? 1 : 0);
        items.push({ label: "Завдання 4 (розв'язування рівнянь)", pts: s4, max: 2, user: `x=${getVal('t6_4_a') || '—'}; x=${getVal('t6_4_b') || '—'}` });

        // 6.5: 1500 мл
        const s5 = approxEqual(parseMathValue(getVal('t6_5')), 1500) ? 2 : 0;
        items.push({ label: 'Завдання 5 (задача про порції напою)', pts: s5, max: 2, user: `${getVal('t6_5') || '—'} мл` });

        // 6.6: 8 * 500 000 = 4 000 000 см = 40 км
        const s6 = approxEqual(parseMathValue(getVal('t6_6')), 40) ? 2 : 0;
        items.push({ label: 'Завдання 6 (задача на масштаб карти)', pts: s6, max: 2, user: `${getVal('t6_6') || '—'} км` });

        sections.push({ id: 6, title: 'Розділ 6. Відношення та пропорції', items });
    }

    // Підрахунок підсумкової оцінки (округлення до цілого балу від 1 до 12)
    sections.forEach(sec => {
        const rawSum = sec.items.reduce((acc, it) => acc + it.pts, 0);
        sec.rawScore = Math.round(rawSum * 10) / 10;
        sec.grade = Math.max(1, Math.min(12, Math.round(rawSum)));
        const hasAnyInput = sec.items.some(it => it.user && it.user.replace(/[—;:\s]/g, '').length > 0);
        if (!hasAnyInput && rawSum === 0) {
            sec.grade = 0;
        }
    });

    return sections;
}

function getAchievementLevel(grade) {
    if (grade === 0) return 'Не виконано';
    if (grade >= 10) return 'Високий рівень';
    if (grade >= 7) return 'Достатній рівень';
    if (grade >= 4) return 'Середній рівень';
    return 'Початковий рівень';
}

function updateLivePills() {
    const sections = evaluateSections();
    sections.forEach(sec => {
        const pill = document.getElementById(`pill-sec-${sec.id}`);
        if (pill) {
            pill.textContent = sec.grade > 0 ? `Оцінка: ${sec.grade} / 12` : 'Оцінка: — / 12';
        }
    });
}

function recalculateAll() {
    const sections = evaluateSections();

    document.getElementById('repStudentName').textContent = getVal('studentName') || 'Не вказано';
    document.getElementById('repStudentClass').textContent = getVal('studentClass') || 'Не вказано';
    document.getElementById('repDate').textContent = getVal('testDate') || new Date().toLocaleDateString('uk-UA');

    const tbody = document.getElementById('gradesTableBody');
    tbody.innerHTML = '';

    let sumGrades = 0;
    sections.forEach(sec => {
        sumGrades += sec.grade;
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${sec.id}</td>
            <td><strong>${sec.title}</strong></td>
            <td>${sec.rawScore} / 12 балів</td>
            <td class="grade-cell">${sec.grade}</td>
            <td>${getAchievementLevel(sec.grade)}</td>
        `;
        tbody.appendChild(tr);
    });

    const avg = (sumGrades / sections.length).toFixed(1);
    document.getElementById('repAvgScore').textContent = avg;

    const reviewContainer = document.getElementById('detailedReviewContainer');
    reviewContainer.innerHTML = '';

    sections.forEach(sec => {
        const block = document.createElement('div');
        block.className = 'review-section-block';
        const listItems = sec.items.map(it => {
            const isFull = it.pts >= it.max - 0.01;
            const statusClass = isFull ? 'status-ok' : 'status-err';
            const ptsFormatted = Math.round(it.pts * 10) / 10;
            return `
                <li>
                    <span>${it.label}: <em>${it.user}</em></span>
                    <span class="${statusClass}">${ptsFormatted} / ${it.max} б.</span>
                </li>
            `;
        }).join('');

        block.innerHTML = `
            <h4>
                <span>${sec.title}</span>
                <span>Оцінка: ${sec.grade} / 12</span>
            </h4>
            <ul class="review-list">${listItems}</ul>
        `;
        reviewContainer.appendChild(block);
    });
}

function downloadReportPDF() {
    recalculateAll();
    const element = document.getElementById('pdfReportArea');
    const studentName = (getVal('studentName') || 'Uchen').replace(/\s+/g, '_');
    const filename = `Zvit_Matematyka_6_klas_${studentName}.pdf`;

    if (typeof html2pdf !== 'undefined') {
        const opt = {
            margin:       [10, 10, 10, 10],
            filename:     filename,
            image:        { type: 'jpeg', quality: 0.98 },
            html2canvas:  { scale: 2, useCORS: true },
            jsPDF:        { unit: 'mm', format: 'a4', orientation: 'portrait' }
        };
        html2pdf().set(opt).from(element).save();
    } else {
        window.print();
    }
}

// Збереження в localStorage
function saveState() {
    const data = {};
    document.querySelectorAll('input, select').forEach(el => {
        if (el.id) data[el.id] = el.value;
    });
    try {
        localStorage.setItem('math_6_semester_test_v1', JSON.stringify(data));
    } catch (e) {}
}

function loadState() {
    try {
        const saved = localStorage.getItem('math_6_semester_test_v1');
        if (!saved) return;
        const data = JSON.parse(saved);
        Object.keys(data).forEach(id => {
            const el = document.getElementById(id);
            if (el && data[id]) el.value = data[id];
        });
    } catch (e) {}
}
