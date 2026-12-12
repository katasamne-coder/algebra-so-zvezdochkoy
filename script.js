'use strict';
const STORAGE_KEY='algebra-nestandartno-v2';
let progress={completed:{},tests:[]};
try{const raw=JSON.parse(localStorage.getItem(STORAGE_KEY)||'{}');if(raw&&typeof raw==='object')progress={completed:raw.completed||{},tests:Array.isArray(raw.tests)?raw.tests:[]}}catch(e){}
const state={page:'home',grade:null,level:'all',search:'',taskId:null,lessonId:null,hint:0,solution:false,test:null};
const $=id=>document.getElementById(id);
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const levelName=l=>({1:'Базовый',2:'Повышенный',3:'Высокий'})[l];
const lvl=t=>`<span class="pill level${t.level}">${levelName(t.level)}</span>`;
const done=id=>Boolean(progress.completed[id]);
const count=(g=null)=>TASKS.filter(t=>(g===null||t.grade===g)&&done(t.id)).length;
function save(){if(window.algebraGuestMode)return;try{localStorage.setItem(STORAGE_KEY,JSON.stringify(progress))}catch(e){}}
// Используется только после проверки сессии ученика; гостевой прогресс не передаётся.
window.algebraGetLocalCompletedTasks=function(){
  if(window.algebraGuestMode)return [];
  return TASKS.filter(t=>progress.completed[t.id] && [7,8,9].includes(Number(t.grade)))
    .map(t=>({id:String(t.id),grade:Number(t.grade)}));
};
window.algebraSetGuestMode=function(active){
  window.algebraGuestMode=Boolean(active);
  if(active){progress={completed:{},tests:[]};state.test=null;}
  else{try{const raw=JSON.parse(localStorage.getItem(STORAGE_KEY)||'{}');progress={completed:raw.completed||{},tests:Array.isArray(raw.tests)?raw.tests:[]}}catch(e){progress={completed:{},tests:[]}}}
};
window.algebraResetStudentLocalProgress=function(userId){
  try{
    const prior=localStorage.getItem('algebra-progress-current-user');
    if(prior===userId)return;
    if(prior){
      localStorage.setItem('algebra-progress-backup:'+prior,JSON.stringify(progress));
      localStorage.setItem('algebra-trainer-backup:'+prior,localStorage.getItem('algebra-trainer-theory-90-v1')||'{}');
    }else{
      // Do not lose data from the website before account-specific storage existed.
      localStorage.setItem('algebra-legacy-progress-backup',JSON.stringify(progress));
      localStorage.setItem('algebra-legacy-trainer-backup',localStorage.getItem('algebra-trainer-theory-90-v1')||'{}');
    }
    const restored=JSON.parse(localStorage.getItem('algebra-progress-backup:'+userId)||'{}');
    progress={completed:restored.completed||{},tests:Array.isArray(restored.tests)?restored.tests:[]};
    localStorage.setItem(STORAGE_KEY,JSON.stringify(progress));
    localStorage.setItem('algebra-trainer-theory-90-v1',localStorage.getItem('algebra-trainer-backup:'+userId)||'{}');
    localStorage.setItem('algebra-progress-current-user',userId);
  }catch(e){console.warn('Не удалось переключить локальный прогресс аккаунта',e);}
};
window.algebraReceiveSyncedBank=function(keys){for(const id of keys){progress.completed[id]=true;}save();if(state.page==='progress'||state.page==='class')go(state.page);};
function parseAnswer(s){const v=String(s).trim().replace(/\s/g,'').replace(/,/g,'.').replace(/−/g,'-');if(/^[-+]?\d+(\.\d+)?$/.test(v))return Number(v);if(/^[-+]?\d+(\.\d+)?\/[-+]?\d+(\.\d+)?$/.test(v)){const [a,b]=v.split('/').map(Number);return b===0?NaN:a/b}return NaN}
function isCorrect(v,answer){return Number.isFinite(v)&&Math.abs(v-answer)<1e-8}
function showFeedback(id,ok,good='Верно! Отличная работа.',bad='Пока неверно. Попробуй ещё раз.') {const el=$(id);if(el){el.className='feedback show '+(ok?'ok':'no');el.textContent=ok?good:bad}}
const app=$('app');
function chooseGrade(grade){
  if(![7,8,9].includes(Number(grade)))return;
  if(state.test&&state.test.status==='running'&&!confirm('Текущая контрольная будет отменена. Сменить класс?'))return;
  state.test=null;
  go('class',{grade:Number(grade),lessonId:null,taskId:null,search:'',level:'all'});
}

function getNavigationState() {
  return {
    page: state.page,
    grade: state.grade,
    lessonId: state.lessonId,
    taskId: state.taskId,
    level: state.level,
    search: state.search
  };
}
history.replaceState(
  getNavigationState(),
  "",
  window.location.href
);
window.addEventListener("popstate", function(event) {
  if (!event.state) return;

  Object.assign(state, event.state);

  go(state.page, {}, false);
});
function go(page,params={},addToHistory=true){
  if((page==='test'||page==='progress') && ['teacher','guest'].includes(window.AlgebraRoles?.getRole?.()))page=state.grade===null?'home':'class';
  if(page!=='home'&&page!=='class'&&state.grade===null&&!('grade' in params))page='home';
  state.page=page;Object.assign(state,params);
  if(page==='home')state.grade=null;
  
if (addToHistory) {
  history.pushState(
    getNavigationState(),
    "",
    window.location.href
  );
}
  const labels={home:'Главная / Выбор класса',class:`${state.grade} класс / Обзор`,lessons:`${state.grade} класс / Мини-уроки`,practice:`${state.grade} класс / Банк задач`,test:`${state.grade} класс / Моя контрольная`,progress:`${state.grade} класс / Мой прогресс`,trainer:`${state.grade} класс / Тренажёр знаний`};
  document.querySelectorAll('[data-page]').forEach(b=>b.classList.toggle('active',b.dataset.page===page));
  $('breadcrumb').textContent=labels[page];
  $('currentGrade').textContent=state.grade===null?'Сначала выбери класс':`${state.grade} класс`;
  document.querySelector('.sidebar').classList.toggle('grade-chosen',state.grade!==null);
  app.innerHTML=({home:homePage,class:classPage,lessons:lessonsPage,practice:practicePage,test:testPage,progress:progressPage,trainer:()=>window.Trainer.page()})[page]();
  document.querySelector('.sidebar').classList.remove('open');window.scrollTo(0,0);
}
function homePage(){return `<section class="hero grade-hero"><div><p class="eyebrow">АЛГЕБРА · 7–9 КЛАССЫ</p><h1>Алгебра со звёздочкой<span class="title-star">✳</span></h1><p>Выбери класс, чтобы начать.</p></div><div class="hero-visual"><div class="abstract-math"><span>∑</span><span>×</span><span>√</span><span>π</span></div></div></section><div class="section-heading"><h2>Выбери класс</h2></div><div class="grade-grid">${[7,8,9].map(g=>`<button class="grade-card" onclick="chooseGrade(${g})"><span class="grade-card-num">${g}</span><span class="grade-card-info"><strong>${g} класс</strong><small>${LESSONS.filter(l=>l.grade===g).length} мини-урока · ${TASKS.filter(t=>t.grade===g).length} задач</small></span><span class="grade-arrow">↗</span></button>`).join('')}</div>`}
function classPage(){const g=state.grade;return `<div class="class-intro"><div><p class="eyebrow">РАЗДЕЛЫ</p><h1>${g} класс</h1><button class="back" onclick="go('home')">← Другой класс</button></div><span class="class-emblem">${g}</span></div><div class="stats-grid"><div class="stat"><strong>${LESSONS.filter(l=>l.grade===g).length}</strong><small>мини-урока</small></div><div class="stat"><strong>${TASKS.filter(t=>t.grade===g).length}</strong><small>задач</small></div><div class="stat"><strong>3</strong><small>уровня</small></div><div class="stat"><strong>${count(g)}</strong><small>решено</small></div></div><div class="section-heading"><h2>Выбери раздел</h2></div><div class="cards route-cards"><div class="card"><div class="card-icon violet">▣</div><h3>Тренажёр знаний</h3><button class="link-btn" onclick="go('trainer')">Открыть →</button></div><div class="card"><div class="card-icon violet">▤</div><h3>Мини-уроки</h3><button class="link-btn" onclick="go('lessons',{lessonId:null})">Открыть →</button></div><div class="card"><div class="card-icon peach">✎</div><h3>Банк задач</h3><button class="link-btn" onclick="go('practice',{taskId:null,level:'all',search:''})">Открыть →</button></div><div class="card student-route"><div class="card-icon mint">◈</div><h3>Контрольная</h3><button class="link-btn" onclick="go('test')">Открыть →</button></div><div class="card student-route"><div class="card-icon rose">▥</div><h3>Мой прогресс</h3><button class="link-btn" onclick="go('progress')">Открыть →</button></div></div>`}
function gradeControls(){return `<div class="grade-context"><span class="pill">${state.grade} класс</span><button class="link-btn" onclick="go('class')">← К разделам класса</button></div>`}
const lessonSession = { id: null, index: 0, answers: {}, checked: {}, hints: {} };
const LESSON_QUESTIONS = {
  L1: [
    {type:'text',q:'Что известно из условия? Что общего у двух участков пути?',hint:'Обрати внимание на скорости и на слова «по той же дороге».',sample:'Туда автомобиль ехал со скоростью 60 км/ч, обратно — 40 км/ч. Расстояния в обе стороны равны.'},
    {type:'text',q:'Что нужно найти и как определяется средняя скорость?',hint:'Не усредняй скорости. Вспомни отношение всего пути ко всему времени.',sample:'Нужно найти среднюю скорость за всю поездку: весь пройденный путь разделить на общее время.'},
    {type:'text',q:'Как найти время, если расстояние не указано?',hint:'Обозначь расстояние в одну сторону буквой S.',sample:'Пусть S > 0 — расстояние в одну сторону. Тогда t₁ = S/60, t₂ = S/40, всё время t = S/24, а весь путь — 2S.'},
    {type:'number',q:'Для самопроверки возьмём S = 120 км. Сколько часов займёт поездка туда и обратно?',hint:'120/60 + 120/40.',answer:5,sample:'2 + 3 = 5 часов.'},
    {type:'number',q:'Чему равна средняя скорость в км/ч?',hint:'Для S = 120 весь путь — 240 км. Или используй формулу 2S / (S/24).',answer:48,sample:'240/5 = 48 км/ч. В общем случае 2S/(S/24) = 48 км/ч.'}
  ],
  L2: [
    {type:'text',q:'Что требуется доказать? Достаточно ли проверить несколько значений n?',hint:'Утверждение должно быть верным при любом натуральном n.',sample:'Нужно показать, что выражение всегда имеет множитель 16. Проверка отдельных n не является доказательством.'},
    {type:'text',q:'Какую формулу можно применить вместо раскрытия квадратов?',hint:'Перед нами разность двух квадратов.',sample:'a² − b² = (a − b)(a + b), где a = n + 5, b = n − 3.'},
    {type:'number',q:'Какой числовой множитель получится в первой скобке: (n + 5) − (n − 3)?',hint:'Аккуратно раскрой скобки.',answer:8,sample:'n + 5 − n + 3 = 8.'},
    {type:'number',q:'На какое число делится выражение после преобразования 8(2n + 2) = 16(n + 1)?',hint:'Выдели постоянный множитель.',answer:16,sample:'16 — постоянный множитель; n + 1 — целое число. Значит, делимость доказана.'}
  ],
  L3: [
    {type:'text',q:'В каком случае линейное уравнение kx = b не имеет решений?',hint:'Что произойдёт, если коэффициент k равен нулю?',sample:'Если k = 0, но b ≠ 0, получится невозможное равенство 0·x = ненулевое число.'},
    {type:'text',q:'Какие значения a обращают коэффициент a² − 4 в нуль?',hint:'Используй разность квадратов.',sample:'a² − 4 = 0, значит a = 2 или a = −2.'},
    {type:'number',q:'При каком значении a исходное уравнение не имеет решений?',hint:'При a = 2 получаем 0·x = 4; при a = −2 получаем 0·x = 0.',answer:2,sample:'a = 2, потому что 0·x = 4 невозможно.'}
  ],
  L4: [
    {type:'text',q:'Что нужно заметить в выражении под корнем?',hint:'Сравни его с формулой (a − b)².',sample:'7 − 4√3 может быть квадратом разности, так как 4√3 = 2·2·√3.'},
    {type:'number',q:'Какое натуральное число можно взять в качестве a в квадрате (a − √3)²?',hint:'Нужно, чтобы 2a√3 = 4√3.',answer:2,sample:'a = 2. Получается (2 − √3)².'},
    {type:'text',q:'Почему √((2 − √3)²) равно 2 − √3, а не его противоположности?',hint:'Вспомни свойство √(u²)=|u|.',sample:'Поскольку 2 > √3, выражение 2 − √3 положительно, поэтому |2 − √3| = 2 − √3.'},
    {type:'text',q:'Запиши окончательный ответ.',hint:'Подумай, как раскрывается модуль.',sample:'2 − √3.'}
  ],
  L5: [
    {type:'text',q:'Что нам известно о корнях из теоремы Виета?',hint:'Уравнение приведённое: x² − 5x + 2 = 0.',sample:'Сумма корней x₁ + x₂ = 5, произведение x₁x₂ = 2. Дискриминант 17 > 0.'},
    {type:'text',q:'Как выразить x₁² + x₂² через сумму и произведение?',hint:'Раскрой (x₁ + x₂)².',sample:'x₁² + x₂² = (x₁ + x₂)² − 2x₁x₂.'},
    {type:'number',q:'Чему равно значение x₁² + x₂²?',hint:'Подставь сумму 5 и произведение 2.',answer:21,sample:'5² − 2·2 = 25 − 4 = 21.'}
  ],
  L6: [
    {type:'text',q:'Какое значение x исключено из области определения?',hint:'Знаменатель дроби не может обращаться в нуль.',sample:'x ≠ 4.'},
    {type:'text',q:'Как упростить формулу функции при допустимых x?',hint:'Вынеси x за скобку в числителе.',sample:'y = x(x − 4)/(x − 4) = x при x ≠ 4.'},
    {type:'text',q:'Как выглядит график после сокращения?',hint:'Не забудь исходное ограничение x ≠ 4.',sample:'Прямая y = x с выколотой точкой (4; 4).'},
    {type:'number',q:'При каком значении m горизонтальная прямая y = m не пересечёт этот график?',hint:'Какую ординату имеет выколотая точка?',answer:4,sample:'m = 4: единственная возможная точка пересечения (4; 4) исключена.'}
  ],
  L7: [
    {type:'text',q:'Что известно о последовательности пройденных расстояний?',hint:'Каждый день расстояние увеличивается на одну и ту же величину.',sample:'Это арифметическая прогрессия: a₁ = 10, n = 7, S₇ = 112. Найти a₇.'},
    {type:'text',q:'Какая формула поможет найти последний член без вычисления разности?',hint:'Вспомни формулу суммы через первый и последний члены.',sample:'Sₙ = (a₁ + aₙ)n/2.'},
    {type:'number',q:'Сколько километров турист прошёл в последний день?',hint:'112 = (10 + a₇)·7/2.',answer:22,sample:'112·2/7 = 32 = 10 + a₇, значит a₇ = 22 км.'}
  ],
  L8: [
    {type:'text',q:'Как заменить модуль двойным неравенством?',hint:'Для c > 0: |u| < c означает −c < u < c.',sample:'−6 < x² − 5x < 6, то есть система x² − 5x + 6 > 0 и x² − 5x − 6 < 0.'},
    {type:'text',q:'Какие промежутки получаются из первого неравенства?',hint:'Разложи x² − 5x + 6 на множители.',sample:'(x − 2)(x − 3) > 0, поэтому x ∈ (−∞; 2) ∪ (3; +∞).'},
    {type:'text',q:'А какие промежутки даёт второе неравенство?',hint:'Разложи x² − 5x − 6.',sample:'(x − 6)(x + 1) < 0, поэтому x ∈ (−1; 6).'},
    {type:'text',q:'Какой ответ получаем после пересечения промежутков?',hint:'Учти, что неравенства строгие.',sample:'(−1; 2) ∪ (3; 6).'}
  ],
  L9: [
    {type:'text',q:'Как найти корни квадратного уравнения, зависящие от a?',hint:'Дискриминант неожиданно не зависит от параметра.',sample:'D = (−2a)² − 4(a² − 1) = 4. Корни x₁ = a − 1 и x₂ = a + 1.'},
    {type:'text',q:'Какой из двух корней меньше и какое условие достаточно проверить?',hint:'Сравни a − 1 и a + 1.',sample:'Меньший корень равен a − 1. Достаточно потребовать a − 1 > 3.'},
    {type:'number',q:'Какое граничное значение a получается из a − 1 > 3?',hint:'Реши неравенство: a > ...',answer:4,sample:'a > 4. Равенство a = 4 не подходит, поскольку корень тогда равен 3.'},
    {type:'text',q:'Сформулируй ответ для параметра.',hint:'Не забудь строгий знак.',sample:'a > 4.'}
  ]
};

function resetLessonSession(id) {
  lessonSession.id = id;
  lessonSession.index = 0;
  lessonSession.answers = {};
  lessonSession.checked = {};
  lessonSession.hints = {};
}

function openInteractiveLesson(id) {
  resetLessonSession(id);
  go('lessons', { lessonId: id });
}

function lessonsPage() {
  if (!state.lessonId) {
    return `<div class="page-heading"><p class="eyebrow">ШАГ 01 · УЧИМСЯ РАССУЖДАТЬ</p><h1>Мини-уроки</h1><p class="lead">Решай задачи через наводящие вопросы, подсказки и самостоятельные вычисления.</p></div>
      ${gradeControls()}
      <div class="lesson-list">${LESSONS.filter(l => l.grade === state.grade).map((l,i)=>`<div class="card lesson-card"><span class="ordinal">УРОК ${String(i+1).padStart(2,'0')}</span><span class="pill level${l.level}">${levelName(l.level)}</span><p class="topic-line">Тема программы: ${esc(l.topic)}</p><h3>${esc(l.title)}</h3><p>${esc(l.intro)}</p><button class="link-btn" onclick="openInteractiveLesson('${l.id}')">Начать урок →</button></div>`).join('')}</div>`;
  }
  const lesson = LESSONS.find(l => l.id === state.lessonId && l.grade === state.grade);
  if (!lesson) return '<p>Урок не найден.</p>';
  if (lessonSession.id !== lesson.id) resetLessonSession(lesson.id);
  const tips = [7,8].includes(lesson.grade) ? '' : `<details class="lesson-solution lesson-tips"><summary>💡 Как действовать?</summary><p>Это подсказка, а не готовое решение.</p><ol><li>Выдели известные и искомые величины.</li><li>Подумай, как применить метод «${esc(lesson.method)}».</li><li>Выполни необходимые преобразования и проверь вывод.</li></ol></details>`;
  return `<button class="back" onclick="go('lessons',{lessonId:null})">← Все мини-уроки</button>
    <article class="content-panel interactive-lesson">
      <div class="tags"><span class="pill">${lesson.grade} класс</span><span class="pill level${lesson.level}">${levelName(lesson.level)}</span><span class="pill">${esc(lesson.method)}</span></div>
      <h1>${esc(lesson.title)}</h1><p class="lesson-topic">Тема школьной программы: ${esc(lesson.topic)}</p>
      ${tips}
      <section class="lesson-section"><div class="example"><p class="eyebrow">УСЛОВИЕ ЗАДАЧИ</p><p class="example-question">${esc(lesson.example)}</p></div>
      <div id="lessonQuestionArea">${lessonQuestionHTML(lesson)}</div></section>
      <div class="actions"><button class="btn secondary" onclick="go('lessons',{lessonId:null})">К другим урокам</button><button class="btn" onclick="go('practice',{taskId:null})">Банк задач →</button></div>
    </article>`;
}

function lessonQuestionHTML(lesson) {
  const list = LESSON_QUESTIONS[lesson.id] || [];
  const i = lessonSession.index;
  if (i >= list.length) return `<div class="heuristic-sample"><h2>Мини-урок завершён!</h2><p>Все вопросы пройдены. Итог: ${esc(lesson.answerText ?? lesson.answer)}</p><button class="btn secondary" onclick="resetLessonSession('${lesson.id}');refreshLessonQuestion()">Пройти заново</button></div>`;
  const q = list[i], value = lessonSession.answers[i] || '', status = lessonSession.checked[i];
  const editor = q.type === 'number' ? `<label for="lessonQuestionInput">Числовой ответ</label><input class="input math-answer" id="lessonQuestionInput" inputmode="decimal" value="${esc(value)}" oninput="saveLessonQuestion(this.value)" placeholder="Например, 48 или 1/2">
    ${mathKeyboardHTML("lessonQuestionInput")}
    <button type="button" class="btn" onclick="checkLessonQuestion()">Проверить ответ</button>` : `<textarea id="lessonQuestionInput" class="input heuristic-textarea" oninput="saveLessonQuestion(this.value)" placeholder="Запиши свои рассуждения...">${esc(value)}</textarea>
    <button type="button" class="btn" onclick="checkLessonQuestion()">Сравнить с образцом</button>`;
  return `<div class="heuristic-box"><p class="eyebrow">ВОПРОС ${i+1} ИЗ ${list.length}</p><h2>${esc(q.q)}</h2>${editor}
    <div class="actions"><button type="button" class="btn secondary" onclick="toggleLessonHint()">${lessonSession.hints[i]?'Скрыть подсказку':'Нужна подсказка?'}</button></div>
    ${lessonSession.hints[i] ? `<div class="hint-box"><strong>Подсказка</strong><p>${esc(q.hint)}</p></div>` : ''}
    ${status==='wrong' ? '<div class="feedback show no" role="status">Ответ пока неверный. Проверь вычисления или воспользуйся подсказкой.</div>' : ''}
    ${status==='empty' ? '<div class="feedback show no" role="status">Сначала введи ответ.</div>' : ''}
    ${status==='ok' ? `<div class="heuristic-sample" role="status"><strong>${q.type==='number'?'Верно!':'Возможный ответ'}</strong><p>${esc(q.sample)}</p>${q.type==='text'?'<small>Сравни смысл своих рассуждений: дословное совпадение не требуется.</small>':''}</div>` : ''}
    <div class="heuristic-navigation"><button type="button" class="btn secondary" ${i===0?'disabled':''} onclick="moveLessonQuestion(-1)">← Назад</button>
    <button type="button" class="btn" ${status!=='ok'?'disabled':''} onclick="moveLessonQuestion(1)">${i===list.length-1?'Завершить урок':'Следующий вопрос →'}</button></div></div>`;
}

function refreshLessonQuestion() {
  const node = document.getElementById('lessonQuestionArea');
  const lesson = LESSONS.find(l => l.id === state.lessonId);
  if (node && lesson) node.innerHTML = lessonQuestionHTML(lesson);
}
function saveLessonQuestion(value) {
  const i = lessonSession.index;
  lessonSession.answers[i] = value;
  if (lessonSession.checked[i]) {
    delete lessonSession.checked[i];
    const node = document.getElementById('lessonQuestionArea');
    if (node) {
      node.querySelectorAll('.heuristic-sample, .feedback').forEach(el => el.remove());
      const buttons = node.querySelectorAll('.heuristic-navigation button');
      if (buttons.length > 1) buttons[1].disabled = true;
    }
  }
}
function checkLessonQuestion() {
  const q = LESSON_QUESTIONS[state.lessonId][lessonSession.index];
  const value = (lessonSession.answers[lessonSession.index] || '').trim();
  lessonSession.checked[lessonSession.index] = !value ? 'empty' : q.type==='number' && !isCorrect(parseAnswer(value),q.answer) ? 'wrong' : 'ok';
  refreshLessonQuestion();
}
function toggleLessonHint() {
  const i=lessonSession.index;
  lessonSession.hints[i] = !lessonSession.hints[i];
  refreshLessonQuestion();
}
function moveLessonQuestion(delta) {
  if (delta>0 && lessonSession.checked[lessonSession.index] !== 'ok') return;
  const max = LESSON_QUESTIONS[state.lessonId].length;
  lessonSession.index = Math.max(0,Math.min(max,lessonSession.index+delta));
  if(lessonSession.index===max){const lesson=LESSONS.find(x=>x.id===state.lessonId);window.AlgebraLearningProgress?.record('lesson',String(state.lessonId),Number(lesson?.grade||state.grade),1,1);}
  refreshLessonQuestion();
}
// Полная математическая клавиатура: числа, выражения, переменные и специальные символы.
// Сохраняем естественный ввод: символ √ вставляется без автоматически добавленной скобки.
function mathKeyboardHTML(targetId) {
  // Клавиатура добровольная: не загромождает экран, пока ученик не попросит её.
  const keys=['7','8','9','⌫','4','5','6','−','1','2','3','+','0',',','.','×','x','y','a','/','(',')','√','^','|','<','>','='];
  const markup=keys.map(k=>`<button type="button" class="math-key" aria-label="${k==='⌫'?'Удалить символ':'Вставить '+k}" onclick="pressMathKey('${targetId}','${k}')">${k}</button>`).join('');
  return `<div class="math-keyboard-wrapper"><button type="button" class="math-keyboard-toggle" aria-expanded="false" onclick="toggleMathKeyboard(this)">⌨ Математическая клавиатура <span aria-hidden="true">▾</span></button><div class="math-keyboard" role="group" aria-label="Математическая клавиатура" hidden>${markup}</div></div>`;
}
function toggleMathKeyboard(button){
  const board=button.nextElementSibling;
  if(!board)return;
  board.hidden=!board.hidden;
  button.setAttribute('aria-expanded',String(!board.hidden));
  button.innerHTML=board.hidden?'⌨ Математическая клавиатура <span aria-hidden="true">▾</span>':'⌨ Скрыть клавиатуру <span aria-hidden="true">▴</span>';
}

function pressMathKey(targetId,k) {
  const el=document.getElementById(targetId);
  if(!el)return;
  el.focus();
  const a=el.selectionStart ?? el.value.length, b=el.selectionEnd ?? el.value.length;
  if(k==='⌫')el.setRangeText('',a===b?Math.max(0,a-1):a,b,'end');
  else el.setRangeText(k,a,b,'end');
  // Тот же обработчик input, что и при обычном вводе с клавиатуры.
  el.dispatchEvent(new Event('input',{bubbles:true}));
}
function pressLessonKey(k){pressMathKey('lessonQuestionInput',k);}

function filteredTasks(){return TASKS.filter(t=>t.grade===state.grade&&(state.level==='all'||t.level===Number(state.level))&&(t.title+' '+t.strategy+' '+t.q).toLowerCase().includes(state.search.toLowerCase()))}
function practicePage(){if(state.taskId){const t=TASKS.find(x=>x.id===state.taskId);if(!t)return 'Задача не найдена';return `<button class="back" onclick="go('practice',{taskId:null})">← Вернуться в банк задач</button><div class="wide-layout"><article class="content-panel"><div class="tags"><span class="pill">${t.grade} класс</span>${lvl(t)}<span class="pill">${esc(t.strategy)}</span></div><h1>${esc(t.title)}</h1><p class="question">${esc(t.q)}</p><form onsubmit="checkPractice(event,'${t.id}')"><label class="control-label" for="answer">Твой ответ</label><div class="answer-row"><input class="input" id="answer" aria-label="Ответ на задачу" required autocomplete="off" placeholder="Число, дробь или выражение"><button class="btn">Проверить ответ →</button></div>${mathKeyboardHTML("answer")}</form><div id="answerFeedback" class="feedback" role="status"></div><hr class="divider"><div class="actions"><button class="btn secondary" id="hintButton" onclick="revealHint()">💡 Получить подсказку</button><button class="btn neutral" onclick="toggleSolution()">${state.solution?'Скрыть решение':'Посмотреть решение'}</button></div><div id="hintArea">${state.hint?`<div class="hint-box"><strong>Подсказка ${state.hint} из ${t.hints.length}</strong><p>${esc(t.hints[state.hint-1])}</p></div>`:''}</div><div id="solutionArea">${state.solution?solutionHtml(t):''}</div></article><aside class="aside-panel"><p class="eyebrow">СТРАТЕГИЯ</p><h3>${esc(t.strategy)}</h3><p>Сначала определи неизвестное и проанализируй условие. Используй подсказки только при необходимости.</p><p class="note">${done(t.id)?'✓ Эта задача уже решена верно.':'○ Задача ещё не отмечена выполненной.'}</p><button class="btn secondary small" onclick="nextTask()">Другая задача →</button></aside></div>`}
const arr=filteredTasks();return `<div class="page-heading"><p class="eyebrow">ШАГ 02 · ПРОБУЕМ САМИ</p><h1>Банк задач</h1><p class="lead">Выбери сложность. Каждую задачу можно решать в своём темпе, используя подсказки и разобранные решения.</p></div><div class="controls">${gradeControls("state.grade=Number(this.value);state.taskId=null;go('practice')")}<div class="field"><label for="levelSelect">Уровень сложности</label><select class="select" id="levelSelect" onchange="state.level=this.value;go('practice')"><option value="all">Все уровни</option>${[1,2,3].map(l=>`<option value="${l}" ${state.level==l?'selected':''}>${levelName(l)}</option>`).join('')}</select></div><div class="field" style="flex:1.6"><label for="searchInput">Поиск по задачам</label><input class="input" id="searchInput" value="${esc(state.search)}" oninput="state.search=this.value;renderTaskList()" placeholder="Название, метод или условие"></div></div><p class="muted" id="taskTotal">Найдено задач: ${arr.length}</p><div class="task-grid" id="taskGrid">${renderTaskCards(arr)}</div>`}
function renderTaskCards(arr){return arr.length?arr.map((t,i)=>`<button class="task-card" onclick="openTask('${t.id}')"><span class="task-no">${done(t.id)?'✓':String(i+1).padStart(2,'0')}</span><span><strong>${esc(t.title)}</strong><small>${esc(t.strategy)} · ${t.grade} класс</small><span class="tags">${lvl(t)}${done(t.id)?'<span class="pill level1">Решено</span>':''}</span></span></button>`).join(''):'<div class="empty">По выбранным условиям задач нет. Измени фильтры.</div>'}
function renderTaskList(){const arr=filteredTasks();$('taskTotal').textContent='Найдено задач: '+arr.length;$('taskGrid').innerHTML=renderTaskCards(arr)}
function openTask(id){state.hint=0;state.solution=false;go('practice',{taskId:id})}
function checkPractice(e,id){e.preventDefault();const t=TASKS.find(x=>x.id===id);const ans=parseAnswer($('answer').value);if(!Number.isFinite(ans)){showFeedback('answerFeedback',false,'','Введи число, например 12, −3, 0,7 или 7/10.');return}const ok=isCorrect(ans,t.answer);if(ok){progress.completed[id]=true;save();window.AlgebraLearningProgress?.record('bank',String(id),Number(t.grade),1,1);}showFeedback('answerFeedback',ok,'Верно! Задача отмечена как выполненная.','Пока неверно. Проверь вычисления или открой подсказку.')}
function revealHint(){const t=TASKS.find(x=>x.id===state.taskId);state.hint=Math.min(t.hints.length,state.hint+1);$('hintArea').innerHTML=`<div class="hint-box"><strong>Подсказка ${state.hint} из ${t.hints.length}</strong><p>${esc(t.hints[state.hint-1])}</p></div>`;$('hintButton').disabled=state.hint>=t.hints.length}
function solutionHtml(t){return `<div class="hint-box"><h3>Разбор решения</h3><ol>${t.steps.map(s=>`<li>${esc(s)}</li>`).join('')}</ol><span class="answer-tag">Ответ: ${String(t.answer).replace('.',',')}</span></div>`}
function toggleSolution(){state.solution=!state.solution;$('solutionArea').innerHTML=state.solution?solutionHtml(TASKS.find(x=>x.id===state.taskId)):'';document.querySelector('#solutionArea').previousElementSibling.querySelectorAll('button')[1].textContent=state.solution?'Скрыть решение':'Посмотреть решение'}
function nextTask(){const arr=TASKS.filter(t=>t.grade===state.grade);const pos=arr.findIndex(x=>x.id===state.taskId);openTask(arr[(pos+1)%arr.length].id)}
function testPage(){if(state.test&&state.test.status==='running')return runningTest();if(state.test&&state.test.status==='finished')return testResults();const total=TASKS.filter(t=>t.grade===state.grade).length;return `<div class="page-heading"><p class="eyebrow">ШАГ 03 · ПРОВЕРКА ЗНАНИЙ</p><h1>Моя контрольная</h1><p class="lead">Самостоятельно собери вариант из банка заданий. Во время проверки подсказки не показываются, а в конце можно разобрать каждую задачу.</p></div><div class="wide-layout"><article class="content-panel"><h2>Собери свою контрольную</h2><p>Выбери уровни сложности и количество заданий. Вариант составляется случайным образом без повторов.</p><div class="controls">${gradeControls("state.grade=Number(this.value);go('test')")}<div class="field"><label for="testCount">Количество заданий</label><input class="input" type="number" id="testCount" min="1" max="${total}" value="6"></div></div><label class="control-label">Какие уровни включить?</label><div class="checks" style="margin:10px 0 18px">${[1,2,3].map(l=>`<label class="check"><input class="level-check" type="checkbox" value="${l}" checked>${levelName(l)} · ${TASKS.filter(t=>t.grade===state.grade&&t.level===l).length} задач</label>`).join('')}</div><div id="testSetupFeedback" class="feedback" role="status"></div><button class="btn" onclick="startTest()">Сгенерировать контрольную →</button><p class="note" style="margin-top:12px">Если выбранных заданий меньше, чем запрошено, сайт предложит скорректировать параметры.</p></article><aside class="aside-panel"><div class="card-icon violet">◈</div><h3>Как проходит проверка?</h3><p>1. Сайт случайно выбирает задачи из банка по заданным параметрам.</p><p>2. Ты вводишь ответы без подсказок.</p><p>3. По завершении видишь количество верных ответов и решения.</p><p class="note">Для ученика с аккаунтом результат отправляется учителю при наличии подключения. В гостевом режиме контрольные недоступны.</p></aside></div>`}
function startTest(){const levels=[...document.querySelectorAll('.level-check:checked')].map(x=>Number(x.value));const n=Number($('testCount').value);const pool=TASKS.filter(t=>t.grade===state.grade&&levels.includes(t.level));if(!levels.length||!Number.isInteger(n)||n<1||n>pool.length){showFeedback('testSetupFeedback',false,'',`Укажи количество от 1 до ${pool.length} для выбранных уровней.`);return}
for(let i=pool.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]]}state.test={status:'running',grade:state.grade,levels,items:pool.slice(0,n).map(t=>({id:t.id,value:''}))};go('test')}
function runningTest(){const test=state.test;return `<div class="page-heading"><p class="eyebrow">КОНТРОЛЬНАЯ · ${test.grade} КЛАСС</p><h1>Проверка знаний</h1><p>Вариант из ${test.items.length} заданий. Впиши ответы и нажми «Завершить проверку». Ответы пока не оцениваются.</p></div><div class="test-layout"><div class="content-panel"><form id="testForm" onsubmit="finishTest(event)">${test.items.map((item,i)=>{const t=TASKS.find(x=>x.id===item.id);return `<div class="test-question"><div class="tags"><span class="pill">Задание ${i+1} из ${test.items.length}</span>${lvl(t)}</div><h3>${esc(t.title)}</h3><p>${esc(t.q)}</p><label class="control-label" for="t${i}">Твой ответ</label><input class="input test-answer" id="t${i}" name="t${i}" aria-label="Ответ на задачу ${i+1}" value="${esc(item.value)}" placeholder="Например, 7/10"></div><hr class="divider">`}).join('')}<button class="btn" type="submit">Завершить и проверить ответы →</button></form><div class="feedback" id="testFeedback" role="status"></div></div><aside class="aside-panel"><h3>Твой вариант</h3><p>${test.items.length} заданий · ${test.grade} класс</p><p class="note">Подсказки и решения станут доступны после завершения.</p><button class="btn secondary small" onclick="cancelTest()">Отменить контрольную</button></aside></div>`}
function cancelTest(){if(confirm('Отменить текущую контрольную? Введённые ответы не сохранятся.')){state.test=null;go('test')}}
function finishTest(e){e.preventDefault();const test=state.test;let correct=0,invalid=false;test.items.forEach((item,i)=>{item.value=$('t'+i).value.trim();if(item.value&&!Number.isFinite(parseAnswer(item.value)))invalid=true;const task=TASKS.find(x=>x.id===item.id);item.correct=isCorrect(parseAnswer(item.value),task.answer);if(item.correct)correct++});if(invalid){showFeedback('testFeedback',false,'','Ответы должны быть числами или дробями. Исправь формат и попробуй снова.');return}test.status='finished';test.correct=correct;test.date=new Date().toISOString();progress.tests.unshift({date:test.date,grade:test.grade,count:test.items.length,correct});progress.tests=progress.tests.slice(0,50);save();go('test')}
function testResults(){const test=state.test;const percent=Math.round(test.correct/test.items.length*100);return `<div class="page-heading"><p class="eyebrow">КОНТРОЛЬНАЯ ЗАВЕРШЕНА</p><h1>Результаты проверки</h1><p>Посмотри правильные решения и разберись, в чём возникли сложности.</p></div><div class="wide-layout"><article class="content-panel"><div class="test-result"><p>Верных ответов</p><strong>${test.correct} из ${test.items.length}</strong><p>${percent}% правильно</p><div class="bar"><span style="width:${percent}%"></span></div></div><h2 style="margin-top:27px">Разбор заданий</h2>${test.items.map((item,i)=>{const t=TASKS.find(x=>x.id===item.id);return `<div class="result-item"><div class="tags"><span class="pill">№ ${i+1}</span>${lvl(t)}<span class="pill ${item.correct?'level1':'level3'}">${item.correct?'✓ Верно':'✕ Ошибка'}</span></div><h3>${esc(t.title)}</h3><p>${esc(t.q)}</p><p><b>Твой ответ:</b> ${item.value?esc(item.value):'не указан'} · <b>Правильный:</b> ${String(t.answer).replace('.',',')}</p><details><summary class="link-btn" style="cursor:pointer">Посмотреть пошаговое решение</summary>${solutionHtml(t)}</details></div>`}).join('')}<div class="actions"><button class="btn" onclick="state.test=null;go('test')">Сгенерировать новую контрольную →</button><button class="btn secondary" onclick="go('progress')">Мой прогресс</button></div></article><aside class="aside-panel"><div class="card-icon mint">✓</div><h3>Что дальше?</h3><p>Обрати внимание на задания, в которых была ошибка. Ты можешь вернуться к мини-урокам и потренироваться ещё раз.</p><button class="btn secondary small" onclick="go('lessons',{lessonId:null})">К мини-урокам</button></aside></div>`}
function progressPage(){return `<div class="page-heading"><p class="eyebrow">ТВОИ ДОСТИЖЕНИЯ</p><h1>Мой прогресс</h1><p class="lead">Здесь отмечены верно решённые тренировочные задачи и результаты завершённых контрольных. Здесь показаны достижения и история на этом устройстве. Основные учебные результаты авторизованного ученика также передаются учителю.</p></div><div class="stats-grid"><div class="stat"><strong>${count()}</strong><small>задач решено</small></div><div class="stat"><strong>${TASKS.length}</strong><small>задач в банке</small></div><div class="stat"><strong>${progress.tests.length}</strong><small>контрольных пройдено</small></div><div class="stat"><strong>${Math.round(count()/TASKS.length*100)}%</strong><small>освоение банка</small></div></div><div class="section-heading"><h2>Прогресс по классам</h2></div><div class="cards">${[7,8,9].map(g=>{const total=TASKS.filter(t=>t.grade===g).length;const c=count(g);return `<div class="card"><h3>${g} класс</h3><p>${c} из ${total} задач выполнено</p><div class="bar"><span style="width:${Math.round(100*c/total)}%"></span></div><div class="actions"><button class="link-btn" onclick="chooseGrade(${g});go('practice',{level:'all',taskId:null,search:''})">Продолжить →</button></div></div>`}).join('')}</div><div class="section-heading"><h2>История контрольных</h2></div><div class="content-panel">${progress.tests.length?progress.tests.map(r=>`<div class="step"><div class="step-index">✓</div><div><strong>${r.grade} класс · ${r.correct} из ${r.count} (${Math.round(100*r.correct/r.count)}%)</strong><p>${new Date(r.date).toLocaleString('ru-RU')}</p></div></div>`).join(''):'<p>Пока нет завершённых контрольных. Сгенерируй первую, чтобы увидеть здесь свой результат.</p>'}<div class="actions"><button class="btn secondary small" onclick="exportProgress()">↓ Скачать результаты CSV</button><button class="btn neutral small" onclick="resetProgress()">Очистить локальный прогресс</button></div></div>`}
function exportProgress(){const rows=[['Тип','Класс','Название / дата','Результат'],...TASKS.map(t=>['Тренировка',t.grade,t.title,done(t.id)?'Верно':'Не решено']),...progress.tests.map(t=>['Контрольная',t.grade,t.date,`${t.correct}/${t.count}`])];const csv='\uFEFF'+rows.map(r=>r.map(x=>'"'+String(x).replace(/"/g,'""')+'"').join(';')).join('\r\n');const u=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=u;a.download='algebra_progress.csv';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}
function resetProgress(){if(confirm('Удалить весь сохранённый прогресс и историю контрольных на этом устройстве?')){progress={completed:{},tests:[]};save();go('progress')}}
document.querySelectorAll('[data-page]').forEach(b=>b.addEventListener('click',e=>{e.preventDefault();const page=b.dataset.page;if(state.grade===null&&page!=='home')return;go(page,{lessonId:null,taskId:null,search:''})}));
$('menuButton').addEventListener('click',()=>document.querySelector('.sidebar').classList.toggle('open'));
window.ALGEBRA_CHECK=()=>({tasks:TASKS.length,lessons:LESSONS.length,grades:[7,8,9].map(g=>({grade:g,tasks:TASKS.filter(x=>x.grade===g).length,lessons:LESSONS.filter(x=>x.grade===g).length})),uniqueIds:new Set(TASKS.map(x=>x.id)).size===TASKS.length});
go('home');
