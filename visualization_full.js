'use strict';
/* Визуализации 7–9 классов. Подключать последним, после банка и уроков.
 * Не изменяет TASKS / LESSONS и не вызывает сетевых запросов.
 */
(function () {
  if (typeof TASKS === 'undefined' || typeof state === 'undefined') return;
  const E = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const $id = id => document.getElementById(id);
  const descriptions = {
    '7.1.1':['Путь и время','За 3 ч поезд прошёл 210 км, за следующие 2 ч — 180 км. Общий путь 390 км за 5 ч; средняя скорость равна 78 км/ч.','route'],
    '7.1.2':['Возраст на временной шкале','Четыре года назад сыну было 9 лет, матери — 27. Сейчас их возрасты 13 и 31 год, сумма — 44.','timeline'],
    '7.1.3':['Последовательные проценты','Второе изменение цены вычисляется от 1200 ₽, а не от первоначальных 1000 ₽.','percent'],
    '7.1.4':['Десятки и единицы','74 = 7·10 + 4; 47 = 4·10 + 7. Перестановка уменьшает число на 27.','digits'],
    '7.2.1':['Наименьшее общее кратное','6 = 2·3, 8 = 2³, поэтому НОК(6, 8) = 2³·3 = 24.','factor'],
    '7.2.3':['Периодичность остатков','n(n−1) всегда чётно. Для делимости на 3 нужно n ≡ 0 или 1 (mod 3). На отрезке от 1 до 20 таких чисел 13.','remainder'],
    '7.2.4':['Совпадение условий на остатки','Условие n ≡ 2 (mod 3) выполняют 2, 5, 8, 11, 14, …; условие n ≡ 4 (mod 5) выполняют 4, 9, 14, … . Первое совпадение — 14.','sequences'],
    '7.2.5':['Делимость и чётность','n(n+2) делится на 8 при каждом чётном n, а при нечётном — не делится. Среди чисел от 1 до 30 ровно 15 чётных.','remainder'],
    '7.3.2':['Нет решений','При a = 2 левая часть равна 0·x, а правая — 8. Равенство 0 = 8 невозможно.','equation'],
    '7.3.3':['Бесконечно много решений','При a = −1 уравнение превращается в 0·x = 0: подходит любое число x.','equation'],
    '7.3.5':['Допустимые параметры','Положительный целый корень получается, когда a−1 — положительный делитель 12: это 1, 2, 3 или 4 в заданном диапазоне a.','remainder'],
    '8.1.3':['Разность квадратов','(√5+√3)(√5−√3) = (√5)²−(√3)² = 5−3 = 2.','algebra'],
    '8.1.4':['Сопряжённое выражение','Умножаем числитель и знаменатель на √5+2. Знаменатель превращается в 5−4=1.','algebra'],
    '8.1.5':['Квадрат суммы','(3+√2)² = 9+6√2+2 = 11+6√2. Значит, исходный корень равен 3+√2.','algebra'],
    '8.2.3':['Сумма обратных корней','1/x₁+1/x₂ = (x₁+x₂)/(x₁x₂) = 6/5.','viete'],
    '8.2.4':['Раскрытие скобок и Виет','(x₁+1)(x₂+1) = x₁x₂+x₁+x₂+1 = −1+4+1=4.','viete'],
    '8.2.5':['Сумма кубов','x₁³+x₂³ = (x₁+x₂)³−3x₁x₂(x₁+x₂) = 125−15=110.','viete'],
    '8.3.1':['Исключённое значение','Знаменатель x−2 не должен обращаться в ноль. Поэтому x = 2 исключается.','numberline'],
    '8.3.3':['Нули квадратичной функции','x²−4x+3=(x−1)(x−3). График пересекает ось Ox в точках x=1 и x=3.','parabola'],
    '8.3.4':['Выколотая точка','При x ≠ 3 дробь (x²−9)/(x−3) равна x+3; точка (3;6) из графика исключена.','hole'],
    '8.3.5':['Два пересечения','Вершина параболы y=x²−4x+1 находится на высоте −3. Горизонтальная прямая пересекает её дважды при m>−3.','parabola'],
    '9.1.1':['Пять рядов цветочной аллеи','Каждый следующий ряд длиннее предыдущего на 3: 6, 9, 12, 15, 18. Сумма S₅ = (6+18)·5/2 = 60.','progression'],
    '9.1.2':['Рост длины ленты','Десятый член прогрессии: a₁₀ = 40+9·15 = 175 см.','progression'],
    '9.1.3':['Парные суммы рядов','10+24=12+22=14+20=16+18=34. Четыре пары дают 136 мест; всего 8 рядов.','progression'],
    '9.1.4':['Как разность влияет на сумму','Для восьми рядов S₈=48+28d. Условие S₈=160 приводит к d=4.','progression'],
    '9.1.5':['Ограничение запаса','S₁₆=488, а S₁₇=544. Из 500 фонариков можно полностью построить 16 рядов.','progression'],
    '9.2.1':['Расстояние от середины','|2x−5|<3 равносильно −3<2x−5<3, откуда 1<x<4.','interval'],
    '9.2.2':['Два луча','|x+1|≥4 означает x≤−5 или x≥3. Границы включены.','interval'],
    '9.2.3':['Парабола между уровнями','−5<x²−4<5, то есть x²<9, значит −3<x<3.','parabola'],
    '9.2.4':['Полоса значений функции','Для x²−5x+6 условие |y|<2 выполняется при 1<x<4.','parabola'],
    '9.2.5':['Изолированное решение','Условие |(x−2)²−1|≥1 выполняется при x≤2−√2, x=2 или x≥2+√2.','parabola'],
    '9.3.3':['Положение двух корней','Корни уравнения равны 1 и a. Оба положительны при a>0.','roots'],
    '9.3.4':['Число между корнями','Корни a−3 и a+3. Для расположения числа 4 строго между ними нужно 1<a<7.','roots'],
    '9.3.5':['Два корня внутри интервала','Условия a−2>1 и a+2<9 дают 3<a<7. Целые значения a: 4, 5, 6.','roots']
  };
  const interactiveIds = new Set(['7.2.3','7.2.5','7.3.5','8.3.3','8.3.4','8.3.5','9.1.4','9.1.5','9.2.3','9.2.4','9.2.5','9.3.4']);
  const xSvg = (text, colour='#4f6273') => `<text fill="${colour}" font-size="12">${E(text)}</text>`;
  function diagram(taskId, kind) {
    const d=descriptions[taskId];
    if(kind==='progression') {
      const cfg={'9.1.1':[6,9,12,15,18],'9.1.2':[40,55,70,85,100,115,130,145,160,175],'9.1.3':[10,12,14,16,18,20,22,24],'9.1.4':[6,10,14,18,22,26,30,34],'9.1.5':Array.from({length:16},(_,i)=>8+3*i)};
      const values=cfg[taskId]||[6,9,12,15,18], max=Math.max(...values), n=values.length;
      const bars=values.map((v,i)=>`<rect x="${30+i*(280/n)}" y="${145-105*v/max}" width="${Math.max(8,280/n-6)}" height="${105*v/max}" rx="3" fill="${i%2?'#a48bda':'#d8c8f3'}"/><text x="${30+i*(280/n)+Math.max(8,280/n-6)/2}" y="160" text-anchor="middle" fill="#526273" font-size="9">${i+1}</text>`).join('');
      return `<svg viewBox="0 0 340 174" role="img" aria-label="Столбчатая диаграмма прогрессии">${bars}<path d="M22 145H326" stroke="#73869b" opacity=".7"/></svg>`;
    }
    if(['parabola','hole','linear','roots','interval','numberline'].includes(kind)) return graph(taskId, kind, null);
    if(kind==='percent') return `<div class="viz-steps"><span>1000 ₽</span><span>× 1,2</span><span>1200 ₽</span><span>× 0,8</span><span>960 ₽</span></div>`;
    if(kind==='timeline') return `<div class="viz-steps"><span>4 года назад: 9 и 27</span><span>→</span><span>Сейчас: 13 и 31</span></div>`;
    if(kind==='digits') return `<div class="viz-steps"><span>74</span><span>↔ перестановка ↔</span><span>47</span><span>Разность 27</span></div>`;
    if(kind==='route') return `<div class="viz-steps"><span>3 ч × 70 = 210 км</span><span>+</span><span>2 ч × 90 = 180 км</span><span>390 км : 5 ч = 78 км/ч</span></div>`;
    if(kind==='remainder') return `<div class="viz-steps"><span>Найди остаток</span><span>→</span><span>Выяви период</span><span>→</span><span>Сосчитай подходящие значения</span></div>`;
    if(kind==='sequences')return `<div class="viz-steps"><span>2, 5, 8, 11, 14…</span><span>∩</span><span>4, 9, 14…</span></div>`;
    if(kind==='viete')return `<div class="viz-steps"><span>x₁ + x₂ = −b</span><span>x₁ · x₂ = c</span><span>→</span><span>Выражение через сумму и произведение</span></div>`;
    if(kind==='equation')return `<div class="viz-steps"><span>Коэффициент при x</span><span>→</span><span>Проверка правой части</span><span>→</span><span>Число решений</span></div>`;
    return `<div class="viz-steps"><span>Исходное выражение</span><span>→</span><span>Тождество</span><span>→</span><span>Упрощённая форма</span></div>`;
  }
  function graph(id,kind,param) {
    const W=340,H=170, x0=170,y0=91, s=19;
    const X=x=>x0+s*x, Y=y=>y0-s*y;
    const axes=`<path d="M12 ${y0}H328 M${x0} 8V162" stroke="#7a8896" stroke-width="1.2"/>`;
    const ticks=Array.from({length:17},(_,i)=>i-8).map(x=>`<path d="M${X(x)} ${y0-3}v6" stroke="#9ba6ae"/>`).join('');
    const choose=(f,min=-7,max=7)=>Array.from({length:140},(_,i)=>{const x=min+(max-min)*i/139,y=f(x);return `${i?'L':'M'}${X(x).toFixed(1)} ${Y(y).toFixed(1)}`}).join(' ');
    let plot='',lab='';
    if(kind==='roots') {
      const a=param===null?5:param, off=id==='9.3.4'?3:2;
      const r1=id==='9.3.3'?1:a-off,r2=id==='9.3.3'?a:a+off;plot=`<circle cx="${X(r1)}" cy="${y0}" r="5" fill="#8069c8"/><circle cx="${X(r2)}" cy="${y0}" r="5" fill="#8069c8"/><path d="M${X(r1)} ${y0}H${X(r2)}" stroke="#b09adb" stroke-width="3"/>`;
      lab=`<text x="12" y="16" fill="#405769" font-size="12">a=${a}, корни ${r1} и ${r2}</text>`;
    } else if(kind==='interval'||kind==='numberline'){
      const parts={'9.2.1':[1,4],'9.2.2':[-5,3],'8.3.1':[2,2]}, arr=parts[id]||[-3,3];
      if(id==='9.2.2')plot=`<path d="M12 ${y0}H${X(-5)} M${X(3)} ${y0}H328" stroke="#8069c8" stroke-width="5" opacity=".5"/><circle cx="${X(-5)}" cy="${y0}" r="5" fill="#8069c8"/><circle cx="${X(3)}" cy="${y0}" r="5" fill="#8069c8"/>`;else if(id==='8.3.1')plot=`<circle cx="${X(2)}" cy="${y0}" r="6" fill="white" stroke="#8069c8" stroke-width="2.5"/>`;else plot=`<circle cx="${X(arr[0])}" cy="${y0}" r="5" fill="white" stroke="#8069c8" stroke-width="2.5"/><circle cx="${X(arr[1])}" cy="${y0}" r="5" fill="white" stroke="#8069c8" stroke-width="2.5"/><path d="M${X(arr[0])} ${y0}H${X(arr[1])}" stroke="#8069c8" stroke-width="5" opacity=".4"/>`;
    } else {
      const func=id==='8.3.3'?x=>x*x-4*x+3:id==='8.3.5'?x=>x*x-4*x+1:id==='9.2.3'?x=>x*x-4:id==='9.2.4'?x=>x*x-5*x+6:id==='9.2.5'?x=>x*x-4*x+3:id==='8.3.4'?x=>x+3:id==='L6'?x=>x:id==='8.3.2'?x=>2*x-5:x=>x*x-4*x+1;
      plot=`<path d="${choose(func,-3,6)}" fill="none" stroke="#8069c8" stroke-width="2.4"/>`;
      if(id==='8.3.4'||id==='L6')plot+=`<circle cx="${X(id==='L6'?4:3)}" cy="${Y(id==='L6'?4:6)}" r="6" fill="white" stroke="#8069c8" stroke-width="2.5"/>`;
      if(param!==null && ['L6','8.3.3','8.3.4','8.3.5','9.2.3','9.2.4','9.2.5'].includes(id)){
        const lineY = Y(param);
        plot+=`<path d="M15 ${lineY}H325" stroke="#d18b3e" stroke-width="2.6" stroke-dasharray="7 4"/>`;
        if(id==='L6'||id==='8.3.4'){
          plot+=`<text x="20" y="${Math.max(13,Math.min(159,lineY-7))}" font-size="12" fill="#b36b21">y = ${param}</text>`;
          if(param!==(id==='L6'?4:6))plot+=`<circle cx="${X(id==='L6'?param:param-3)}" cy="${Y(param)}" r="4.5" fill="#d18b3e" stroke="#ffffff" stroke-width="1.4"/>`;
        }
      }
    }
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Координатная или числовая прямая">${axes}${ticks}${plot}${lab}</svg>`;
  }
  function bankBox(id) {
    const task=TASKS.find(t=>t.id===id);
    if(task && [7,9].includes(task.grade)){
      return `<section class="viz-panel" id="viz-panel"><h3>Проверь ход решения: ${E(task.title)}</h3><div class="viz-steps">${(task.steps||[]).map(s=>`<span>${E(s)}</span>`).join('')}</div><p class="viz-note">Этот разбор появляется только после верного ответа.</p></section>`;
    }

    const [title,explain,kind]=descriptions[id];
    const inter=interactiveIds.has(id);
    const initial=id==='9.3.4'?5:id==='8.3.4'?6:2;
    const control=inter?`<label class="viz-control">${id.startsWith('9.1')?'Исследовать разность':id==='8.3.4'?'Перемещать горизонтальную прямую y=m':'Исследовать параметр'} <input type="range" min="${id==='9.3.4'?'0':'-4'}" max="${id.startsWith('9.1')?'9':'8'}" value="${initial}" step="1" oninput="window.AlgebraViz.updateBank('${id}',this.value)"><output id="viz-value">${initial}</output></label>`:'';
    return `<section class="viz-panel" id="viz-panel"><h3>Визуальное объяснение: ${E(title)}</h3><p>${E(explain)}</p><div id="viz-graphic">${diagram(id,kind)}</div>${control}${inter?'<p class="viz-note">После решения можно менять параметр и наблюдать изменения. Это исследование не влияет на оценку.</p>':''}</section>`;
  }
  function lessonBox(lessonId) {
    if(['L1','L2','L3','L4','L5','L6','L7','L8','L9'].includes(lessonId)) {
      const config={
        L1:['Проверь число и его перевёрнутую запись','Число',10,99,47],
        L2:['Соседние числа вокруг выбранного года','Центральное число',2020,2035,2027],
        L3:['Как изменяется значение квадратного выражения','Значение x',-2,8,3],
        L4:['Как сумма кубов зависит от суммы корней','Сумма корней',4,10,7],
        L5:['Проверка скрытого квадрата','Значение t',1,6,2],
        L6:['Значение a + 1/a','Положительное число a',1,12,1],
        L7:['Расположение корней уравнения','Параметр a',-1,5,2],
        L8:['Пересечения окружности и графика модуля','Параметр a',-6,5,-3],
        L9:['Сокращение слагаемых суммы','Число слагаемых',1,99,10]
      }[lessonId];
      const [title,label,min,max,init]=config;
      return `<section class="viz-panel viz-lesson" id="lesson-viz"><h3>Математическая лаборатория · ${E(title)}</h3><div id="lesson-viz-graphic"></div><label class="viz-control">${E(label)} <input type="range" id="lesson-viz-slider" min="${min}" max="${max}" step="1" value="${init}" oninput="window.AlgebraViz.updateLesson('${lessonId}',this.value)"><output id="lesson-viz-value">${init}</output></label><p class="viz-note">Исследование доступно после завершения вопросов.</p></section>`;
    }
    const data={
      L1:['Сравнение времени на равных участках','Выбери расстояние от A до B. Сравни время движения туда и обратно. Среднюю скорость найди самостоятельно.','distance',120],
      L2:['Доказательство делимости','Проверь числовой пример, а затем докажи утверждение преобразованием выражения для любого натурального n.','divisibility',2],
      L3:['Случаи уравнения с параметром','Выбери a. Исследуй, чему равны коэффициент при x и правая часть уравнения. Сделай вывод о числе решений.','linear',0],
      L4:['Поиск полного квадрата','Меняй числа a и b. Ищи представление (√a − √b)² = a+b−2√(ab) для исходного выражения.','radical',1],
      L5:['Связи по теореме Виета','Исследуй корни вспомогательного уравнения и проверь связь суммы, произведения и суммы квадратов.','viete',2],
      L6:['Прямая с выколотой точкой','Перемещай горизонтальную прямую y=m. Проверь, влияет ли исключённая точка (4;4) на пересечение.','hole',0],
      L7:['Как устроена арифметическая прогрессия','Меняй разность и сравни расстояния по дням. Найди неизвестную разность по условию урока самостоятельно.','progression',1],
      L8:['Исследование промежутков','Перемещай точку x и проверяй знак выражения |x²−5x|−6. Затем отметь решение на прямой.','inequality',0],
      L9:['Движение корней с параметром','Меняй значение a. При каких значениях оба корня a−1 и a+1 строго правее 3?','rootmotion',3]
    };const t=data[lessonId];if(!t)return '';
    const [title,info,type,init]=t;
    return `<section class="viz-panel viz-lesson" id="lesson-viz"><h3>Математическая лаборатория · ${E(title)}</h3><p>${E(info)}</p><div id="lesson-viz-graphic"></div><label class="viz-control">${type==='distance'?'Расстояние S, км':type==='divisibility'?'Натуральное n':type==='radical'?'Подбор a':type==='hole'?'Уровень m':type==='inequality'?'Пробное значение x':type==='progression'?'Разность d':'Параметр'}<input aria-label="Настройка математической модели" type="range" id="lesson-viz-slider" min="${type==='distance'?60:type==='divisibility'?1:type==='radical'?1:type==='viete'?1:type==='progression'?0:type==='hole'?-3:-5}" max="${type==='distance'?300:type==='divisibility'?12:type==='radical'?8:type==='viete'?8:type==='progression'?8:type==='hole'?4:10}" step="${type==='distance'?60:1}" value="${init}" oninput="window.AlgebraViz.updateLesson('${lessonId}',this.value)"><output id="lesson-viz-value">${init}</output></label><p class="viz-note">Урок уже завершён. Теперь можно свободно исследовать математическую модель — это не влияет на проверенные ответы.</p></section>`;
  }
  function lessonDrawing(id,value){
    const v=Number(value);let html='';
    switch(id){
      case 'L1': {
        const a=Math.floor(v/10),b=v%10,sm=a+b,rev=10*b+a;
        html=`<div class="viz-steps"><span>Исходное: ${v}; после перестановки: ${rev}</span><span>Сумма цифр: ${sm}</span><span>Первое деление: частное ${Math.floor(v/sm)}, остаток ${v%sm}</span><span>Второе деление: частное ${Math.floor(rev/sm)}, остаток ${rev%sm}</span><span>${Math.floor(v/sm)===4&&v%sm===3&&Math.floor(rev/sm)===6&&rev%sm===8?'Все условия выполнены':'Попробуй другое число'}</span></div>`;break;
      }
      case 'L2':html=`<div class="viz-steps"><span>Центральное число: ${v}</span><span>Соседние числа: ${v-1} и ${v+1}</span><span>Числитель: 6·${v}²</span><span>Знаменатель: ${v}²</span><span>Результат: 6</span></div>`;break;
      case 'L3':html=`<div class="viz-steps"><span>x = ${v}</span><span>x² − 6x + 11 = ${v*v-6*v+11}</span><span>То же выражение: (x − 3)² + 2 = ${(v-3)**2+2}</span><span>${v===3?'Минимум достигнут':'Можно ли получить значение меньше?'}</span></div>`;break;
      case 'L4':html=`<div class="viz-steps"><span>Сумма корней: ${v}</span><span>Произведение корней: 3 (постоянное)</span><span>Сумма кубов: ${v}³ − 3·3·${v} = ${v**3-9*v}</span><span>${v===7?'Для нашего уравнения получается 280.':'Исследуй, как меняется выражение.'}</span></div>`;break;
      case 'L5':html=`<div class="viz-steps"><span>Попробуй квадрат суммы (${v} + √3)²</span><span>Квадраты слагаемых дают ${v*v}+3=${v*v+3}</span><span>Удвоенное произведение даёт ${2*v}√3</span><span>${v===2?'Совпадает с 7+4√3!':'Сравни коэффициенты с исходным подкоренным выражением.'}</span></div>`;break;
      case 'L6':html=`<div class="viz-steps"><span>a = ${v}</span><span>a + 1/a = ${(v+1/v).toFixed(3).replace(/\.000$/,'')}</span><span>(a−1)²/a = ${(((v-1)**2)/v).toFixed(3)}</span><span>${v===1?'Достигается равенство':'Выражение больше 2'}</span></div>`;break;
      case 'L7':{const D=4*(v-2)*(v+1);const roots=D>=0?[(2*v-Math.sqrt(D))/2,(2*v+Math.sqrt(D))/2]:[];html=`<div class="viz-steps"><span>Параметр a = ${v}; дискриминант D = ${D}</span><span>${roots.length?'Корни: '+roots.map(x=>x.toFixed(3)).join(' и '):'Действительных корней нет'}</span><span>${roots.length&&roots.every(x=>x>1)?'Оба корня больше 1':'Условие «оба корня > 1» не выполняется'}</span></div>`;break;}
      case 'L8':{const eps=1e-8, bound=-3*Math.SQRT2;const count=v<bound-eps?0:Math.abs(v-bound)<eps?2:v<-3-eps?4:Math.abs(v+3)<eps?3:v<3-eps?2:Math.abs(v-3)<eps?1:0;html=`<div class="viz-steps"><span>Вершина V-образного графика: (0; ${v})</span><span>Радиус окружности: 3</span><span>Количество общих точек: ${count}</span><span>Особые положения: −3√2, −3, 3</span></div>`;break;}
      case 'L9':html=`<div class="viz-steps"><span>Число слагаемых: ${v}</span><span>Первое: 1/(1·2) = 1 − 1/2</span><span>Последнее: 1/(${v}·${v+1}) = 1/${v} − 1/${v+1}</span><span>Промежуточные дроби сокращаются</span><span>Сумма: 1 − 1/${v+1} = ${v}/${v+1}</span></div>`;break;
    }return html;
  }
  const API={
    updateBank(id,value){const out=$id('viz-value');if(out)out.textContent=value;const d=descriptions[id];if(!d)return;
      let content=''; if(id==='7.2.3'){const n=Number(value);content=`<div class="viz-steps"><span>n=${n}</span><span>n(n−1)=${n*(n-1)}</span><span>Остаток при делении на 6: ${((n*(n-1))%6+6)%6}</span></div>`;} else if(id==='7.3.5'){const a=Number(value),q=12/(a-1); content=`<div class="viz-steps"><span>a = ${a}</span><span>a−1 = ${a-1}</span><span>${Number.isInteger(q)&&q>0?'Положительный целый корень x='+q:'Не подходит'}</span></div>`;} else if(d[2]==='progression'){
        const v=Number(value),n=id==='9.1.4'?8:16, a=id==='9.1.4'?6:8;
        const sum=n*(2*a+(n-1)*v)/2;
        content=`<div class="viz-steps"><span>a₁ = ${a}</span><span>d = ${v}</span><span>n = ${n}</span><span>Sₙ = ${sum}</span></div>`;
      }else if(d[2]==='remainder'){
        const n=Number(value);content=`<div class="viz-steps"><span>n = ${n}</span><span>n(n+2) = ${n*(n+2)}</span><span>Остаток при делении на 8: ${((n*(n+2))%8+8)%8}</span></div>`;
      } else if(d[2]==='roots')content=graph(id,'roots',Number(value));
      else if(['parabola','hole'].includes(d[2]))content=graph(id,d[2],Number(value));
      else if(id==='7.3.5')content=`<div class="viz-steps"><span>a = ${value}</span><span>a−1 = ${Number(value)-1}</span><span>${12/(Number(value)-1)||'—'} — проверяй целочисленность</span></div>`;
      else content=diagram(id,d[2]); const el=$id('viz-graphic');if(el)el.innerHTML=content;
    },
    updateLesson(id,value){const a=$id('lesson-viz-value'),b=$id('lesson-viz-graphic');if(a)a.textContent=value;if(b)b.innerHTML=lessonDrawing(id,value);}
  };
  window.AlgebraViz=API;
  function addLessonPanel(){
    const existing=$id('lesson-viz-reveal');
    if(state.page!=='lessons'||!state.lessonId){
      if(existing)existing.remove();
      return;
    }
    const area=$id('lessonQuestionArea');
    const questions=(typeof LESSON_QUESTIONS!=='undefined' && LESSON_QUESTIONS[state.lessonId])||[];
    const completed=typeof lessonSession!=='undefined' && lessonSession.id===state.lessonId &&
      questions.length>0 && lessonSession.index>=questions.length;
    if(!area || !completed){
      if(existing)existing.remove();
      return;
    }
    if(existing)return;
    const container=document.createElement('div');
    container.id='lesson-viz-reveal';
    container.className='viz-reveal';
    const button=document.createElement('button');
    button.type='button';
    button.className='btn secondary';
    button.textContent='🔎 Исследовать модель после урока';
    button.setAttribute('aria-expanded','false');
    const body=document.createElement('div');
    body.id='lesson-viz-reveal-body';
    body.hidden=true;
    button.addEventListener('click',()=>{
      const show=body.hidden;
      body.hidden=!show;
      button.setAttribute('aria-expanded',String(show));
      button.textContent=show?'Скрыть математическую лабораторию':'🔎 Исследовать модель после урока';
      if(show && !body.hasChildNodes()){
        body.innerHTML=lessonBox(state.lessonId);
        const input=$id('lesson-viz-slider');
        if(input)API.updateLesson(state.lessonId,input.value);
      }
    });
    container.append(button,body);
    area.insertAdjacentElement('afterend',container);
  }
  if(typeof go==='function'){
    const originalGo=go;
    go=function(){const res=originalGo.apply(this,arguments);addLessonPanel();return res;};
  }
  if(typeof refreshLessonQuestion==='function'){
    const originalRefreshLessonQuestion=refreshLessonQuestion;
    refreshLessonQuestion=function(){
      const result=originalRefreshLessonQuestion.apply(this,arguments);
      addLessonPanel();
      return result;
    };
  }
  // В банке визуальные модели отключены по выбору пользователя.
  // Интерактивные модели мини-уроков продолжают работать через addLessonPanel().
  if(typeof testResults==='function'){
    const testOld=testResults;
    testResults=function(){const html=testOld.apply(this,arguments);
      return html.replace(/Посмотреть пошаговое решение/g,'Посмотреть ответ');};
  }
  addLessonPanel();
  window.ALGEBRA_VIZ_CHECK=()=>({lessonModels:9,bankVisuals:Object.keys(descriptions).length,interactive:interactiveIds.size,withoutVisualization:TASKS.filter(t=>!descriptions[t.id]).length,unmatched:Object.keys(descriptions).filter(id=>!TASKS.some(t=>t.id===id))});
})();
