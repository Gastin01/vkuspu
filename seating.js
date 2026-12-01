// Конфигурация аудитории
// desks трактуется как номер последней парты в ряду; startDesk — первая существующая парта
const classroomConfig = [
    { row: 1, startDesk: 1, endDesk: 6, letter: 'Я' }, // парты 1 и 2 сломаны — начинаем с 3
    { row: 2, startDesk: 1, endDesk: 7, letter: 'Я' },
    { row: 3, startDesk: 1, endDesk: 6, letter: 'Я' },
    { row: 4, startDesk: 3, endDesk: 7, letter: 'Э' }
];

let students = [];
let seats = {};
let reserveStudents = [];
let presetSeats = {}; // имя -> ключ места ("8-Я") или 'reserve', заданные в загруженном списке

// Возвращает массив реальных номеров парт в ряду (например [3,4,5,6])
function getRowDesks(rowConfig) {
    const start = rowConfig.startDesk || 1;
    const end = rowConfig.endDesk || rowConfig.desks || start;
    const result = [];
    for (let i = start; i <= end; i++) result.push(i);
    return result;
}

// Список ключей всех существующих мест ("8-Я", "7-Я", "6-Ю", ...)
function getAllSeatKeys() {
    const keys = [];
    let indexer = classroomConfig.length * 2;
    classroomConfig.forEach(rowConfig => {
        const desksInRow = getRowDesks(rowConfig);
        desksInRow.forEach((deskNo, order) => {
            const letter = String.fromCharCode(rowConfig.letter.charCodeAt(0) + 1 - order);
            keys.push(`${indexer}-${letter}`);
            keys.push(`${indexer - 1}-${letter}`);
        });
        indexer -= 2;
    });
    return keys;
}

// Разбор значения "место": "8Я", "8 я", "8-Я" -> "8-Я"; "Запасные" -> 'reserve'; иначе null
function normalizeSeat(text) {
    if (text === null || text === undefined) return null;
    const t = String(text).trim();
    if (!t) return null;
    if (/^запасн/i.test(t)) return 'reserve';
    const m = t.match(/^(\d{1,2})\s*[-–]?\s*([А-ЯЁа-яё])$/);
    if (!m) return null;
    const key = `${parseInt(m[1], 10)}-${m[2].toUpperCase()}`;
    return getAllSeatKeys().includes(key) ? key : null;
}

// Место студента в формате для показа/экспорта: "8Я", "Запасные" или '' если не назначено
function getSeatLabel(student) {
    const key = Object.keys(seats).find(k => seats[k] === student);
    if (key) return key.replace('-', '');
    if (reserveStudents.includes(student)) return 'Запасные';
    return '';
}

// Принимает строки [[имя, место], ...], запоминает заданные места и рассаживает
function setStudentsFromRows(rows) {
    students = [];
    presetSeats = {};
    const warnings = [];
    const used = {};

    rows.forEach(([nameRaw, placeRaw]) => {
        const name = String(nameRaw === undefined || nameRaw === null ? '' : nameRaw).trim();
        if (!name) return;
        students.push(name);

        const placeText = String(placeRaw === undefined || placeRaw === null ? '' : placeRaw).trim();
        if (!placeText || /^не назнач/i.test(placeText)) return;

        const seat = normalizeSeat(placeText);
        if (!seat) {
            warnings.push(`${name}: не удалось распознать место «${placeText}»`);
            return;
        }
        if (seat !== 'reserve') {
            if (used[seat]) {
                warnings.push(`${name}: место ${placeText} уже занято (${used[seat]})`);
                return;
            }
            used[seat] = name;
        }
        presetSeats[name] = seat;
    });

    autoAssignStudents();
    updateStudentList();

    if (warnings.length > 0) {
        alert('Часть мест не удалось применить, эти ученики рассажены случайно:\n\n' + warnings.join('\n'));
    }
}

// Разбор строки из текстового поля: "Имя Фамилия<TAB>8Я" или "Имя Фамилия 8Я" или просто "Имя Фамилия"
function parseManualLine(line) {
    line = line.trim();
    if (!line) return null;
    if (line.includes('\t')) {
        const parts = line.split('\t');
        return [parts[0], parts[1]];
    }
    const m = line.match(/^(.*\S)\s+(\d{1,2}\s*-?\s*[А-ЯЁа-яё]|запасные)$/i);
    return m ? [m[1], m[2]] : [line, ''];
}

// Вспомогательная функция: извлекает номер места (например "8Я") из id элемента.
function getSeatNumberFromId(seatId) {
    // seatId имеет формат "seat-8-Я"
    const match = seatId.match(/seat-(\d+)-([А-ЯЁ])/);
    if (match) {
        return match[1] + match[2];
    }
    return '';
}

// Обновление отображения места (БЕЗ ВЫВОДА НОМЕРА НА ЭКРАН)
function updateSeatDisplay(seatElement, studentName, seatNumber) {
    if (!studentName || studentName === 'Пусто') {
        seatElement.innerHTML = `Пусто`; 
        seatElement.classList.add('empty');
    } else {
        seatElement.innerHTML = `${studentName}`; 
        seatElement.classList.remove('empty');
    }
}
// Инициализация аудитории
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

        // Плейсхолдеры для несуществующих (сломанных) парт в начале ряда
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
            deskNumber.textContent = `${deskNo}`; // реальный номер парты (3,4,5,6)
            deskDiv.appendChild(deskNumber);

            const seatContainer = document.createElement('div');
            seatContainer.className = 'seat-container';

            const letter = String.fromCharCode(rowConfig.letter.charCodeAt(0) + 1 - order);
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
    seat.innerHTML = `Пусто`; // <--- Убрали вывод номера
    seat.setAttribute('data-desk', deskNum);
    seat.setAttribute('data-letter', letter);
    seat.draggable = true;
    return seat;
}

// Инициализация объекта seats
function initSeats() {
    seats = {};
    getAllSeatKeys().forEach(key => {
        seats[key] = null;
    });
}

// Настройка drag and drop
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

    // Если перетаскиваем студента из списка
    if (sourceElement && sourceElement.classList.contains('student-item')) {
        const studentName = sourceElement.getAttribute('data-name');
        const seatId = e.target.id;

        // Проверяем, что бросаем на место
        if (e.target.classList.contains('seat') || e.target.classList.contains('reserve-seat')) {
            assignStudentToSeat(studentName, seatId);
        }
    }
    // Если перетаскиваем между местами
    else if (sourceElement && (sourceElement.classList.contains('seat') || sourceElement.classList.contains('reserve-seat'))) {
        const targetSeat = e.target;

        // Проверяем, что бросаем на место
        if (targetSeat.classList.contains('seat') || targetSeat.classList.contains('reserve-seat')) {
            swapSeats(sourceElement, targetSeat);
        }
    }

    // Восстанавливаем прозрачность
    if (sourceElement) {
        sourceElement.style.opacity = '1';
    }
}

// Назначение студента на место
function assignStudentToSeat(studentName, seatId) {
    // Если место на скамейке запасных
    if (seatId.startsWith('reserve-')) {
        removeStudentFromSeats(studentName);
        if (!reserveStudents.includes(studentName)) {
            reserveStudents.push(studentName);
            updateReserveBench();
        }
        return;
    }

    // Если место в основной аудитории
    const seat = document.getElementById(seatId);
    if (!seat) return;

    removeStudentFromSeats(studentName);

    // Удаляем со скамейки запасных, если был там
    const reserveIndex = reserveStudents.indexOf(studentName);
    if (reserveIndex !== -1) {
        reserveStudents.splice(reserveIndex, 1);
        updateReserveBench();
    }

    const seatKey = seatId.replace('seat-', '');
    seats[seatKey] = studentName;

    const seatNumber = seatKey.replace('-', '');
    updateSeatDisplay(seat, studentName, seatNumber);

    updateStudentList();
}

// Удаление студента со всех мест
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

// Обновление скамейки запасных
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

// Обмен местами между студентами
function swapSeats(sourceSeat, targetSeat) {
    const sourceIsReserve = sourceSeat.classList.contains('reserve-seat');
    const targetIsReserve = targetSeat.classList.contains('reserve-seat');

    // Оба места на скамейке запасных
    if (sourceIsReserve && targetIsReserve) {
        const sourceIndex = parseInt(sourceSeat.id.replace('reserve-', ''));
        const targetIndex = parseInt(targetSeat.id.replace('reserve-', ''));

        [reserveStudents[sourceIndex], reserveStudents[targetIndex]] =
            [reserveStudents[targetIndex], reserveStudents[sourceIndex]];

        updateReserveBench();
        return;
    }

    // Перемещение из резерва в основную аудиторию
    if (sourceIsReserve) {
        const sourceIndex = parseInt(sourceSeat.id.replace('reserve-', ''));
        const studentName = reserveStudents[sourceIndex];
        const seatKey = targetSeat.id.replace('seat-', '');

        // Если целевое место занято, перемещаем сидящего туда студента в резерв
        if (seats[seatKey]) {
            const oldStudent = seats[seatKey];
            reserveStudents.push(oldStudent);
            // Очищаем отображение занятого места
            const oldSeat = document.getElementById(`seat-${seatKey}`);
            if (oldSeat) {
                const oldSeatNumber = getSeatNumberFromId(oldSeat.id);
                updateSeatDisplay(oldSeat, null, oldSeatNumber);
            }
        }

        // Занимаем новое место
        seats[seatKey] = studentName;
        const seatNumber = getSeatNumberFromId(targetSeat.id);
        updateSeatDisplay(targetSeat, studentName, seatNumber);

        // Удаляем из резерва
        reserveStudents.splice(sourceIndex, 1);
        updateReserveBench();
        updateStudentList();
        return;
    }

    // Перемещение из основной аудитории в резерв
    if (targetIsReserve) {
        const seatKey = sourceSeat.id.replace('seat-', '');
        const studentName = seats[seatKey];
        if (!studentName) return; // место пустое – нечего перемещать

        // Добавляем в резерв
        reserveStudents.push(studentName);

        // Освобождаем место
        seats[seatKey] = null;
        const seatNumber = getSeatNumberFromId(sourceSeat.id);
        updateSeatDisplay(sourceSeat, null, seatNumber);

        updateReserveBench();
        updateStudentList();
        return;
    }

    // Оба места в основной аудитории
    const sourceSeatKey = sourceSeat.id.replace('seat-', '');
    const targetSeatKey = targetSeat.id.replace('seat-', '');

    const sourceStudent = seats[sourceSeatKey];
    const targetStudent = seats[targetSeatKey];

    // Меняем местами студентов
    seats[sourceSeatKey] = targetStudent;
    seats[targetSeatKey] = sourceStudent;

    // Обновляем отображение
    const sourceNumber = getSeatNumberFromId(sourceSeat.id);
    const targetNumber = getSeatNumberFromId(targetSeat.id);

    updateSeatDisplay(targetSeat, sourceStudent, targetNumber);
    updateSeatDisplay(sourceSeat, targetStudent, sourceNumber);

    updateStudentList();
}

// Загрузка студентов из Excel
document.getElementById('excelFile').addEventListener('change', function(e) {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();

    reader.onload = function(e) {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
        const jsonData = XLSX.utils.sheet_to_json(firstSheet, { header: 1 });

        const rows = [];
        jsonData.forEach(row => {
            if (row[0] && typeof row[0] === 'string') {
                // пропускаем строку-шапку старого формата ("Имя", "Место")
                if (/^имя$/i.test(row[0].trim()) && /^место$/i.test(String(row[1] || '').trim())) return;
                rows.push([row[0], row[1]]);
            }
        });

        setStudentsFromRows(rows);
    };

    reader.readAsArrayBuffer(file);
});

// Загрузка студентов из текстового поля
document.getElementById('loadStudents').addEventListener('click', function() {
    const input = document.getElementById('manualInput').value;
    const rows = input.split('\n')
        .map(parseManualLine)
        .filter(row => row !== null);

    setStudentsFromRows(rows);
});

// Рандомизация рассадки
document.getElementById('randomizeBtn').addEventListener('click', function() {
    if (students.length === 0) return;

    // Рандомизация перемешивает всех: заданные в списке места сбрасываются
    presetSeats = {};

    // Создаем копию массива и перемешиваем
    const shuffledStudents = [...students];
    for (let i = shuffledStudents.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffledStudents[i], shuffledStudents[j]] = [shuffledStudents[j], shuffledStudents[i]];
    }

    // Заменяем студентов на перемешанные
    students = shuffledStudents;
    autoAssignStudents();
});

// Автоматическая рассадка студентов (заданные места из списка учитываются, остальные - случайно)
function autoAssignStudents() {
    initSeats();
    clearAllSeats();
    reserveStudents = [];
    updateReserveBench();

    if (students.length === 0) return;

    const takenKeys = new Set();
    const remaining = [];

    // 1. Сначала ставим тех, у кого место задано явно
    students.forEach(student => {
        const preset = presetSeats[student];
        if (preset === 'reserve') {
            if (!reserveStudents.includes(student)) reserveStudents.push(student);
        } else if (preset && !takenKeys.has(preset)) {
            takenKeys.add(preset);
            assignStudentToSeat(student, `seat-${preset}`);
        } else {
            remaining.push(student);
        }
    });

    // 2. Остальные - на случайные свободные места
    const availableSeats = getAllSeatKeys().filter(key => !takenKeys.has(key));

    for (let i = remaining.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [remaining[i], remaining[j]] = [remaining[j], remaining[i]];
    }

    remaining.forEach(student => {
        if (availableSeats.length > 0) {
            const randomIndex = Math.floor(Math.random() * availableSeats.length);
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

// Очистка всех мест (сохраняет номера)
function clearAllSeats() {
    const allSeats = document.querySelectorAll('.seat');
    allSeats.forEach(seat => {
        const seatNumber = getSeatNumberFromId(seat.id);
        updateSeatDisplay(seat, null, seatNumber);
    });

    initSeats();
    reserveStudents = [];
    updateReserveBench();
}

// Обновление списка студентов
function updateStudentList() {
    const container = document.getElementById('studentsContainer');
    container.innerHTML = '';

    // Создаем копию массива и сортируем по алфавиту
    const sortedStudents = [...students].sort((a, b) => a.localeCompare(b));

    sortedStudents.forEach(student => {
        const item = document.createElement('div');
        item.className = 'student-item';
        item.setAttribute('data-name', student);
        item.draggable = true;

        // Находим место студента
        let seatInfo = getSeatLabel(student) || 'Не назначено';
        if (seatInfo === 'Запасные') {
            item.classList.add('reserve');
        } else if (seatInfo !== 'Не назначено') {
            item.classList.add('assigned');
        }

        item.textContent = `${student} - ${seatInfo}`;

        container.appendChild(item);
    });
}

// Экспорт в Excel
document.getElementById('exportBtn').addEventListener('click', function() {
    const exportData = [];

    // Без шапки: 1-й столбец - имя, 2-й - место (например "8Я"), чтобы файл можно было загрузить обратно
    students.forEach(student => {
        exportData.push([student, getSeatLabel(student)]);
    });

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet(exportData);
    XLSX.utils.book_append_sheet(wb, ws, 'Рассадка');
    XLSX.writeFile(wb, 'рассадка_детей.xlsx');
});

// Экспорт в текстовом формате
document.getElementById('exportTextBtn').addEventListener('click', function() {
    let exportText = '';

    students.forEach(student => {
        exportText += `${student}\t${getSeatLabel(student)}\n`;
    });

    const blob = new Blob([exportText], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'рассадка_детей.txt';
    a.click();
    URL.revokeObjectURL(url);
});

// Инициализация при загрузке страницы
window.onload = function() {
    initClassroom();
};