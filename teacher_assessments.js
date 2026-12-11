(function(){
 'use strict';
 const ROOT='teacherActivities', KEY='algebra-teacher-activities-v1';
 const $=id=>document.getElementById(id);
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const now=()=>new Date().toISOString();
 const uid=()=>String(Date.now())+'-'+Math.random().toString(36).slice(2,9);
 const types=['number','expression','interval','pair','inequality','choice'];
 const state={page:'choose',kind:'exam',selected:[],grade:'all',origin:'all',test:null,comp:null,notice:''};
 let saved={tests:[],matches:[]};
 try{const x=JSON.parse(localStorage.getItem(KEY)||'{}');if(x&&typeof x==='object'){saved.tests=Array.isArray(x.tests)?x.tests.slice(0,20):[];saved.matches=Array.isArray(x.matches)?x.matches.slice(0,20):[];}}catch{}
 function persist(){try{localStorage.setItem(KEY,JSON.stringify(saved));}catch(e){alert('Не удалось сохранить результат в браузере: '+e.message);}}
 function teacherTasks(){return typeof window.AlgebraTeacherTasks?.list==='function'?window.AlgebraTeacherTasks.list():[];}
 function pool(){const bank=typeof TASKS!=='undefined'&&Array.isArray(TASKS)?TASKS:[];
  const b=bank.map(t=>({key:'b:'+t.id,source:'bank',id:t.id,title:t.title,grade:String(t.grade),level:String(t.level),question:t.q,answer:t.answer,type:t.answerType||'number',points:'1',visual:'none',timing:'after',image:''}));
  const a=teacherTasks().map(t=>({key:'a:'+t.id,source:'teacher',id:t.id,title:t.title,grade:String(t.grade),level:String(t.level),question:t.question,answer:t.answer,type:t.type,choices:t.choices,points:t.points||'1',visual:t.visual,timing:t.timing,image:t.image||''}));
  return [...b,...a]; }
 function tasks(){return pool().filter(t=>state.selected.includes(t.key));}
 function button(action,label,cls='',attrs=''){return `<button type="button" class="ta-btn ${cls}" data-act="${action}" ${attrs}>${esc(label)}</button>`;}
 function open(kind='exam'){
  if(kind==='exam' && window.AlgebraAssignments?.openTeacher){window.AlgebraAssignments.openTeacher();return;}
  if(!window.AlgebraRoles?.canTeach()){alert('Этот раздел доступен только учителю.');return;}
  if(typeof window.ExamSecurity!=='undefined' && typeof window.state!=='undefined'&&window.state.test?.status==='running'){alert('Сначала завершите текущую контрольную.');return;}
  state.kind=kind;state.page='choose';state.selected=[];state.notice='';
  document.querySelectorAll('#nav [data-page]').forEach(x=>x.classList.remove('active'));
  $('teacherBuilderNav')?.classList.remove('active');
  $('teacherActivitiesNav')?.classList.add('active');
  const app=$('app');if(!app)return;
  app.innerHTML=`<section id="${ROOT}"></section>`;
  if($('breadcrumb'))$('breadcrumb').textContent='Кабинет учителя / Контрольные и соревнования';
  document.querySelector('.sidebar')?.classList.remove('open');
  render();window.scrollTo(0,0);
 }
 function nav(){if($('teacherActivitiesNav'))return;const el=$('nav');if(!el)return;
  const b=document.createElement('button');b.className='nav-button';b.id='teacherActivitiesNav';b.type='button';b.innerHTML='<span>🏆</span> Контрольные и соревнования';
  b.addEventListener('click',()=>open('exam'));el.appendChild(b);
  el.querySelectorAll('[data-page]').forEach(item=>item.addEventListener('click',()=>b.classList.remove('active')));
  $('teacherBuilderNav')?.addEventListener('click',()=>b.classList.remove('active'));
 }
 function top(){return `<div class="ta-top"><h1>Контрольные и соревнования</h1><p class="ta-muted">Соревнования и история проведённых на этом устройстве работ.</p></div><div class="ta-tabs">${button('kind-exam','Контрольные')}${button('kind-match','Соревнование',state.kind==='match'?'active':'')}${button('history','История результатов')}</div>`}
 function picker(){const p=pool().filter(t=>(state.grade==='all'||t.grade===state.grade)&&(state.origin==='all'||t.source===state.origin));const selected=new Set(state.selected);
  return `<div class="ta-card"><h2>${state.kind==='exam'?'Собрать контрольную':'Подготовить раунды соревнования'}</h2><p class="ta-muted">Выбери задания из банка и авторской библиотеки. В авторской библиотеке хранятся задачи, созданные через раздел «Мои задания».</p><div class="ta-controls"><label>Класс <select id="taGrade"><option value="all">Все классы</option>${[7,8,9,10,11].map(x=>`<option value="${x}" ${state.grade==x?'selected':''}>${x} класс</option>`).join('')}</select></label><label>Источник <select id="taSource"><option value="all">Все задания</option><option value="bank" ${state.origin==='bank'?'selected':''}>Банк (45)</option><option value="teacher" ${state.origin==='teacher'?'selected':''}>Мои задания</option></select></label></div><p class="ta-muted">Выбрано: <strong>${state.selected.length}</strong></p><div class="ta-pool">${p.length?p.map(t=>`<label class="ta-task"><input type="checkbox" data-key="${esc(t.key)}" ${selected.has(t.key)?'checked':''}><span><strong>${esc(t.title)}</strong><small>${t.source==='bank'?'Банк':'Авторское'} · ${esc(t.grade)} класс · ${esc(t.question).slice(0,130)}${String(t.question).length>130?'…':''}</small></span></label>`).join(''):'<p>Заданий с такими настройками пока нет. Создай авторское задание в разделе «Мои задания» или измени фильтры.</p>'}</div><div class="ta-actions">${button('continue',state.kind==='exam'?'Настроить контрольную →':'Настроить соревнование →','primary',state.selected.length?'':'disabled')}${button('clear','Очистить выбор')}</div></div>`;
 }
 function chosen(){const t=tasks();return `<div class="ta-card"><h2>Выбранные задания (${t.length})</h2>${t.map((item,i)=>`<div class="ta-row"><span>${i+1}. ${esc(item.title)} <small>(${item.source==='bank'?'банк':'авторское'})</small></span>${button('remove','Убрать','','data-key="'+esc(item.key)+'"')}</div>`).join('')}</div>`}
 function configure(){if(!state.selected.length){state.page='choose';return picker();}const t=tasks();return `${chosen()}<div class="ta-card"><h2>${state.kind==='exam'?'Настройки контрольной':'Настройки соревнования'}</h2>${state.kind==='exam'?`<label class="ta-field">Название работы<input id="taTitle" value="Контрольная по математике" maxlength="100"></label><p class="ta-muted">Пробная работа проводится на этом устройстве. Для назначения ученикам откройте вкладку «Назначения и проверка» выше.</p>${button('start-exam','Провести пробную контрольную','primary')}${button('open-assignments','Назначить контрольную классу','')}`:`<label class="ta-field">Название соревнования<input id="taTitle" value="Математический баттл" maxlength="100"></label><label class="ta-field">Количество команд (2–8)<input id="taTeamCount" type="number" min="2" max="8" value="3"></label><label class="ta-field">Баллы за верный ответ (по умолчанию)<input id="taPoints" type="number" min="1" max="1000" value="10"></label><p class="ta-muted">Учитель ведёт счёт вручную, а ученики отвечают устно или на бумаге. Авторские ответы не показываются на экране соревнования.</p>${button('start-match','Начать соревнование','primary')}`}${button('back','← Назад к выбору')}</div>`;}
 function startExam(){const title=$('taTitle')?.value.trim()||'Контрольная';state.test={id:uid(),title,started:now(),items:tasks().map(t=>({...t,submitted:'',score:null,status:'pending'})),finished:false};state.page='exam';render();}
 function isNum(raw,expect){function parse(v){const s=String(v).trim().replace(',','.');if(/^[-+]?\d+(?:\.\d+)?\/[-+]?\d+(?:\.\d+)?$/.test(s)){const [a,b]=s.split('/').map(Number);return b? a/b:NaN;}return /^[-+]?\d+(?:\.\d+)?$/.test(s)?Number(s):NaN;}const a=parse(raw),b=parse(expect);return String(raw).trim()!==''&&Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<1e-8;}
 function normalize(s){return String(s??'').trim().toLowerCase().replace(/\s+/g,'').replace(/−/g,'-').replace(/;/g,';');}
 function isCorrect(item,value){
  if(item.type==='number')return isNum(value,item.answer);
  if(item.type==='choice')return normalize(value)===normalize(item.answer);
  return null; }
 function exam(){const t=state.test;if(!t)return'';
  return `<div class="ta-card"><h2>${esc(t.title)}</h2><p class="ta-muted">Пробная работа на этом устройстве. После завершения будет доступен разбор. Ответы не показываются до сдачи.</p><form id="taExamForm">${t.items.map((x,i)=>`<div class="ta-question"><strong>Задание ${i+1}. ${esc(x.title)}</strong><p>${esc(x.question)}</p>${x.image&&x.timing==='before'?`<img class="ta-image" src="${x.image}" alt="Иллюстрация к заданию">`:''}${x.type==='choice'&&x.choices?`<select name="a${i}"><option value="">Выберите ответ</option>${x.choices.split('\n').map(o=>`<option value="${esc(o.trim())}">${esc(o.trim())}</option>`).join('')}</select>`:x.type==='text'||x.type==='graph'?`<textarea name="a${i}" rows="3" placeholder="Ответ или описание построения"></textarea>`:`<input name="a${i}" placeholder="Ваш ответ" autocomplete="off">`}</div>`).join('')}<div class="ta-actions"><button class="ta-btn primary" type="submit">Завершить работу</button>${button('cancel-exam','Отменить')}</div></form></div>`;
 }
 function finishExam(ev){
  ev.preventDefault();
  try {
   const t=state.test;if(!t||!Array.isArray(t.items))throw Error('Контрольная не найдена.');
   const values=new FormData(ev.target);
   t.items.forEach((item,i)=>{item.submitted=String(values.get('a'+i)||'').trim();const ok=isCorrect(item,item.submitted);item.status=ok===null?'manual':'auto';item.score=ok===null?null:Number(ok);});
   t.finished=true;t.finishedAt=now();state.page='result';render();
  }catch(error){console.error('Ошибка завершения пробной контрольной',error);alert('Не удалось завершить пробную контрольную: '+error.message);}
 }
 function results(){const t=state.test;return `<div class="ta-card"><h2>Результаты · ${esc(t.title)}</h2><p class="ta-muted">Числа, дроби и выбор ответа проверяются автоматически. Формулы, интервалы, графики и развёрнутые ответы оценивает учитель, чтобы не отклонять эквивалентные записи.</p>${t.items.map((item,i)=>`<div class="ta-question"><strong>${i+1}. ${esc(item.title)}</strong><p>${esc(item.question)}</p><p><strong>Ответ ученика:</strong> ${esc(item.submitted||'не указан')}</p><p><strong>Эталон:</strong> ${esc(item.answer)}</p>${item.status==='manual'?`<label>Ручная проверка: <select data-grade="${i}"><option value="pending">Ожидает проверки</option><option value="1">Верно</option><option value="0">Неверно</option></select></label>`:`<p><strong>${item.score?'✓ Автоматически верно':'✕ Автоматически неверно'}</strong></p>`}${item.image&&item.timing!=='before'?`<img class="ta-image" src="${item.image}" alt="Иллюстрация к разбору">`:''}</div>`).join('')}<div class="ta-actions">${button('save-exam','Сохранить результат','primary')}${button('close','К выбору заданий')}</div></div>`;}
 function saveExam(){state.test.items.forEach((item,i)=>{const s=document.querySelector(`[data-grade="${i}"]`);if(s){item.score=s.value==='pending'?null:Number(s.value);}});const t=state.test;saved.tests.unshift({id:t.id,title:t.title,date:now(),items:t.items.length,correct:t.items.filter(x=>x.score===1).length,pending:t.items.filter(x=>x.score===null).length});saved.tests=saved.tests.slice(0,20);persist();state.test=null;state.page='history';render();}
 function startMatch(){const n=Number($('taTeamCount')?.value),p=Number($('taPoints')?.value);if(!Number.isInteger(n)||n<2||n>8||!Number.isInteger(p)||p<1||p>1000){alert('Укажи от 2 до 8 команд и от 1 до 1000 баллов.');return;}state.comp={id:uid(),title:$('taTitle')?.value.trim()||'Соревнование',teams:Array.from({length:n},(_,i)=>({name:`Команда ${i+1}`,score:0})),points:p,round:0,rounds:tasks().map(x=>({...x})),events:[],finished:false};state.page='match';render();}
 function match(){const c=state.comp,task=c.rounds[c.round];return `<div class="ta-card"><h2>🏆 ${esc(c.title)}</h2><p>Раунд ${c.round+1} из ${c.rounds.length}</p><div class="ta-scores">${c.teams.map((x,i)=>`<div class="ta-score"><label>Команда ${i+1}<input maxlength="40" data-team-name="${i}" value="${esc(x.name)}"></label><strong>${x.score}</strong><div class="ta-actions">${button('award','+'+c.points,'','data-team="'+i+'"')}${button('deduct','−'+c.points,'','data-team="'+i+'"')}</div></div>`).join('')}</div><div class="ta-question"><span class="ta-muted">${task.source==='bank'?'Из банка':'Авторское задание'}</span><h3>${esc(task.title)}</h3><p>${esc(task.question)}</p>${task.image&&task.timing==='before'?`<img class="ta-image" src="${task.image}" alt="Иллюстрация к заданию">`:''}</div><div class="ta-actions">${button('reveal','Показать ответ учителю')}${button('next','Следующий раунд →','primary')}${button('end-match','Завершить соревнование')}</div><div id="taAnswer" class="ta-reveal" hidden><strong>Ответ (не показывать ученикам):</strong> ${esc(task.answer)}</div></div>`;}
 function finishMatch(){const c=state.comp;c.finished=true;c.ended=now();saved.matches.unshift({title:c.title,date:now(),teams:c.teams.map(t=>({...t})),rounds:c.rounds.length});saved.matches=saved.matches.slice(0,20);persist();state.page='podium';render();}
 function podium(){return `<div class="ta-card"><h2>Итоги соревнования</h2>${[...state.comp.teams].sort((a,b)=>b.score-a.score).map((t,i)=>`<div class="ta-row"><strong>${i+1}-е место: ${esc(t.name)}</strong><strong>${t.score} баллов</strong></div>`).join('')}${button('close','К конструктору','primary')}</div>`;}
 function history(){return `<div class="ta-card"><h2>Сохранённые результаты (только этот браузер)</h2><h3>Контрольные</h3>${saved.tests.length?saved.tests.map(x=>`<div class="ta-row">${esc(x.title)} · ${x.items} заданий · верных: ${x.correct} · на проверке: ${x.pending} · ${esc(x.date.slice(0,10))}</div>`).join(''):'<p>Пока нет завершённых контрольных.</p>'}<h3>Соревнования</h3>${saved.matches.length?saved.matches.map(x=>`<div class="ta-row"><span>${esc(x.title)} · ${esc(x.date.slice(0,10))}</span><span>${x.teams.map(t=>esc(t.name)+': '+t.score).join(' · ')}</span></div>`).join(''):'<p>Пока нет соревнований.</p>'}</div>`;}
 function render(){const root=$(ROOT);if(!root)return;root.innerHTML=top()+(state.page==='choose'?picker():state.page==='setup'?configure():state.page==='exam'?exam():state.page==='result'?results():state.page==='match'?match():state.page==='podium'?podium():history());}
 document.addEventListener('change',e=>{if(!e.target.closest('#'+ROOT))return;
  if(e.target.id==='taGrade'){state.grade=e.target.value;render();}
  if(e.target.id==='taSource'){state.origin=e.target.value;render();}
  if(e.target.matches('[data-key]')){const k=e.target.dataset.key;if(e.target.checked){if(!state.selected.includes(k))state.selected.push(k);}else state.selected=state.selected.filter(x=>x!==k);render();}
  if(e.target.matches('[data-team-name]')&&state.comp){state.comp.teams[Number(e.target.dataset.teamName)].name=e.target.value.trim()||'Команда';}
 });
 document.addEventListener('submit',e=>{if(e.target.id==='taExamForm')finishExam(e);});
 document.addEventListener('click',e=>{const b=e.target.closest('#'+ROOT+' [data-act]');if(!b)return;const act=b.dataset.act;
  if(act==='kind-exam'){window.AlgebraAssignments?.openTeacher();}
  else if(act==='kind-match'){state.kind='match';state.page='choose';state.selected=[];render();}
  else if(act==='history'){state.page='history';render();}
  else if(act==='clear'){state.selected=[];render();}
  else if(act==='remove'){state.selected=state.selected.filter(k=>k!==b.dataset.key);render();}
  else if(act==='continue'){if(state.selected.length){state.page='setup';render();}}
  else if(act==='back'){state.page='choose';render();}
  else if(act==='start-exam')startExam();
  else if(act==='start-match')startMatch();
  else if(act==='open-assignments')window.AlgebraAssignments?.openTeacher(tasks().filter(x=>x.source==='bank').map(x=>x.id));
  else if(act==='cancel-exam'){if(confirm('Отменить пробную контрольную?')){state.test=null;state.page='choose';render();}}
  else if(act==='save-exam')saveExam();
  else if(act==='close'){state.page='choose';state.selected=[];state.comp=null;render();}
  else if(act==='award'||act==='deduct'){const idx=Number(b.dataset.team),c=state.comp;if(c&&c.teams[idx]){const delta=(act==='award'?1:-1)*c.points;c.teams[idx].score+=delta;c.events.push({round:c.round,team:idx,delta,time:now()});render();}}
  else if(act==='reveal'){$('taAnswer').hidden=!$('taAnswer').hidden;}
  else if(act==='next'){if(state.comp.round+1>=state.comp.rounds.length)finishMatch();else{state.comp.round++;render();}}
  else if(act==='end-match'){if(confirm('Завершить соревнование и показать итоги?'))finishMatch();}
 });
 nav();window.AlgebraTeacherActivities={open};
})();
