/* Обновление банка 8 класса: полный набор 15 проверенных задач. */
'use strict';
(function () {
  const replacement = [
  {
    "id": "8.1.1",
    "grade": 8,
    "lessonId": "L4",
    "level": 1,
    "title": "Потерянный коэффициент",
    "strategy": "Теорема Виета и корни",
    "q": "В уравнении x² − 7x + p = 0 оба корня — последовательные натуральные числа. Найдите p, не используя формулу корней.",
    "hints": [
      "Какие характеристики корней можно получить, не находя их?",
      "Что известно о двух последовательных натуральных числах, если известна их сумма?",
      "Можно ли восстановить неизвестный коэффициент по двум найденным числам?"
    ],
    "answer": 12,
    "answerType": "number",
    "steps": [
      "Сумма корней равна 7. Последовательные натуральные числа с такой суммой — 3 и 4.",
      "Их произведение равно p, поэтому p = 3 · 4 = 12."
    ]
  },
  {
    "id": "8.1.2",
    "grade": 8,
    "lessonId": "L4",
    "level": 1,
    "title": "Вдвое больше",
    "strategy": "Теорема Виета и корни",
    "q": "Один корень уравнения x² − 9x + p = 0 вдвое больше другого. Найдите коэффициент p.",
    "hints": [
      "Какая связь между корнями дана в условии?",
      "Вспомни, как коэффициенты квадратного уравнения связаны с суммой корней.",
      "Попробуй выразить оба корня через одну величину, не решая квадратное уравнение."
    ],
    "answer": 18,
    "answerType": "number",
    "steps": [
      "Пусть корни t и 2t. Тогда по теореме Виета 3t = 9, то есть t = 3.",
      "Корни равны 3 и 6, поэтому p = 3 · 6 = 18."
    ]
  },
  {
    "id": "8.1.3",
    "grade": 8,
    "lessonId": "L4",
    "level": 2,
    "title": "Расстояние между корнями",
    "strategy": "Теорема Виета и корни",
    "q": "Не решая уравнение x² − 5x + 3 = 0, найдите (x₁ − x₂)².",
    "hints": [
      "Что означает квадрат разности двух чисел?",
      "Какие сведения о корнях доступны непосредственно из уравнения?",
      "Можно ли переписать квадрат разности через сумму и произведение корней?"
    ],
    "answer": 13,
    "answerType": "number",
    "steps": [
      "По теореме Виета x₁+x₂=5, x₁x₂=3.",
      "(x₁−x₂)² = (x₁+x₂)²−4x₁x₂ = 25−12 = 13."
    ]
  },
  {
    "id": "8.1.4",
    "grade": 8,
    "lessonId": "L4",
    "level": 2,
    "title": "Симметричный секрет",
    "strategy": "Теорема Виета и корни",
    "q": "Если x₁ и x₂ — корни уравнения x² − 3x − 2 = 0, найдите x₁²x₂ + x₁x₂², не вычисляя корни.",
    "hints": [
      "Какие части двух слагаемых совпадают?",
      "Как можно упростить сумму, прежде чем подставлять какие-либо числа?",
      "Что можно узнать о сумме и произведении корней прямо из коэффициентов уравнения?"
    ],
    "answer": -6,
    "answerType": "number",
    "steps": [
      "x₁²x₂+x₁x₂² = x₁x₂(x₁+x₂).",
      "По теореме Виета x₁x₂ = −2, x₁+x₂ = 3. Ответ: −6."
    ]
  },
  {
    "id": "8.1.5",
    "grade": 8,
    "lessonId": "L4",
    "level": 3,
    "title": "Необычное произведение",
    "strategy": "Теорема Виета и корни",
    "q": "Корни x₁ и x₂ удовлетворяют уравнению x² − 8x + 2 = 0. Не находя их, вычислите (x₁²+1)(x₂²+1).",
    "hints": [
      "Можно ли преобразовать всё выражение, не узнавая корни?",
      "После раскрытия скобок какие сочетания корней можно сгруппировать?",
      "Подумай, как связаны квадраты корней с их суммой и произведением."
    ],
    "answer": 65,
    "answerType": "number",
    "steps": [
      "(x₁²+1)(x₂²+1)=x₁²x₂²+x₁²+x₂²+1.",
      "x₁x₂=2, x₁+x₂=8; значит x₁²+x₂²=64−4=60.",
      "Искомое значение: 4+60+1=65."
    ]
  },
  {
    "id": "8.2.1",
    "grade": 8,
    "lessonId": "L5",
    "level": 1,
    "title": "Неожиданное равенство",
    "strategy": "Необычные свойства корней",
    "q": "Не используя калькулятор, сравните √50 + √8 и √98. Введите: =, > или <.",
    "hints": [
      "Можно ли привести подкоренные числа к более простому виду?",
      "Есть ли общий множитель под несколькими корнями?",
      "Попробуй сравнивать не приближённые значения, а точные выражения."
    ],
    "answer": "=",
    "answerType": "choice",
    "steps": [
      "√50+√8=5√2+2√2=7√2.",
      "√98=7√2, поэтому выражения равны."
    ],
    "accepted": [
      "равны",
      "равно"
    ]
  },
  {
    "id": "8.2.2",
    "grade": 8,
    "lessonId": "L5",
    "level": 1,
    "title": "Два соседних корня",
    "strategy": "Необычные свойства корней",
    "q": "Найдите натуральное число n, если √(n+9) − √n = 1.",
    "hints": [
      "Какая связь существует между числами под корнями?",
      "Что изменится, если перенести один корень в другую часть равенства?",
      "Можно ли избавиться от одного знака корня, не подбирая n по очереди?"
    ],
    "answer": 16,
    "answerType": "number",
    "steps": [
      "√(n+9)=√n+1. После возведения в квадрат: n+9=n+2√n+1.",
      "Отсюда √n=4 и n=16. Проверка: 5−4=1."
    ]
  },
  {
    "id": "8.2.3",
    "grade": 8,
    "lessonId": "L5",
    "level": 2,
    "title": "Куда исчез минус?",
    "strategy": "Необычные свойства корней",
    "q": "При каких значениях x выполняется равенство √((x−4)²) = 4−x? Запишите ответ в виде x≤число.",
    "hints": [
      "Всегда ли корень из квадрата возвращает исходное выражение?",
      "Какие значения может принимать левая часть равенства?",
      "Подумай, при каком условии выражение справа имеет подходящий знак."
    ],
    "answer": "x≤4",
    "answerType": "inequality8",
    "steps": [
      "√((x−4)²)=|x−4|.",
      "Равенство |x−4|=4−x верно тогда и только тогда, когда x≤4."
    ],
    "accepted": [
      "x<=4",
      "x≤4",
      "(-∞;4]",
      "(-inf;4]"
    ]
  },
  {
    "id": "8.2.4",
    "grade": 8,
    "lessonId": "L5",
    "level": 2,
    "title": "Два корня — одно выражение",
    "strategy": "Необычные свойства корней",
    "q": "Упростите √(6+2√5) + √(6−2√5). Ответ запишите, используя √.",
    "hints": [
      "На какую знакомую формулу похожи выражения под корнями?",
      "Что объединяет числа 6 и 2√5?",
      "Попробуй проверить, не спрятаны ли под обоими корнями квадраты двух выражений."
    ],
    "answer": "2√5",
    "answerType": "symbolic8",
    "steps": [
      "6+2√5=(√5+1)², а 6−2√5=(√5−1)².",
      "Так как √5>1, сумма корней равна (√5+1)+(√5−1)=2√5."
    ],
    "accepted": [
      "2sqrt(5)",
      "2*sqrt(5)",
      "sqrt(20)",
      "2√(5)"
    ]
  },
  {
    "id": "8.2.5",
    "grade": 8,
    "lessonId": "L5",
    "level": 3,
    "title": "Лишний корень",
    "strategy": "Необычные свойства корней",
    "q": "Решите уравнение √(2x+3) = x. В ответ запишите подходящее значение x.",
    "hints": [
      "Какие ограничения возникают из-за квадратного корня?",
      "Можно ли упростить уравнение, если обе части допустимы?",
      "Почему после преобразования полученные числа необходимо проверить в исходном уравнении?"
    ],
    "answer": 3,
    "answerType": "number",
    "steps": [
      "Так как √(2x+3)=x, должно выполняться x≥0.",
      "Возводим в квадрат: 2x+3=x², откуда (x−3)(x+1)=0.",
      "Из x=3 и x=−1 подходит только x=3."
    ]
  },
  {
    "id": "8.3.1",
    "grade": 8,
    "lessonId": "L6",
    "level": 1,
    "title": "Квадрат всё решает",
    "strategy": "Оценка и доказательство",
    "q": "Докажите, что (a+1)² ≥ 4a при любом a>0. При каком a достигается равенство?",
    "hints": [
      "Как проверить утверждение не только для конкретного числа?",
      "Что получится, если перенести всё в одну часть?",
      "Может ли квадрат действительного числа оказаться отрицательным?"
    ],
    "answer": 1,
    "answerType": "number",
    "steps": [
      "(a+1)²−4a=a²−2a+1=(a−1)²≥0.",
      "Равенство достигается при a=1."
    ]
  },
  {
    "id": "8.3.2",
    "grade": 8,
    "lessonId": "L6",
    "level": 1,
    "title": "Произведение двух сумм",
    "strategy": "Оценка и доказательство",
    "q": "Докажите, что (a+b)(1/a+1/b) ≥ 4 при a>0, b>0. Найдите отношение a/b при равенстве.",
    "hints": [
      "Какой знак имеют данные числа и все знаменатели?",
      "Сможешь ли ты преобразовать произведение к сумме более простых выражений?",
      "Когда разность левой и правой частей может обращаться в нуль?"
    ],
    "answer": 1,
    "answerType": "number",
    "steps": [
      "(a+b)(1/a+1/b)=(a+b)²/(ab).",
      "Разность с 4 равна (a−b)²/(ab)≥0.",
      "Равенство при a=b, то есть a/b=1."
    ]
  },
  {
    "id": "8.3.3",
    "grade": 8,
    "lessonId": "L6",
    "level": 2,
    "title": "Число шесть",
    "strategy": "Оценка и доказательство",
    "q": "Найдите наименьшее значение x+9/x при x>0. В ответ введите только минимальное значение.",
    "hints": [
      "Какое значение выражения можно получить при нескольких положительных x?",
      "Как доказать, что меньше некоторого числа результат быть не может?",
      "Можно ли представить разность выражения и предполагаемой нижней границы в виде квадрата?"
    ],
    "answer": 6,
    "answerType": "number",
    "steps": [
      "x+9/x−6=(x−3)²/x≥0 при x>0.",
      "Наименьшее значение — 6, оно достигается при x=3."
    ]
  },
  {
    "id": "8.3.4",
    "grade": 8,
    "lessonId": "L6",
    "level": 2,
    "title": "Самое большое произведение",
    "strategy": "Оценка и доказательство",
    "q": "При 0≤x≤1 найдите наибольшее значение x(1−x). Ответ можно ввести как 1/4 или 0,25.",
    "hints": [
      "Как влияют значения x на два множителя произведения?",
      "Когда оба множителя становятся равными?",
      "Попробуй переписать произведение как константу минус квадрат."
    ],
    "answer": 0.25,
    "answerType": "number",
    "steps": [
      "x(1−x)=x−x²=1/4−(x−1/2)²≤1/4.",
      "Максимум 1/4 достигается при x=1/2."
    ]
  },
  {
    "id": "8.3.5",
    "grade": 8,
    "lessonId": "L6",
    "level": 3,
    "title": "Три квадрата",
    "strategy": "Оценка и доказательство",
    "q": "Докажите, что x²+y²+1 ≥ x+y+xy для любых x,y. При каких x и y достигается равенство? Введите два числа через запятую.",
    "hints": [
      "Как проверить верность утверждения для всех действительных чисел?",
      "Можно ли выразить разность частей как сумму неотрицательных выражений?",
      "Обрати внимание на выражения, содержащие разности между x, y и числом 1."
    ],
    "answer": "1,1",
    "answerType": "orderedpair8",
    "steps": [
      "2(x²+y²+1−x−y−xy)=(x−y)²+(x−1)²+(y−1)²≥0.",
      "Равенство выполняется только при x=y=1."
    ]
  }
];
  for (const task of replacement) {
    const index = TASKS.findIndex(item => item.id === task.id);
    if (index >= 0) TASKS[index] = task; else TASKS.push(task);
  }
  const previousCheck = window.checkBankAnswer;
  function normAnswer(raw) {
    return String(raw ?? '').toLowerCase().replace(/\s+/g,'').replace(/−/g,'-')
      .replace(/≤/g,'<=').replace(/≥/g,'>=').replace(/\\sqrt/g,'sqrt')
      .replace(/sqrt\{(\d+)\}/g,'√$1').replace(/sqrt\((\d+)\)/g,'√$1')
      .replace(/\*/g,'').replace(/\(/g,'').replace(/\)/g,'');
  }
  window.checkBankAnswer = function(task, raw) {
    if (task.grade !== 8) return previousCheck(task, raw);
    if (!String(raw ?? '').trim()) return false;
    if (task.answerType === 'number') {
      let value = String(raw).trim().replace('−','-');
      if (/^-?\d+\s*\/\s*-?\d+$/.test(value)) {
        const [a,b]=value.split('/').map(Number);
        return b !== 0 && Math.abs(a/b-task.answer) < 1e-8;
      }
      const numeric=Number(value.replace(',','.'));
      return Number.isFinite(numeric) && Math.abs(numeric-task.answer)<1e-8;
    }
    if (task.answerType === 'choice') {
      return raw.trim()==='=' || (task.accepted||[]).some(a=>normAnswer(a)===normAnswer(raw));
    }
    if (task.answerType === 'inequality8' || task.answerType === 'symbolic8') {
      const allowed=[String(task.answer),...(task.accepted||[])];
      return allowed.some(a=>normAnswer(a)===normAnswer(raw));
    }
    if (task.answerType === 'orderedpair8') {
      const values=String(raw).split(/[;,]/).map(s=>Number(s.trim().replace(',','.')));
      return values.length===2 && values.every(v=>Number.isFinite(v)&&Math.abs(v-1)<1e-8);
    }
    return previousCheck(task,raw);
  };
  // Refresh checking after the earlier bank runtime bound its callbacks.
  checkPractice = function(event, id) {
    event.preventDefault();
    const task = TASKS.find(t=>t.id===id);
    const field = document.getElementById('answer');
    if (!task || !field) return;
    if (!field.value.trim()) {showFeedback('answerFeedback',false,'','Сначала введи ответ.'); return;}
    const ok = window.checkBankAnswer(task,field.value);
    if (ok) {progress.completed[id]=true; save();}
    showFeedback('answerFeedback',ok,'Верно! Задача отмечена как выполненная.','Пока неверно. Проверь условие или открой подсказку.');
  };
  finishTest = function(event) {
    event.preventDefault();
    const test=state.test; let correct=0;
    test.items.forEach((item,i)=>{
      item.value=(document.getElementById('t'+i)?.value||'').trim();
      const task=TASKS.find(t=>t.id===item.id);
      item.correct=Boolean(task && window.checkBankAnswer(task,item.value));
      if(item.correct) correct++;
    });
    test.status='finished'; test.correct=correct; test.date=new Date().toISOString();
    progress.tests.unshift({date:test.date,grade:test.grade,count:test.items.length,correct});
    progress.tests=progress.tests.slice(0,50); save(); go('test');
  };
  // Reveal only one hint at a time; never leak a full solution before request.
  revealHint = function() {
    const t=TASKS.find(x=>x.id===state.taskId);
    if (!t || !t.hints.length) return;
    state.hint=Math.min(t.hints.length,state.hint+1);
    document.getElementById('hintArea').innerHTML = `<div class="hint-box"><strong>Подсказка ${state.hint} из ${t.hints.length}</strong><p>${esc(t.hints[state.hint-1])}</p></div>`;
    document.getElementById('hintButton').disabled=state.hint>=t.hints.length;
  };
  solutionHtml = function(task) {
    const answer=esc(String(task.answer).replace('.',','));
    const steps=(task.steps||[]).map(s=>`<li>${esc(s)}</li>`).join('');
    return `<div class="hint-box"><h3>Разбор решения</h3>${steps?`<ol>${steps}</ol>`:''}<span class="answer-tag">Ответ: ${answer}</span></div>`;
  };
  toggleSolution=function(){
    state.solution=!state.solution;
    const area=document.getElementById('solutionArea');
    area.innerHTML=state.solution?solutionHtml(TASKS.find(x=>x.id===state.taskId)):'';
    const button=area.previousElementSibling.querySelectorAll('button')[1];
    if(button)button.textContent=state.solution?'Скрыть решение':'Посмотреть решение';
  };
})();
