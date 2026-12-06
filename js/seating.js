
// ==========================================
// КОНФИГУРАЦИЯ АУДИТОРИИ
// ==========================================

const classroomConfig = [
    // Буквы указаны явно слева направо.
    { row: 1, startDesk: 1, endDesk: 6, letters: ['А', 'Я', 'Ю', 'Э', 'Ь', 'Ы'] },
    { row: 2, startDesk: 1, endDesk: 7, letters: ['А', 'Я', 'Ю', 'Э', 'Ь', 'Ы', 'Ъ'] },
    { row: 3, startDesk: 1, endDesk: 6, letters: ['А', 'Я', 'Ю', 'Э', 'Ь', 'Ы'] },
    { row: 4, startDesk: 3, endDesk: 7, letters: ['Ю', 'Э', 'Ь', 'Ы', 'Ъ'] }
];

let students = [];
let seats = {};
let reserveStudents = [];
let presetSeats = {};

// ==========================================
// ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ
// ==========================================

function getRowDesks(rowConfig) {
    const start = rowConfig.startDesk || 1;
    const end = rowConfig.endDesk || start;
    const result = [];

    for (let i = start; i <= end; i++) {
        result.push(i);
    }

    return result;
}

function getAllSeatKeys() {
    const keys = [];
    let indexer = classroomConfig.length * 2;

    classroomConfig.forEach(rowConfig => {
        const desksInRow = getRowDesks(rowConfig);

        desksInRow.forEach((deskNo, order) => {
            const letter = rowConfig.letters[order];

            if (!letter) return;

            keys.push(`${indexer}-${letter}`);
            keys.push(`${indexer - 1}-${letter}`);
        });

        indexer -= 2;
    });

    return keys;
}

// Преобразование обозначения места:
// 8а, 8А, 8-Я, 2ю, Запасные
function normalizeSeat(text) {
    if (text === null || text === undefined) return null;

    const t = String(text).trim();

    if (!t) return null;

    if (/^запасн/i.test(t)) {
        return 'reserve';
    }

    const m = t.match(/^(\d{1,2})\s*[-–]?\s*([А-ЯЁа-яё])$/);

    if (!m) return null;

    const key = `${parseInt(m[1], 10)}-${m[2].toUpperCase()}`;

    return getAllSeatKeys().includes(key) ? key : null;
}

// Место ученика для отображения и экспорта
function getSeatLabel(student) {
    const key = Object.keys(seats).find(k => seats[k] === student);

    if (key) {
        return key.replace('-А', 'а').replace('-', '');
    }

    if (reserveStudents.includes(student)) {
        return 'Запасные';
    }

    return '';
}

// ==========================================
// ЗАГРУЗКА СПИСКА УЧЕНИКОВ
// ==========================================

function setStudentsFromRows(rows) {
    students = [];
    presetSeats = {};

    const warnings = [];
    const used = {};

    rows.forEach(([nameRaw, placeRaw]) => {
        const name = String(
            nameRaw === undefined || nameRaw === null ? '' : nameRaw
        ).trim();

        if (!name) return;

        students.push(name);

        const placeText = String(
            placeRaw === undefined || placeRaw === null ? '' : placeRaw
        ).trim();

        if (!placeText || /^не назнач/i.test(placeText)) {
            return;
        }

        const seat = normalizeSeat(placeText);

        if (!seat) {
            warnings.push(
                `${name}: не удалось распознать место «${placeText}»`
            );
            return;
        }

        if (seat !== 'reserve') {
            if (used[seat]) {
                warnings.push(
                    `${name}: место ${placeText} уже занято (${used[seat]})`
                );
                return;
            }

            used[seat] = name;
        }

        presetSeats[name] = seat;
    });

    autoAssignStudents();
    updateStudentList();

    if (warnings.length > 0) {
        alert(
            'Часть мест не удалось применить, эти ученики рассажены случайно:\n\n' +
            warnings.join('\n')
        );
    }
}

// Разбор одной строки текстового списка
function parseManualLine(line) {
    line = line.trim();

    if (!line) return null;

    // Формат с табуляцией
    if (line.includes('\t')) {
        const parts = line.split('\t');

        return [
            parts[0],
            parts[1] || ''
        ];
    }

    // Формат: Имя Фамилия 8Я
    const m = line.match(
        /^(.*\S)\s+(\d{1,2}\s*-?\s*[А-ЯЁа-яё]|запасные)$/i
    );

    return m ? [m[1], m[2]] : [line, ''];
}

// Извлечение номера места из ID элемента
function getSeatNumberFromId(seatId) {
    const match = seatId.match(/seat-(\d+)-([А-ЯЁ])/);

    if (match) {
        return match[1] + match[2];
    }

    return '';
}

// ==========================================
// ОТОБРАЖЕНИЕ МЕСТ
// ==========================================

function updateSeatDisplay(seatElement, studentName, seatNumber) {
    if (!studentName || studentName === 'Пусто') {
        seatElement.innerHTML = 'Пусто';
        seatElement.classList.add('empty');
    } else {
        seatElement.textContent = studentName;
        seatElement.classList.remove('empty');
    }
}

// ==========================================
// СОЗДАНИЕ АУДИТОРИИ
// ==========================================

function initClassroom() {
    const classroom = document.getElementById('classroom');
    const reserveBench = document.getElementById('reserveBench');

    classroom.innerHTML = '';
    classroom.appendChild(reserveBench);

    let indexer = 8;

    classroomConfig.forEach(rowConfig => {
        const columnDiv = document.createElement('div');

        columnDiv.className = 'column';
        columnDiv.id = `column-${rowConfig.row}`;

        const rowLabel = document.createElement('div');

        rowLabel.className = 'row-label';
        rowLabel.textContent = `Ряд ${rowConfig.row}`;

        columnDiv.appendChild(rowLabel);

        // Сломанные парты в начале ряда
        const start = rowConfig.startDesk || 1;

        for (let k = 1; k < start; k++) {
            const broken = document.createElement('div');

            broken.className = 'desk broken';

            columnDiv.appendChild(broken);
        }

        const desksInRow = getRowDesks(rowConfig);

        desksInRow.forEach((deskNo, order) => {
            const deskDiv = document.createElement('div');

            deskDiv.className = 'desk';
            deskDiv.id = `desk-${rowConfig.row}-${deskNo}`;

            const deskNumber = document.createElement('div');

            deskNumber.className = 'desk-number';
            deskNumber.textContent = `${deskNo}`;

            deskDiv.appendChild(deskNumber);

            const seatContainer = document.createElement('div');

            seatContainer.className = 'seat-container';

            const letter = rowConfig.letters[order];

            if (!letter) return;

            const leftSeat = createSeat(indexer, letter, 'left');
            seatContainer.appendChild(leftSeat);

            const rightSeat = createSeat(indexer - 1, letter, 'right');
            seatContainer.appendChild(rightSeat);

            deskDiv.appendChild(seatContainer);
            columnDiv.appendChild(deskDiv);
        });

        classroom.insertBefore(columnDiv, reserveBench);

        indexer -= 2;
    });

    initSeats();
    setupDragAndDrop();
}

function createSeat(deskNum, letter, side) {
    const seat = document.createElement('div');

    seat.className = `seat ${side} empty`;
    seat.id = `seat-${deskNum}-${letter}`;

    seat.innerHTML = 'Пусто';

    seat.setAttribute('data-desk', deskNum);
    seat.setAttribute('data-letter', letter);

    seat.draggable = true;

    return seat;
}

// ==========================================
// ИНИЦИАЛИЗАЦИЯ МЕСТ
// ==========================================

function initSeats() {
    seats = {};

    getAllSeatKeys().forEach(key => {
        seats[key] = null;
    });
}

// ==========================================
// ПЕРЕТАСКИВАНИЕ УЧЕНИКОВ
// ==========================================

function setupDragAndDrop() {
    const seatEls = document.querySelectorAll('.seat');
    const reserveSeats = document.querySelectorAll('.reserve-seat');

    seatEls.forEach(seat => {
        seat.addEventListener('dragstart', dragStart);
        seat.addEventListener('dragover', dragOver);
        seat.addEventListener('drop', drop);
    });

    reserveSeats.forEach(seat => {
        seat.addEventListener('dragstart', dragStart);
        seat.addEventListener('dragover', dragOver);
        seat.addEventListener('drop', drop);
    });

    const studentItems = document.querySelectorAll('.student-item');

    studentItems.forEach(item => {
        item.addEventListener('dragstart', dragStart);
    });
}

function dragStart(e) {
    e.dataTransfer.setData('text/plain', e.target.id);

    setTimeout(() => {
        e.target.style.opacity = '0.4';
    }, 0);
}

function dragOver(e) {
    e.preventDefault();
}

function drop(e) {
    e.preventDefault();

    const sourceId = e.dataTransfer.getData('text/plain');
    const sourceElement = document.getElementById(sourceId);

    if (!sourceElement) return;

    // Перетаскивание из списка учеников
    if (sourceElement.classList.contains('student-item')) {
        const studentName = sourceElement.getAttribute('data-name');
        const seatId = e.target.id;

        if (
            e.target.classList.contains('seat') ||
            e.target.classList.contains('reserve-seat')
        ) {
            assignStudentToSeat(studentName, seatId);
        }
    }

    // Перемещение между местами
    else if (
        sourceElement.classList.contains('seat') ||
        sourceElement.classList.contains('reserve-seat')
    ) {
        const targetSeat = e.target;

        if (
            targetSeat.classList.contains('seat') ||
            targetSeat.classList.contains('reserve-seat')
        ) {
            swapSeats(sourceElement, targetSeat);
        }
    }

    sourceElement.style.opacity = '1';
}

// ==========================================
// НАЗНАЧЕНИЕ УЧЕНИКА НА МЕСТО
// ==========================================

function assignStudentToSeat(studentName, seatId) {
    if (seatId.startsWith('reserve-')) {
        removeStudentFromSeats(studentName);

        if (!reserveStudents.includes(studentName)) {
            reserveStudents.push(studentName);
            updateReserveBench();
        }

        updateStudentList();
        return;
    }

    const seat = document.getElementById(seatId);

    if (!seat) return;

    removeStudentFromSeats(studentName);

    const reserveIndex = reserveStudents.indexOf(studentName);

    if (reserveIndex !== -1) {
        reserveStudents.splice(reserveIndex, 1);
        updateReserveBench();
    }

    const seatKey = seatId.replace('seat-', '');

    // Если место уже занято другим учеником, освобождаем его
    const oldStudent = seats[seatKey];

    if (oldStudent && oldStudent !== studentName) {
        reserveStudents.push(oldStudent);
    }

    seats[seatKey] = studentName;

    const seatNumber = seatKey.replace('-', '');

    updateSeatDisplay(seat, studentName, seatNumber);

    updateReserveBench();
    updateStudentList();
}

// Удаление ученика со всех мест
function removeStudentFromSeats(studentName) {
    Object.keys(seats).forEach(key => {
        if (seats[key] === studentName) {
            seats[key] = null;

            const prevSeat = document.getElementById(`seat-${key}`);

            if (prevSeat) {
                const seatNumber = getSeatNumberFromId(prevSeat.id);

                updateSeatDisplay(prevSeat, null, seatNumber);
            }
        }
    });
}

// ==========================================
// СКАМЕЙКА ЗАПАСНЫХ
// ==========================================

function updateReserveBench() {
    const reserveSeatsEl = document.getElementById('reserveSeats');
    const reserveBench = document.getElementById('reserveBench');

    reserveSeatsEl.innerHTML = '';

    if (reserveStudents.length > 0) {
        reserveBench.classList.add('has-students');

        reserveStudents.forEach((student, index) => {
            const seat = document.createElement('div');

            seat.className = 'reserve-seat';
            seat.id = `reserve-${index}`;

            seat.textContent = student;
            seat.setAttribute('data-name', student);

            seat.draggable = true;

            reserveSeatsEl.appendChild(seat);
        });
    } else {
        reserveBench.classList.remove('has-students');
    }

    setupDragAndDrop();
}

// ==========================================
// ОБМЕН МЕСТАМИ
// ==========================================

function swapSeats(sourceSeat, targetSeat) {
    if (sourceSeat === targetSeat) return;

    const sourceIsReserve = sourceSeat.classList.contains('reserve-seat');
    const targetIsReserve = targetSeat.classList.contains('reserve-seat');

    // Обмен внутри резерва
    if (sourceIsReserve && targetIsReserve) {
        const sourceIndex = parseInt(sourceSeat.id.replace('reserve-', ''));
        const targetIndex = parseInt(targetSeat.id.replace('reserve-', ''));

        [
            reserveStudents[sourceIndex],
            reserveStudents[targetIndex]
        ] = [
            reserveStudents[targetIndex],
            reserveStudents[sourceIndex]
        ];

        updateReserveBench();

        return;
    }

    // Из резерва в аудиторию
    if (sourceIsReserve) {
        const sourceIndex = parseInt(sourceSeat.id.replace('reserve-', ''));

        const studentName = reserveStudents[sourceIndex];
        const seatKey = targetSeat.id.replace('seat-', '');

        if (seats[seatKey]) {
            const oldStudent = seats[seatKey];

            reserveStudents.push(oldStudent);

            const oldSeat = document.getElementById(`seat-${seatKey}`);

            if (oldSeat) {
                updateSeatDisplay(oldSeat, null, getSeatNumberFromId(oldSeat.id));
            }
        }

        seats[seatKey] = studentName;

        updateSeatDisplay(
            targetSeat,
            studentName,
            getSeatNumberFromId(targetSeat.id)
        );

        reserveStudents.splice(sourceIndex, 1);

        updateReserveBench();
        updateStudentList();

        return;
    }

    // Из аудитории в резерв
    if (targetIsReserve) {
        const seatKey = sourceSeat.id.replace('seat-', '');
        const studentName = seats[seatKey];

        if (!studentName) return;

        reserveStudents.push(studentName);

        seats[seatKey] = null;

        updateSeatDisplay(
            sourceSeat,
            null,
            getSeatNumberFromId(sourceSeat.id)
        );

        updateReserveBench();
        updateStudentList();

        return;
    }

    // Обмен внутри аудитории
    const sourceSeatKey = sourceSeat.id.replace('seat-', '');
    const targetSeatKey = targetSeat.id.replace('seat-', '');

    const sourceStudent = seats[sourceSeatKey];
    const targetStudent = seats[targetSeatKey];

    seats[sourceSeatKey] = targetStudent;
    seats[targetSeatKey] = sourceStudent;

    updateSeatDisplay(
        targetSeat,
        sourceStudent,
        getSeatNumberFromId(targetSeat.id)
    );

    updateSeatDisplay(
        sourceSeat,
        targetStudent,
        getSeatNumberFromId(sourceSeat.id)
    );

    updateStudentList();
}

// ==========================================
// ЗАГРУЗКА ИЗ EXCEL
// ==========================================

document.getElementById('excelFile').addEventListener('change', function(e) {
    const file = e.target.files[0];

    if (!file) return;

    const reader = new FileReader();

    reader.onload = function(e) {
        const data = new Uint8Array(e.target.result);

        const workbook = XLSX.read(data, { type: 'array' });

        const firstSheet = workbook.Sheets[workbook.SheetNames[0]];

        const jsonData = XLSX.utils.sheet_to_json(
            firstSheet,
            { header: 1 }
        );

        const rows = [];

        jsonData.forEach(row => {
            if (row[0] !== undefined && row[0] !== null && String(row[0]).trim()) {
                if (
                    /^имя$/i.test(String(row[0]).trim()) &&
                    /^место$/i.test(String(row[1] || '').trim())
                ) {
                    return;
                }

                rows.push([
                    row[0],
                    row[1] || ''
                ]);
            }
        });

        setStudentsFromRows(rows);
    };

    reader.readAsArrayBuffer(file);
});

// ==========================================
// ЗАГРУЗКА ИЗ ТЕКСТОВОГО ПОЛЯ
// ==========================================

document.getElementById('loadStudents').addEventListener('click', function() {
    const input = document.getElementById('manualInput').value;

    const rows = input
        .split(/\r?\n/)
        .map(parseManualLine)
        .filter(row => row !== null);

    setStudentsFromRows(rows);
});

// ==========================================
// СЛУЧАЙНАЯ РАССАДКА
// ==========================================

document.getElementById('randomizeBtn').addEventListener('click', function() {
    if (students.length === 0) return;

    presetSeats = {};

    const shuffledStudents = [...students];

    for (let i = shuffledStudents.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));

        [
            shuffledStudents[i],
            shuffledStudents[j]
        ] = [
            shuffledStudents[j],
            shuffledStudents[i]
        ];
    }

    students = shuffledStudents;

    autoAssignStudents();
});

// ==========================================
// АВТОМАТИЧЕСКАЯ РАССАДКА
// ==========================================

function autoAssignStudents() {
    initSeats();
    clearAllSeats();

    reserveStudents = [];

    updateReserveBench();

    if (students.length === 0) {
        updateStudentList();
        return;
    }

    const takenKeys = new Set();
    const remaining = [];

    // Сначала ученики с заранее заданными местами
    students.forEach(student => {
        const preset = presetSeats[student];

        if (preset === 'reserve') {
            if (!reserveStudents.includes(student)) {
                reserveStudents.push(student);
            }
        } else if (preset && !takenKeys.has(preset)) {
            takenKeys.add(preset);

            assignStudentToSeat(student, `seat-${preset}`);
        } else {
            remaining.push(student);
        }
    });

    // Остальные места
    const availableSeats = getAllSeatKeys().filter(
        key => !takenKeys.has(key)
    );

    // Перемешиваем учеников без назначенных мест
    for (let i = remaining.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));

        [
            remaining[i],
            remaining[j]
        ] = [
            remaining[j],
            remaining[i]
        ];
    }

    // Рассаживаем остальных
    remaining.forEach(student => {
        if (availableSeats.length > 0) {
            const randomIndex = Math.floor(
                Math.random() * availableSeats.length
            );

            const seatKey = availableSeats[randomIndex];

            availableSeats.splice(randomIndex, 1);

            assignStudentToSeat(student, `seat-${seatKey}`);
        } else {
            reserveStudents.push(student);
        }
    });

    updateReserveBench();
    updateStudentList();
}

// ==========================================
// ОЧИСТКА ВСЕХ МЕСТ
// ==========================================

function clearAllSeats() {
    const allSeats = document.querySelectorAll('.seat');

    allSeats.forEach(seat => {
        updateSeatDisplay(
            seat,
            null,
            getSeatNumberFromId(seat.id)
        );
    });

    initSeats();

    reserveStudents = [];

    updateReserveBench();
}

// ==========================================
// СПИСОК УЧЕНИКОВ
// ==========================================

function updateStudentList() {
    const container = document.getElementById('studentsContainer');

    container.innerHTML = '';

    const sortedStudents = [...students].sort(
        (a, b) => a.localeCompare(b, 'ru')
    );

    sortedStudents.forEach(student => {
        const item = document.createElement('div');

        item.className = 'student-item';

        item.setAttribute('data-name', student);

        item.draggable = true;

        const seatInfo = getSeatLabel(student) || 'Не назначено';

        if (seatInfo === 'Запасные') {
            item.classList.add('reserve');
        } else if (seatInfo !== 'Не назначено') {
            item.classList.add('assigned');
        }

        item.textContent = `${student} - ${seatInfo}`;

        container.appendChild(item);
    });

    setupDragAndDrop();
}

// ==========================================
// ЭКСПОРТ В EXCEL
// ==========================================

document.getElementById('exportBtn').addEventListener('click', function() {
    const exportData = [];

    students.forEach(student => {
        exportData.push([
            student,
            getSeatLabel(student)
        ]);
    });

    const wb = XLSX.utils.book_new();

    const ws = XLSX.utils.aoa_to_sheet(exportData);

    XLSX.utils.book_append_sheet(
        wb,
        ws,
        'Рассадка'
    );

    XLSX.writeFile(
        wb,
        'рассадка_детей.xlsx'
    );
});

// ==========================================
// ЭКСПОРТ В ТЕКСТОВЫЙ ФАЙЛ
// ==========================================

document.getElementById('exportTextBtn').addEventListener('click', function() {
    let exportText = '';

    students.forEach(student => {
        exportText += `${student}\t${getSeatLabel(student)}\n`;
    });

    const blob = new Blob(
        [exportText],
        { type: 'text/plain;charset=utf-8' }
    );

    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');

    a.href = url;
    a.download = 'рассадка_детей.txt';

    document.body.appendChild(a);

    a.click();

    document.body.removeChild(a);

    URL.revokeObjectURL(url);
});

// ==========================================
// ЗАПУСК ПРИ ЗАГРУЗКЕ СТРАНИЦЫ
// ==========================================

window.onload = function() {
    initClassroom();
};