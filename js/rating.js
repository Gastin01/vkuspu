(() => {
"use strict";
const KEY="kanavalovRating.v1";
const studentsSeed=window.RATING_INITIAL_STUDENTS||[];
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const today=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`};
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const uid=()=>Math.random().toString(36).slice(2,10);
function load(){try{const x=JSON.parse(localStorage.getItem(KEY));if(x&&Array.isArray(x.students)&&Array.isArray(x.sessions)){x.students.forEach(st=>{st.name=String(st.name||"").replace(/^Канавалов/,"Коновалов");});x.sessions.forEach(s=>Object.values(s.results||{}).forEach(r=>{if(r.absent===undefined)r.absent=false;if(r.final===undefined)r.final=2;}));return x;}}catch(e){}return {students:studentsSeed.map((name,i)=>({id:"s"+(i+1),name})),sessions:[],version:2};}
let state=load(), currentPage="ratings", period="day", selectedDate=[...state.sessions].sort((a,b)=>b.date.localeCompare(a.date))[0]?.date||today(), selectedDates=[], sortMetric="total", sortDirection="desc", importMode="block", pendingRows=[], calendarMonth=today().slice(0,7), calendarMode="", calendarOpen=false, editingSessionDate="";
function save(){localStorage.setItem(KEY,JSON.stringify(state));}
function toast(msg){const el=$("#toast");el.textContent=msg;el.classList.add("show");clearTimeout(toast.t);toast.t=setTimeout(()=>el.classList.remove("show"),2600);}
function dateObj(s){return new Date(s+"T12:00:00");}
function weekStart(s){const d=dateObj(s),day=(d.getDay()+6)%7;d.setDate(d.getDate()-day);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;}
function shiftMonth(s,delta){const d=dateObj(s);d.setDate(1);d.setMonth(d.getMonth()+delta);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}`;}
function periodSessions(p=period){if(p==="custom")return state.sessions.filter(s=>selectedDates.includes(s.date));if(p==="day")return state.sessions.filter(s=>s.date===selectedDate);
 const ref=today();if(p==="week"){const start=weekStart(ref),d=dateObj(start);d.setDate(d.getDate()+6);const end=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;return state.sessions.filter(s=>s.date>=start&&s.date<=end&&[1,3].includes(dateObj(s.date).getDay()));}
 let month=ref.slice(0,7),items=state.sessions.filter(s=>s.date.startsWith(month));if(!items.length){month=shiftMonth(ref,-1);items=state.sessions.filter(s=>s.date.startsWith(month));}return items;
}
function metricsFor(studentId,sessions){let algebra=0,geometry=0,behavior=0,final=0,status=0,total=0,classes=0;
 sessions.forEach(s=>{const r=s.results?.[studentId];if(!r||r.absent)return;const a=Number(r.a1)||0,b=Number(r.a2)||0,g=Number(r.geo)||0,beh=Number(r.behavior)||0,fin=Number(r.final)||0,st=(Number(r.st1)||0)+(Number(r.st2)||0)+(Number(r.st3)||0);algebra+=a+b;geometry+=g;behavior+=beh;final+=fin;status+=st;total+=a+b+g+beh+fin+st;classes++;});return {algebra,geometry,behavior,final,status,total,classes};}
function rankingRows(sessions=periodSessions()){return state.students.map(st=>({student:st,...metricsFor(st.id,sessions)}));}
function fmt(n){return Number.isInteger(n)?String(n):Number(n).toFixed(1).replace(".",",");}
function heading(title,sub,extra=""){return `<div class="page-heading"><div><div class="eyebrow">Авторские курсы Андрея Александровича Коновалова</div><h1>${title}</h1><p>${sub}</p></div>${extra}</div>`;}
function rankTable(rows,metric){const sorted=[...rows].sort((a,b)=>(b[metric]-a[metric])||a.student.name.localeCompare(b.student.name,"ru"));return `<table class="rating-table ranking-wide"><thead><tr><th>Место</th><th>Ученик</th><th><button class="sort-head ${sortMetric==="total"?"chosen":""}" data-sort="total">Общий ${sortMetric==="total"?(sortDirection==="desc"?"↓":"↑"):"↕"}</button></th><th><button class="sort-head ${sortMetric==="algebra"?"chosen":""}" data-sort="algebra">Алгебра ${sortMetric==="algebra"?(sortDirection==="desc"?"↓":"↑"):"↕"}</button></th><th><button class="sort-head ${sortMetric==="geometry"?"chosen":""}" data-sort="geometry">Геометрия ${sortMetric==="geometry"?(sortDirection==="desc"?"↓":"↑"):"↕"}</button></th><th>Занятий</th></tr></thead><tbody>${sorted.sort((a,b)=>((a[sortMetric]-b[sortMetric])*(sortDirection==="desc"?-1:1))||a.student.name.localeCompare(b.student.name,"ru")).map((r,i)=>`<tr><td class="rank-number">${i===0?"🥇":i===1?"🥈":i===2?"🥉":i+1}</td><td class="student-name">${esc(r.student.name)}</td><td class="points">${fmt(r.total)}</td><td>${fmt(r.algebra)}</td><td>${fmt(r.geometry)}</td><td class="muted">${r.classes}</td></tr>`).join("")}</tbody></table>`;}
function monthLabel(ym){return dateObj(ym+"-01").toLocaleDateString("ru-RU",{month:"long",year:"numeric"});}
function shiftCalendar(delta){const d=dateObj(calendarMonth+"-01");d.setMonth(d.getMonth()+delta);calendarMonth=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}`;}
function calendarHtml(mode,value){const [yy,mm]=calendarMonth.split("-").map(Number),first=new Date(yy,mm-1,1,12),offset=(first.getDay()+6)%7,days=new Date(yy,mm,0).getDate(),saved=new Set(state.sessions.map(x=>x.date));let cells="";for(let i=0;i<offset;i++)cells+='<span class="calendar-empty"></span>';for(let day=1;day<=days;day++){const d=`${yy}-${String(mm).padStart(2,"0")}-${String(day).padStart(2,"0")}`,has=saved.has(d),chosen=mode==="rating"?d===selectedDate:mode==="multi"?selectedDates.includes(d):d===value;const disabled=mode==="rating"&&!has;cells+=`<button type="button" class="calendar-day ${chosen?"selected":""} ${has?"has-session":""}" data-calendar-date="${d}" data-calendar-mode="${mode}" ${disabled?"disabled":""} aria-label="${d}">${day}</button>`;}
return `<div class="calendar-popover" data-calendar-panel="${mode}"><div class="calendar-head"><button type="button" class="calendar-nav" data-calendar-shift="-1" aria-label="Предыдущий месяц">‹</button><strong>${monthLabel(calendarMonth)}</strong><button type="button" class="calendar-nav" data-calendar-shift="1" aria-label="Следующий месяц">›</button></div><div class="calendar-weekdays">${["Пн","Вт","Ср","Чт","Пт","Сб","Вс"].map(x=>`<span>${x}</span>`).join("")}</div><div class="calendar-grid">${cells}</div>${mode==="multi"?`<div class="calendar-foot"><span class="hint">Отмеченные даты включаются в рейтинг</span><button class="btn btn-primary btn-small" data-calendar-done>Готово (${selectedDates.length})</button></div>`:mode==="rating"?'<div class="calendar-foot"><span class="hint">Точками отмечены сохранённые занятия</span></div>':''}</div>`;}
function calendarButton(mode,value,label){return `<div class="calendar-wrap"><button type="button" class="field calendar-trigger" data-calendar-toggle="${mode}"><span>▦</span>${label}</button>${calendarOpen&&calendarMode===mode?calendarHtml(mode,value):""}</div>`;}
function ratings(){const sessions=periodSessions(),rows=rankingRows(sessions),dates=[...state.sessions].sort((a,b)=>b.date.localeCompare(a.date));const label=period==="day"?`Занятие ${new Date(selectedDate+"T12:00:00").toLocaleDateString("ru-RU")}`:period==="week"?"Текущая неделя · понедельник и среда":period==="month"?(sessions[0]?new Date(sessions[0].date+"T12:00:00").toLocaleDateString("ru-RU",{month:"long",year:"numeric"}):"Текущий месяц"):`Выбрано занятий: ${sessions.length}`;
 if(!calendarOpen)calendarMonth=(period==="day"?selectedDate:today()).slice(0,7);
 const toolbarCalendar=period==="day"?calendarButton("rating",selectedDate,new Date(selectedDate+"T12:00:00").toLocaleDateString("ru-RU",{day:"numeric",month:"long",year:"numeric"})):period==="custom"?calendarButton("multi","",`Календарь · ${selectedDates.length} выбрано`):"";
 $("#view").innerHTML=heading("Рейтинг","Все три рейтинга видны одновременно. Нажмите на заголовок баллов, чтобы отсортировать список.",`<button class="btn btn-primary" data-go="import">＋ Внести результаты</button>`)+
 `<div class="panel"><div class="rating-toolbar"><div class="segmented">${[["day","День"],["week","Неделя"],["month","Месяц"],["custom","Выбрать занятия"]].map(([v,t])=>`<button data-period="${v}" class="${period===v?"active":""}">${t}</button>`).join("")}</div>${toolbarCalendar}<div class="rating-period-label">${esc(label)}</div></div><div class="rating-meta"><span>${sessions.length} ${sessions.length===1?"занятие":"занятий"}</span><span>${rows.length} учеников</span></div><div class="table-wrap">${rankTable(rows,sortMetric)}</div><div class="hint">Общий рейтинг включает контрольные, поведение, финальное задание и бонусы статусов. Алгебра — две первые контрольные; геометрия — третья контрольная.</div></div>`;}

function normalizeStatus(s){const x=String(s||"").trim().toLowerCase();if(["дом","home"].includes(x))return "Дом";if(["сб","суббота","sat"].includes(x))return "СБ";if(["нет","no","-"].includes(x))return "Нет";return "";}
function parseCellRow(line){const parts=line.split("\t");const scoreAt=i=>{const raw=(parts[i]??"").trim().replace(",",".");if(raw==="")return null;const n=Number(raw);return Number.isFinite(n)?n:null;};return {tests:[{score:scoreAt(0),status:normalizeStatus(parts[14])},{score:scoreAt(15),status:normalizeStatus(parts[29])},{score:scoreAt(30),status:normalizeStatus(parts[41])}],columns:parts.length};}
function splitRows(text){if(!text)return [];let lines=text.replace(/\r/g,"").split("\n");while(lines.length&&lines[lines.length-1]==="")lines.pop();return lines;}
function parseSeparate(text){return splitRows(text).map(line=>{if(!line.trim())return {score:null,status:""};const parts=line.split(/\t|;/).map(x=>x.trim());let scoreText=parts[0]||"",status=parts[1]||"";if(!status){const m=scoreText.match(/^(-?\d+(?:[.,]\d+)?)\s+(Дом|СБ|Нет)$/i);if(m){scoreText=m[1];status=m[2];}}const n=scoreText===""?null:Number(scoreText.replace(",","."));return {score:Number.isFinite(n)?n:null,status:normalizeStatus(status)};});}
function importPage() {
    const existing = editingSessionDate || $("#sessionDate")?.value || today();

    if (!calendarOpen) {
        calendarMonth = existing.slice(0, 7);
    }

    $("#view").innerHTML =
        heading(
            editingSessionDate ? "Редактировать занятие" : "Внести результаты",
            "Вставьте весь блок из Google Sheets или переключитесь на ввод трёх отдельных столбцов."
        ) +

        `<div class="panel">

            <div class="import-topline">

                <div class="form-group">
                    <label class="field-label">Дата занятия</label>

                    <input
                        id="sessionDate"
                        type="hidden"
                        value="${existing}"
                    >

                    ${editingSessionDate
                        ? `<div class="field field-static">
                            ${new Date(existing + "T12:00:00").toLocaleDateString(
                                "ru-RU",
                                { day: "numeric", month: "long", year: "numeric" }
                            )}
                           </div>`
                        : calendarButton(
                            "entry",
                            existing,
                            new Date(existing + "T12:00:00").toLocaleDateString(
                                "ru-RU",
                                { day: "numeric", month: "long", year: "numeric" }
                            )
                        )
                    }
                </div>

                <div class="segmented import-mode">
                    <button
                        data-import-mode="block"
                        class="${importMode === "block" ? "active" : ""}"
                    >
                        Весь блок занятия · 42 столбца
                    </button>

                    <button
                        data-import-mode="columns"
                        class="${importMode === "columns" ? "active" : ""}"
                    >
                        Три отдельных столбца
                    </button>
                </div>

            </div>

            ${importMode === "columns"
                ? `
                    <div class="import-layout section-gap">
                        ${["Алгебра №1", "Алгебра №2", "Геометрия"]
                            .map((t, i) => `
                                <div class="import-box">
                                    <h3>${t}</h3>
                                    <p>Оценка и соседний столбец статуса отработки.</p>

                                    <textarea
                                        class="textarea"
                                        id="paste${i}"
                                        placeholder="Например:
8\tДом
10\tНет
7\tСБ"
                                    ></textarea>
                                </div>
                            `).join("")
                        }
                    </div>

                    <div class="hint">
                        Статусы: «Дом» = +0,5; «СБ» = 0; «Нет» = +1.
                        Пустая строка сохраняет место ученика.
                    </div>
                `
                : `
                    <div class="block-schema section-gap">
                        <div class="block-schema-card">
                            <strong>Алгебра №1</strong>
                            <span>Столбцы 1–15</span>
                            <small>Оценка · столбец 1</small>
                        </div>

                        <div class="block-schema-card">
                            <strong>Алгебра №2</strong>
                            <span>Столбцы 16–30</span>
                            <small>Оценка · столбец 16</small>
                        </div>

                        <div class="block-schema-card">
                            <strong>Геометрия</strong>
                            <span>Столбцы 31–42</span>
                            <small>Оценка · столбец 31</small>
                        </div>
                    </div>

                    <div class="section-gap">
                        <label class="field-label" for="pasteBlock">
                            Вставьте весь диапазон занятия целиком (45 строк × 42 столбца)
                        </label>

                        <textarea
                            class="textarea full-block-input"
                            id="pasteBlock"
                            placeholder="Скопируйте таблицу из Google Sheets и вставьте сюда.
Портал возьмёт оценки из столбцов 1, 16 и 31, статусы отработки — из столбцов 15, 30 и 42."
                        ></textarea>

                        <div class="hint">
                            Промежуточные критерии не импортируются.
                            Для каждой строки должно быть 42 столбца.
                            Если все три ячейки с оценками пусты,
                            ученик будет отмечен отсутствующим.
                        </div>
                    </div>
                `
            }

            <div class="toolbar section-gap">
                <button class="btn btn-primary" id="previewImport">
                    Проверить и показать предпросмотр
                </button>

                <button class="btn btn-secondary" id="clearImport">
                    Очистить поля
                </button>
            </div>

        </div>

        <div id="importPreview" class="section-gap"></div>`;
}
function makePreview(){const date=$("#sessionDate").value;if(!date){toast("Укажите дату занятия");return;}let parsed;
 if(importMode==="block"){const lines=splitRows($("#pasteBlock").value);if(lines.length!==state.students.length){toast(`Нужно ${state.students.length} строк, сейчас ${lines.length}`);return;}const bad=lines.findIndex(line=>line.split("\t").length!==42);if(bad>=0){toast(`В строке ${bad+1} найдено не 42 столбца. Проверьте копирование диапазона.`);return;}parsed=lines.map(parseCellRow).map(x=>x.tests);}
 else {const cols=[0,1,2].map(i=>parseSeparate($("#paste"+i).value));if(cols.every(c=>!c.length)){toast("Сначала вставьте хотя бы один столбец");return;}if(cols.some(c=>c.length&&c.length!==state.students.length)){toast(`В каждом заполненном поле должно быть ${state.students.length} строк`);return;}parsed=state.students.map((_,i)=>cols.map(c=>c[i]||{score:null,status:""}));}
 const rows=state.students.map((st,i)=>{const tests=parsed[i]||[{score:null,status:""},{score:null,status:""},{score:null,status:""}];const absent=tests.every(t=>t.score===null);return {student:st,tests,absent,behavior:5,final:2};});pendingRows=rows;renderPreview(date,rows);}
function renderPreview(date,rows){const old=state.sessions.find(s=>s.date===date);$("#importPreview").innerHTML=`<div class="panel"><div class="import-summary"><div><div class="panel-title" style="margin:0">Предпросмотр · ${new Date(date+"T12:00:00").toLocaleDateString("ru-RU")}</div><div class="hint">Финальная работа по умолчанию засчитана. Отметьте отсутствие и снимите отметку финальной работы тем, кто её не выполнил.</div></div>${old?'<span class="pill orange">Дата уже есть — сохранение заменит занятие</span>':'<span class="pill green">Новое занятие</span>'}</div>
 <div class="table-wrap"><table class="rating-table preview-table"><thead><tr><th>Ученик</th><th>Алг. 1</th><th>Статус</th><th>Алг. 2</th><th>Статус</th><th>Геом.</th><th>Статус</th><th>Поведение</th><th>Финалка</th><th>Отсутствовал</th><th>Итого</th></tr></thead><tbody>${rows.map((r,i)=>`<tr data-row="${i}" class="${r.absent?"is-absent":""}"><td class="student-name">${esc(r.student.name)}</td>${r.tests.map((t,j)=>`<td><input data-score="${j}" type="number" min="0" max="10" step=".5" value="${t.score??""}" aria-label="Оценка"></td><td><select data-status="${j}"><option value="" ${!t.status?"selected":""}>—</option>${["Дом","СБ","Нет"].map(v=>`<option value="${v}" ${t.status===v?"selected":""}>${v}</option>`).join("")}</select></td>`).join("")}<td><input data-behavior type="number" min="0" max="5" step=".5" value="${r.behavior??5}"></td><td class="center-cell"><label class="check-label final-check" title="Не сдал финальную работу"><input data-final-miss type="checkbox" ${(r.final??2)===0?"checked":""} aria-label="Не сдал финальную работу"></label></td><td class="center-cell"><label class="check-label absent-check" title="Отсутствовал"><input data-absent type="checkbox" ${r.absent?"checked":""} aria-label="Отсутствовал"></label></td><td class="points" data-row-total>—</td></tr>`).join("")}</tbody></table></div>
 <div class="toolbar section-gap"><button class="btn btn-primary" id="saveSession">Сохранить занятие и пересчитать рейтинги</button><button class="btn btn-secondary" id="cancelPreview">Отменить</button></div></div>`;syncAbsentRows();updatePreviewTotals();}
function syncAbsentRows(){ $$(".preview-table tbody tr").forEach(tr=>{const absent=tr.querySelector("[data-absent]")?.checked;tr.classList.toggle("is-absent",!!absent);tr.querySelectorAll("[data-score],[data-status],[data-behavior],[data-final-miss]").forEach(el=>{el.disabled=!!absent;});});}
function readPreview(){return $$(".preview-table tbody tr").map((tr,i)=>{const scores=[...tr.querySelectorAll("[data-score]")].map(x=>x.value===""?0:Number(x.value));const statuses=[...tr.querySelectorAll("[data-status]")].map(x=>x.value);const behavior=Number(tr.querySelector("[data-behavior]").value);const final=tr.querySelector("[data-final-miss]").checked?0:2;const absent=tr.querySelector("[data-absent]").checked;return {student:state.students[i],scores,statuses,behavior,final,absent};});}
function updatePreviewTotals(){const rows=readPreview();rows.forEach((r,i)=>{const bonus=r.statuses.reduce((sum,s)=>sum+(s==="Дом"?.5:s==="Нет"?1:0),0);const total=r.absent?0:r.scores.reduce((sum,n)=>sum+(n||0),0)+bonus+(Number.isFinite(r.behavior)?r.behavior:0)+r.final;const el=$(`[data-row="${i}"] [data-row-total]`);if(el)el.textContent=r.absent?"—":fmt(total);});}
function saveSession(){const date=$("#sessionDate").value,rows=readPreview();if(!date){toast("Укажите дату занятия");return;}for(const r of rows){if(r.absent)continue;if(r.scores.some(n=>!Number.isFinite(n)||n<0||n>10)){toast("Оценка должна быть от 0 до 10");return;}if(!Number.isFinite(r.behavior)||r.behavior<0||r.behavior>5){toast("Поведение должно быть от 0 до 5");return;}}
 const results={};rows.forEach(r=>{results[r.student.id]=r.absent?{absent:true,a1:0,a2:0,geo:0,st1:0,st2:0,st3:0,statuses:["","",""],behavior:0,final:0}:{absent:false,a1:r.scores[0],a2:r.scores[1],geo:r.scores[2],st1:r.statuses[0]==="Дом"?.5:r.statuses[0]==="Нет"?1:0,st2:r.statuses[1]==="Дом"?.5:r.statuses[1]==="Нет"?1:0,st3:r.statuses[2]==="Дом"?.5:r.statuses[2]==="Нет"?1:0,statuses:r.statuses,behavior:r.behavior,final:r.final};});
 const existing=state.sessions.findIndex(s=>s.date===date);const session={id:existing>=0?state.sessions[existing].id:uid(),date,results,updatedAt:new Date().toISOString()};if(existing>=0)state.sessions[existing]=session;else state.sessions.push(session);state.sessions.sort((a,b)=>a.date.localeCompare(b.date));save();selectedDate=date;period="day";editingSessionDate="";calendarOpen=false;toast("Занятие сохранено. Рейтинги обновлены.");go("ratings");}
function studentsPage(query=""){$("#view").innerHTML=heading("Ученики","Состав группы и накопленные результаты.",`<button class="btn btn-primary" id="addStudent">＋ Добавить ученика</button>`)+`<div class="panel"><div class="filter-row"><input id="studentSearch" class="field search-field" placeholder="Найти ученика..." value="${esc(query)}"><span class="pill">${state.students.length} учеников</span></div><div class="table-wrap"><table class="rating-table"><thead><tr><th>№</th><th>Ученик</th><th>Всего баллов</th><th>Алгебра</th><th>Геометрия</th><th>Занятий</th><th></th></tr></thead><tbody id="studentRows">${studentRowsHtml(query)}</tbody></table></div></div>`;}
function studentRowsHtml(query){return state.students.filter(s=>s.name.toLowerCase().includes(query.toLowerCase())).map((s,i)=>{const m=metricsFor(s.id,state.sessions);return `<tr><td class="rank-number">${i+1}</td><td class="student-name">${esc(s.name)}</td><td class="points">${fmt(m.total)}</td><td>${fmt(m.algebra)}</td><td>${fmt(m.geometry)}</td><td>${m.classes}</td><td><button class="btn btn-danger btn-small" data-remove="${s.id}">Удалить</button></td></tr>`;}).join("")||`<tr><td colspan="7" class="muted">Ничего не найдено</td></tr>`;}
function sessionsPage(){$("#view").innerHTML=heading("Занятия и история","Список сохранённых занятий. Здесь можно посмотреть краткую сводку или удалить запись.")+`<div class="panel">${state.sessions.length?`<div class="table-wrap"><table class="rating-table"><thead><tr><th>Дата</th><th>Присутствовало</th><th>Средний балл</th><th>Лидер занятия</th><th></th></tr></thead><tbody>${[...state.sessions].sort((a,b)=>b.date.localeCompare(a.date)).map(s=>{const rs=state.students.map(st=>({st,r:s.results?.[st.id]})).filter(x=>x.r&&!x.r.absent);const scored=rs.map(x=>({name:x.st.name,total:(+x.r.a1||0)+(+x.r.a2||0)+(+x.r.geo||0)+(+x.r.behavior||0)+(+x.r.final||0)+(+x.r.st1||0)+(+x.r.st2||0)+(+x.r.st3||0)})).sort((a,b)=>b.total-a.total);const avg=scored.length?scored.reduce((a,x)=>a+x.total,0)/scored.length:0;return `<tr><td class="student-name">${new Date(s.date+"T12:00:00").toLocaleDateString("ru-RU")}</td><td>${rs.length} / ${state.students.length}</td><td>${fmt(avg)}</td><td>${esc(scored[0]?.name||"—")}</td><td class="history-actions"><button class="btn btn-secondary btn-small" data-open-session="${s.id}">Открыть</button><button class="btn btn-danger btn-small" data-delete-session="${s.id}">Удалить</button></td></tr>`;}).join("")}</tbody></table></div>`:`<div class="empty-state"><strong>История пока пуста</strong>Сохранённые занятия появятся здесь.</div>`}</div>`;}
function sessionDetail(sessionId){const s=state.sessions.find(x=>x.id===sessionId);if(!s){sessionsPage();return;}const entries=state.students.map(st=>{const r=s.results?.[st.id]||{};const total=r.absent?0:(+r.a1||0)+(+r.a2||0)+(+r.geo||0)+(+r.behavior||0)+(+r.final||0)+(+r.st1||0)+(+r.st2||0)+(+r.st3||0);return {st,r,total};});const present=entries.filter(x=>!x.r.absent),avg=present.length?present.reduce((a,x)=>a+x.total,0)/present.length:0;
 $("#view").innerHTML=heading(`Занятие · ${new Date(s.date+"T12:00:00").toLocaleDateString("ru-RU")}`,"Сохранённые результаты всех учеников.",`<button class="btn btn-secondary" data-go="sessions">← К истории</button>`)+`<div class="stats-cards"><div class="stat-card"><div class="stat-label">Присутствовало</div><div class="stat-value">${present.length}<span class="muted">/${state.students.length}</span></div></div><div class="stat-card"><div class="stat-label">Средний балл</div><div class="stat-value">${fmt(avg)}</div></div><div class="stat-card"><div class="stat-label">Максимум</div><div class="stat-value">${fmt(Math.max(0,...present.map(x=>x.total)))}</div></div></div><div class="panel"><div class="toolbar detail-toolbar"><div class="panel-title">Результаты занятия</div><button class="btn btn-primary" data-edit-session="${s.date}">Редактировать занятие</button></div><div class="table-wrap"><table class="rating-table"><thead><tr><th>Ученик</th><th>Алг. 1</th><th>Алг. 2</th><th>Геом.</th><th>Поведение</th><th>Финалка</th><th>Бонусы</th><th>Итого</th><th>Статус</th></tr></thead><tbody>${entries.map(x=>{const r=x.r,b=(+r.st1||0)+(+r.st2||0)+(+r.st3||0);return `<tr><td class="student-name">${esc(x.st.name)}</td><td>${r.absent?"—":fmt(+r.a1||0)}</td><td>${r.absent?"—":fmt(+r.a2||0)}</td><td>${r.absent?"—":fmt(+r.geo||0)}</td><td>${r.absent?"—":fmt(+r.behavior||0)}</td><td>${r.absent?"—":fmt(+r.final||0)}</td><td>${r.absent?"—":fmt(b)}</td><td class="points">${r.absent?"—":fmt(x.total)}</td><td>${r.absent?'<span class="pill gray">Отсутствовал</span>':'<span class="pill green">Присутствовал</span>'}</td></tr>`;}).join("")}</tbody></table></div></div>`;}
function editSession(date){const s=state.sessions.find(x=>x.date===date);if(!s)return;editingSessionDate=date;importMode="columns";go("import");const rows=state.students.map(st=>{const r=s.results?.[st.id]||{},statuses=r.statuses||["","",""];return {student:st,tests:[{score:r.a1??null,status:statuses[0]||""},{score:r.a2??null,status:statuses[1]||""},{score:r.geo??null,status:statuses[2]||""}],absent:!!r.absent,behavior:r.behavior??5,final:r.final??2};});renderPreview(date,rows);}
function settingsPage(){$("#view").innerHTML=heading("Настройки и резервная копия","Сохраните резервную копию перед переносом портала на другой компьютер.")+`<div class="content-grid"><div class="panel backup-panel"><div class="panel-title">Резервная копия</div><p class="hint">Экспорт создаёт JSON-файл со списком учеников и всеми занятиями.</p><div class="backup-export"><button class="btn btn-primary" id="exportData">↓ Скачать резервную копию</button></div><div class="backup-restore"><div class="backup-restore-title">Восстановить из JSON</div><input id="backupFile" class="file-input-hidden" type="file" accept=".json,application/json"><div class="backup-file-row"><label class="btn btn-secondary file-pick" for="backupFile">Выбрать JSON-файл</label><span id="backupFileName" class="file-name">Файл не выбран</span></div><button class="btn btn-secondary" id="importBackup">Восстановить данные</button></div></div><div class="panel"><div class="panel-title">Правила начисления</div><table class="rating-table"><tbody><tr><td>Алгебра №1 и №2</td><td class="points">0–20</td></tr><tr><td>Геометрия</td><td class="points">0–10</td></tr><tr><td>Поведение</td><td class="points">0–5</td></tr><tr><td>Финальное задание</td><td class="points">0 или 2</td></tr><tr><td>Статус «Дом»</td><td class="points">+0,5 за КР</td></tr><tr><td>Статус «СБ»</td><td class="points">0</td></tr><tr><td>Статус «Нет»</td><td class="points">+1 за КР</td></tr></tbody></table><div class="hint">Максимум за занятие: 40 баллов.</div></div></div><div class="notice section-gap"><strong>Важно о хранении.</strong> Данные хранятся в localStorage конкретного браузера и устройства. Для одновременной работы нескольких ассистентов нужна общая база данных.</div>`;}
function go(page){currentPage=page;$$('.nav-item').forEach(b=>b.classList.toggle('active',b.dataset.page===page));({ratings,import:importPage,students:studentsPage,sessions:sessionsPage,settings:settingsPage}[page]||ratings)();}
document.addEventListener("click",e=>{
 const nav=e.target.closest("[data-page]");if(nav){editingSessionDate="";calendarOpen=false;go(nav.dataset.page);return;}const quick=e.target.closest("[data-go]");if(quick){editingSessionDate="";calendarOpen=false;go(quick.dataset.go);return;}
 const calToggle=e.target.closest("[data-calendar-toggle]");if(calToggle){calendarMode=calToggle.dataset.calendarToggle;calendarOpen=!(calendarOpen&&calendarMode===calToggle.dataset.calendarToggle);if(calendarOpen){const v=calToggle.closest(".form-group")?.querySelector("#sessionDate")?.value||selectedDate||today();calendarMonth=v.slice(0,7);}currentPage==="ratings"?ratings():importPage();return;}
 const calShift=e.target.closest("[data-calendar-shift]");if(calShift){shiftCalendar(Number(calShift.dataset.calendarShift));currentPage==="ratings"?ratings():importPage();return;}
 const calDate=e.target.closest("[data-calendar-date]");if(calDate){const d=calDate.dataset.calendarDate,mode=calDate.dataset.calendarMode;if(mode==="multi"){selectedDates=selectedDates.includes(d)?selectedDates.filter(x=>x!==d):[...selectedDates,d];}else if(mode==="rating"){selectedDate=d;period="day";calendarOpen=false;}else if(mode==="entry"){$("#sessionDate").value=d;calendarOpen=false;}currentPage==="ratings"?ratings():importPage();return;}
 if(e.target.closest("[data-calendar-done]")){calendarOpen=false;ratings();return;}
 const openSession=e.target.closest("[data-open-session]");if(openSession){sessionDetail(openSession.dataset.openSession);return;}const editSessionBtn=e.target.closest("[data-edit-session]");if(editSessionBtn){editSession(editSessionBtn.dataset.editSession);return;}
 const per=e.target.closest("[data-period]");if(per){calendarOpen=false;period=per.dataset.period;if(period==="custom"&&!selectedDates.length)selectedDates=state.sessions.map(s=>s.date);ratings();return;}
 const sort=e.target.closest("[data-sort]");if(sort){if(sortMetric===sort.dataset.sort)sortDirection=sortDirection==="desc"?"asc":"desc";else{sortMetric=sort.dataset.sort;sortDirection="desc";}ratings();return;}
 const mode=e.target.closest("[data-import-mode]");if(mode){importMode=mode.dataset.importMode;importPage();return;}
 if(e.target.id==="previewImport")makePreview();if(e.target.id==="clearImport"){["#paste0","#paste1","#paste2","#pasteBlock"].forEach(s=>{if($(s))$(s).value="";});$("#importPreview").innerHTML="";}
 if(e.target.id==="saveSession")saveSession();if(e.target.id==="cancelPreview")$("#importPreview").innerHTML="";
 const absent=e.target.closest("[data-absent]");if(absent){syncAbsentRows();updatePreviewTotals();}
 if(e.target.id==="addStudent"){const name=prompt("Имя и фамилия ученика:");if(name?.trim()){state.students.push({id:uid(),name:name.trim()});save();studentsPage();toast("Ученик добавлен");}}
 const remove=e.target.closest("[data-remove]");if(remove){const st=state.students.find(x=>x.id===remove.dataset.remove);if(st&&confirm(`Удалить ${st.name} из списка? История начислений сохранится в занятиях.`)){state.students=state.students.filter(x=>x.id!==st.id);save();studentsPage();}}
 const del=e.target.closest("[data-delete-session]");if(del&&confirm("Удалить занятие и все его начисления?")){state.sessions=state.sessions.filter(s=>s.id!==del.dataset.deleteSession);save();sessionsPage();toast("Занятие удалено");}
 if(e.target.id==="exportData"){const blob=new Blob([JSON.stringify(state,null,2)],{type:"application/json"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=`rating-backup-${today()}.json`;a.click();URL.revokeObjectURL(a.href);}
 if(e.target.id==="importBackup"){const file=$("#backupFile").files[0];if(!file){toast("Выберите JSON-файл");return;}const reader=new FileReader();reader.onload=()=>{try{const data=JSON.parse(reader.result);if(!Array.isArray(data.students)||!Array.isArray(data.sessions))throw Error();if(confirm("Заменить текущие данные данными из резервной копии?")){state=data;save();go("ratings");toast("Резервная копия восстановлена");}}catch(err){toast("Не удалось прочитать резервную копию");}};reader.readAsText(file);}
 if(e.target.id==="themeToggle"){document.documentElement.classList.toggle("dark-theme");localStorage.setItem("themeMode",document.documentElement.classList.contains("dark-theme")?"dark":"light");}
});
document.addEventListener("input",e=>{if(e.target.id==="studentSearch"){$("#studentRows").innerHTML=studentRowsHtml(e.target.value);}if(e.target.matches("[data-score],[data-behavior]"))updatePreviewTotals();});
document.addEventListener("change",e=>{if(e.target.matches("[data-pick-date]")){const d=e.target.dataset.pickDate;if(e.target.checked&&!selectedDates.includes(d))selectedDates.push(d);else selectedDates=selectedDates.filter(x=>x!==d);ratings();}if(e.target.id==="backupFile"){$("#backupFileName").textContent=e.target.files[0]?.name||"Файл не выбран";}if(e.target.matches("[data-status],[data-final-miss]"))updatePreviewTotals();});
go("ratings");
})();
