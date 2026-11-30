(function(){
 'use strict';
 const KEY='algebra-teacher-library-v1';
 const MAX_IMAGE_BYTES=250*1024;
 const MAX_JSON_BYTES=2*1024*1024;
 let store=[];
 let view='library';
 let editingId=null;
 let pendingImage='';
 let activePreview=null;
 const el=id=>document.getElementById(id);
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;','\'':'&#39;'}[c]));
 const plain=s=>String(s??'').trim();
 const num=(v,d=0)=>{const a=Number(v);return Number.isFinite(a)?a:d;};
 const newId=()=> (typeof crypto!=='undefined'&&crypto.randomUUID)?crypto.randomUUID():'tt-'+Date.now()+'-'+Math.random().toString(36).slice(2,10);
 const VALID_TYPES=['number','expression','interval','choice','text','graph'];
 const VALID_VIS=['none','image','function','line','progression'];
 const VALID_TIMING=['before','after','finish'];
 const fields=['title','grade','topic','level','question','type','answer','choices','hint','points','visual','timing','functionExpr','parameter','lineFrom','lineTo','lineLeftClosed','lineRightClosed','first','difference','terms'];
 function validRecord(x){
   if(!x||typeof x!=='object'||Array.isArray(x))return null;
   const obj={};for(const k of fields)obj[k]=typeof x[k]==='string'?x[k].slice(0,20000):String(x[k]??'');
   obj.id=typeof x.id==='string'&&x.id.length<100?x.id:newId();
   obj.grade=['7','8','9','10','11'].includes(obj.grade)?obj.grade:'8';
   obj.level=['1','2','3'].includes(obj.level)?obj.level:'2';
   obj.type=VALID_TYPES.includes(obj.type)?obj.type:'number';
   obj.visual=VALID_VIS.includes(obj.visual)?obj.visual:'none';
   obj.timing=VALID_TIMING.includes(obj.timing)?obj.timing:'after';
   obj.image=typeof x.image==='string'&& /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(x.image)&&x.image.length<350000?x.image:'';
   obj.createdAt=typeof x.createdAt==='string'?x.createdAt:new Date().toISOString();
   obj.updatedAt=typeof x.updatedAt==='string'?x.updatedAt:obj.createdAt;
   return obj;
 }
 try{const a=JSON.parse(localStorage.getItem(KEY)||'[]');if(Array.isArray(a))store=a.map(validRecord).filter(Boolean).slice(0,300);}catch(e){console.warn('Конструктор: не удалось прочитать библиотеку',e)}
 function persist(){try{localStorage.setItem(KEY,JSON.stringify(store));return true;}catch(e){alert('Не удалось сохранить: хранилище браузера переполнено. Уменьши изображение или экспортируй задания.');return false}}
 function teacherNav(){
   const nav=el('nav');if(!nav||el('teacherBuilderNav'))return;
   const b=document.createElement('button');b.type='button';b.id='teacherBuilderNav';b.className='nav-button';b.innerHTML='<span>▣</span> Мои задания <small style="font-weight:400">(демо учителя)</small>';
   b.addEventListener('click',()=>openBuilder('library'));
   nav.appendChild(b);
   nav.querySelectorAll('[data-page]').forEach(x=>x.addEventListener('click',()=>b.classList.remove('active')));
 }
 function openBuilder(which='library'){
   if(typeof state!=='undefined' && state.test?.status==='running'){
     alert('Сначала завершите текущую контрольную.');return;
   }
   view=which;
   const app=el('app');if(!app)return;
   document.querySelectorAll('[data-page]').forEach(x=>x.classList.remove('active'));
   el('teacherBuilderNav')?.classList.add('active');
   if(el('breadcrumb'))el('breadcrumb').textContent='Кабинет учителя / Мои задания (демо)';
   app.innerHTML='<section id="teacherBuilder"></section>';
   render();
   document.querySelector('.sidebar')?.classList.remove('open');
   window.scrollTo(0,0);
 }
 function top(){return `<div class="tb-top"><div><p class="eyebrow">ПРОТОТИП КАБИНЕТА УЧИТЕЛЯ</p><h1>Мои задания</h1><p class="tb-note">Авторские задания сохраняются только в этом браузере. Вход учителя, назначение работ и серверная проверка будут добавлены позже.</p></div><div class="tb-stack"><button class="tb-btn" data-do="export">↓ Экспорт JSON</button><button class="tb-btn" data-do="import">↑ Импорт JSON</button><input id="tbImport" class="tb-hidden" type="file" accept=".json,application/json"></div></div><div class="tb-tabs"><button class="tb-btn ${view==='library'?'primary':''}" data-do="library">Моя библиотека · ${store.length}</button><button class="tb-btn ${view==='editor'?'primary':''}" data-do="new">+ Создать задание</button></div><div id="tbNotice" role="status" aria-live="polite"></div>`}
 function render(){const root=el('teacherBuilder');if(!root)return;root.innerHTML=top()+(view==='editor'?editor():library());bind();}
 function library(){
  return `<div class="tb-panel"><h2>Библиотека авторских заданий</h2><p class="tb-note">Эти задания не добавляются в общие 45 задач и пока не участвуют в контрольных или соревнованиях. Они готовы для будущего подключения.</p>${store.length?store.map(x=>`<div class="tb-item"><div><strong>${esc(x.title)}</strong><span class="tb-note">${esc(x.grade)} класс · ${esc(x.topic||'Без темы')} · ${['','Базовый','Средний','Повышенный'][Number(x.level)]} · ${esc(x.type)}</span></div><div class="tb-stack"><button class="tb-btn" data-do="preview" data-id="${esc(x.id)}">Посмотреть</button><button class="tb-btn" data-do="edit" data-id="${esc(x.id)}">Изменить</button><button class="tb-btn" data-do="copy" data-id="${esc(x.id)}">Копия</button><button class="tb-btn" data-do="delete" data-id="${esc(x.id)}">Удалить</button></div></div>`).join(''):'<p class="tb-note">Пока нет авторских заданий. Нажми «Создать задание».</p>'}</div><div id="tbLibraryPreview"></div>`;
 }
 const options=(items,selected)=>items.map(([v,t])=>`<option value="${esc(v)}"${String(v)===String(selected)?' selected':''}>${esc(t)}</option>`).join('');
 const selected=id=>editingId?store.find(x=>x.id===editingId)?.[id]:undefined;
 const val=(id,fallback='')=>esc(selected(id)??fallback);
 function field(id,title,inner,wide=false){return `<div class="tb-field ${wide?'tb-wide':''}"><label for="tb_${id}">${title}</label>${inner}</div>`;}
 const input=(id,value='',type='text')=>`<input id="tb_${id}" type="${type}" value="${value}">`;
 const textarea=(id,value='',rows=3)=>`<textarea id="tb_${id}" rows="${rows}">${value}</textarea>`;
 const select=(id,opts)=>`<select id="tb_${id}">${opts}</select>`;
 function editor(){
   const types=[['number','Число / дробь'],['expression','Математическое выражение'],['interval','Числовой промежуток'],['choice','Один вариант ответа'],['text','Развёрнутый ответ / доказательство'],['graph','Графическое построение (проверяет учитель)']];
   return `<form id="tbForm" class="tb-panel" novalidate><h2>${editingId?'Редактировать задание':'Создать новое задание'}</h2><div class="tb-grid">
   ${field('title','Название *',input('title',val('title')))}
   ${field('topic','Тема (любая)',input('topic',val('topic'),'text'))}
   ${field('grade','Класс',select('grade',options([7,8,9,10,11].map(n=>[n,n+' класс']),val('grade','8'))))}
   ${field('level','Уровень',select('level',options([['1','Базовый'],['2','Средний'],['3','Повышенный']],val('level','2'))))}
   ${field('question','Условие задания *',textarea('question',val('question'),5),true)}
   ${field('type','Формат ответа',select('type',options(types,val('type','number'))))}
   ${field('answer','Эталонный ответ или критерии *',textarea('answer',val('answer'),2))}
   ${field('choices','Варианты ответа (каждый с новой строки)',textarea('choices',val('choices'),3),true)}
   ${field('hint','Подсказка (необязательно)',textarea('hint',val('hint'),2),true)}
   ${field('points','Баллы',input('points',val('points','1'),'number'))}
   ${field('visual','Дополнительные материалы',select('visual',options([['none','Без визуализации'],['image','Изображение'],['function','График функции (шаблон)'],['line','Числовая прямая (шаблон)'],['progression','Арифметическая прогрессия (шаблон)']],val('visual','none'))))}
   ${field('timing','Когда показывать материал',select('timing',options([['before','Вместе с условием'],['after','После правильного ответа'],['finish','После завершения работы']],val('timing','after'))))}
   </div>
   <div id="tbVisualOptions" class="tb-panel" style="margin-top:15px;margin-bottom:10px"></div>
   <div class="tb-stack"><button class="tb-btn primary" type="submit">${editingId?'Сохранить изменения':'Сохранить задание'}</button><button class="tb-btn" type="button" data-do="draft-preview">Предпросмотр ученика</button><button class="tb-btn" type="button" data-do="library">К библиотеке</button></div><div id="tbDraftPreview"></div>
   </form>`;
 }
 function read(id){return el('tb_'+id)?.value??''}
 function collect(){const x={};for(const k of fields)x[k]=read(k);x.image=pendingImage;return x;}
 function paintVisOptions(){
   const host=el('tbVisualOptions');if(!host)return;
   const kind=read('visual');
   const value=(k,f='')=>esc(el('tb_'+k)?.value??selected(k)??f);
   const small=(k,label,v)=>field(k,label,input(k,value(k,v),'number'));
   const checked=(k)=>String(el('tb_'+k)?.value??selected(k))==='true';
   const times=`<p class="tb-help">Материал будет доступен ${read('timing')==='before'?'в условии':'после решения или окончания работы'}; отображение можно протестировать в предпросмотре.</p>`;
   if(kind==='none')host.innerHTML='<span class="tb-note">Задание без дополнительной визуализации.</span>';
   else if(kind==='image')host.innerHTML=`<div class="tb-field"><label for="tbFile">Выбрать изображение (PNG, JPG, WEBP, GIF до 250 КБ)</label><input id="tbFile" type="file" accept="image/png,image/jpeg,image/webp,image/gif"><p class="tb-help">Изображение сохраняется локально вместе с заданием. Большие файлы сначала уменьши.</p><div id="tbImgView">${pendingImage?`<img class="tb-img-preview" src="${pendingImage}" alt="Прикреплённое изображение"><button type="button" class="tb-btn" data-do="remove-image">Убрать изображение</button>`:''}</div></div>`;
   else if(kind==='function')host.innerHTML=`<p class="tb-section-head">Шаблон квадратичной функции</p><p class="tb-help">График y = ax² + bx + c, с ползунком для горизонтальной прямой y = m. Для произвольных функций позже добавим отдельный редактор.</p><div class="tb-grid">${field('functionExpr','Коэффициенты a; b; c',input('functionExpr',value('functionExpr','1;-4;3')))}${small('parameter','Начальное m','0')}</div>`;
   else if(kind==='line')host.innerHTML=`<p class="tb-section-head">Шаблон числовой прямой</p><div class="tb-grid">${small('lineFrom','Левая граница','-1')}${small('lineTo','Правая граница','3')}${field('lineLeftClosed','Левая точка',select('lineLeftClosed',options([['false','Пустая'],['true','Закрашенная']],value('lineLeftClosed','false'))))}${field('lineRightClosed','Правая точка',select('lineRightClosed',options([['false','Пустая'],['true','Закрашенная']],value('lineRightClosed','false'))))}</div>`;
   else host.innerHTML=`<p class="tb-section-head">Шаблон арифметической прогрессии</p><div class="tb-grid">${small('first','Первый член','6')}${small('difference','Разность','3')}${small('terms','Количество членов (2–12)','5')}</div>`;
   const file=el('tbFile');if(file)file.onchange=handleImage;
   host.querySelectorAll('[data-do="remove-image"]').forEach(b=>b.onclick=()=>{pendingImage='';paintVisOptions()});
 }
 function handleImage(e){
  const file=e.target.files?.[0];if(!file)return;
  if(!['image/png','image/jpeg','image/webp','image/gif'].includes(file.type)||file.size>MAX_IMAGE_BYTES){alert('Нужен PNG, JPG, WEBP или GIF размером до 250 КБ.');e.target.value='';return;}
  const reader=new FileReader();reader.onload=()=>{const str=String(reader.result||'');if(/^data:image\/(png|jpeg|webp|gif);base64,/.test(str)){pendingImage=str;paintVisOptions();}};reader.readAsDataURL(file);
 }
 function prepare(x){
  if(!plain(x.title)||!plain(x.question)||!plain(x.answer))return 'Заполни название, условие и ответ (или критерии).';
  if(num(x.points,0)<=0||num(x.points)>1000)return 'Баллы должны быть от 1 до 1000.';
  if(x.type==='choice'){
    const o=x.choices.split('\n').map(plain).filter(Boolean);
    if(o.length<2||!o.includes(plain(x.answer)))return 'Для выбора ответа укажи минимум два варианта и один из них в поле правильного ответа.';
  }
  if(x.visual==='image'&&!x.image)return 'Выбрано изображение, но файл ещё не прикреплён.';
  if(x.visual==='function'){
    const abc=x.functionExpr.split(';').map(Number);
    if(abc.length!==3||!abc.every(Number.isFinite)||abc.some(n=>Math.abs(n)>100)||abc[0]===0)return 'Укажи коэффициенты a; b; c, например 1;-4;3 (a не равно 0).';
  }
  if(x.visual==='line'&&!(Number(x.lineFrom)<Number(x.lineTo)))return 'Правая граница должна быть больше левой.';
  if(x.visual==='progression'&&!(num(x.terms)>=2&&num(x.terms)<=12&&Number.isInteger(num(x.terms))))return 'Для прогрессии укажи от 2 до 12 членов.';
  return '';
 }
 function saveTask(e){
  e.preventDefault();const x=collect();const error=prepare(x);if(error){showNotice(error,false);return;}
  const old=editingId?store.find(t=>t.id===editingId):null;
  const d=validRecord({...x,id:editingId||newId(),createdAt:old?.createdAt||new Date().toISOString(),updatedAt:new Date().toISOString()});
  const updated=editingId?store.map(t=>t.id===editingId?d:t):[d,...store];
  const before=store;store=updated;if(!persist()){store=before;return;}
  editingId=null;pendingImage='';view='library';render();showNotice('Задание сохранено в локальную библиотеку.',true);
 }
 function showNotice(message,ok){const node=el('tbNotice');if(node)node.innerHTML=`<p class="${ok?'tb-success':'tb-alert'}">${esc(message)}</p>`;}
 function openEdit(id){const t=store.find(x=>x.id===id);if(!t)return;editingId=t.id;pendingImage=t.image;view='editor';render();}
 function newTask(){editingId=null;pendingImage='';view='editor';render();}
 function showPreview(t,holder){
   if(!holder)return;
   holder.innerHTML=`<div class="tb-preview"><div class="tb-stack"><span class="tb-pill">${esc(t.grade)} класс</span><span class="tb-pill">${['','Базовый','Средний','Повышенный'][Number(t.level)]}</span><span class="tb-pill">${esc(t.points||1)} балл(ов)</span></div><h2>${esc(t.title)}</h2><p style="white-space:pre-wrap">${esc(t.question)}</p>
   <div id="tbVisualEarly">${t.visual!=='none'&&t.timing==='before'?buildViz(t):''}</div>
   <div class="tb-field"><label>Ответ ученика (демонстрация)</label>${t.type==='choice'?`<select disabled>${options([['','Выберите вариант'],...t.choices.split('\n').map(s=>[s,s])],'')}</select>`:t.type==='text'?'<textarea disabled placeholder="Развёрнутый ответ"></textarea>':t.type==='graph'?'<p class="tb-help">Здесь ученик построит график; проверяет учитель.</p>':'<input disabled placeholder="Введите ответ">'}</div>
   ${t.visual!=='none'&&t.timing!=='before'?'<button class="tb-btn" type="button" data-do="show-after">Показать материал (имитация завершённой работы)</button><div id="tbVisualAfter"></div>':''}
   <p class="tb-help">Это предпросмотр для учителя. Эталонный ответ и критерии намеренно не показываются в карточке ученика.</p></div>`;
   holder.querySelector('[data-do="show-after"]')?.addEventListener('click',()=>{el('tbVisualAfter').innerHTML=buildViz(t);attachVizActions(el('tbVisualAfter'));});
   attachVizActions(holder);
 }
 function buildViz(t){
   if(t.visual==='image')return t.image?`<div class="tb-viz"><img src="${t.image}" alt="Изображение к заданию"></div>`:'';
   if(t.visual==='function'){
     const abc=t.functionExpr.split(';').map(Number), [a,b,c]=abc.length===3&&abc.every(Number.isFinite)?abc:[1,-4,3];
     const initial=num(t.parameter,0);
     return `<div class="tb-viz"><svg class="tb-function" data-a="${a}" data-b="${b}" data-c="${c}" data-m="${initial}" viewBox="0 0 360 218" role="img" aria-label="График квадратичной функции с прямой y=m"></svg><label class="tb-help">Горизонтальная прямая y = m <input class="tb-m" type="range" min="-10" max="10" step="0.5" value="${Math.max(-10,Math.min(10,initial))}"></label><strong class="tb-m-label">m = ${esc(initial)}</strong></div>`;
   }
   if(t.visual==='line'){
     const l=num(t.lineFrom,-1),r=num(t.lineTo,3);const min=Math.min(l-2,-5),max=Math.max(r+2,5);const X=x=>20+(x-min)/(max-min)*310;
     return `<div class="tb-viz"><svg viewBox="0 0 350 105" role="img" aria-label="Числовая прямая от ${l} до ${r}"><path d="M15 48H335" stroke="#697c87" stroke-width="2"/><path d="M${X(l)} 48H${X(r)}" stroke="#3b9c7a" stroke-width="5"/><circle cx="${X(l)}" cy="48" r="6" fill="${t.lineLeftClosed==='true'?'#3b9c7a':'white'}" stroke="#3b9c7a" stroke-width="2"/><circle cx="${X(r)}" cy="48" r="6" fill="${t.lineRightClosed==='true'?'#3b9c7a':'white'}" stroke="#3b9c7a" stroke-width="2"/><text x="${X(l)}" y="72" text-anchor="middle" font-size="12" fill="currentColor">${l}</text><text x="${X(r)}" y="72" text-anchor="middle" font-size="12" fill="currentColor">${r}</text></svg></div>`;
   }
   if(t.visual==='progression'){
     const n=Math.max(2,Math.min(12,num(t.terms,5)));const first=num(t.first,6),d=num(t.difference,3);let rows='';for(let i=0;i<n;i++)rows+=`<div class="tb-stack"><span class="tb-pill">${i+1}</span><span style="display:inline-block;background:rgba(75,166,123,.25);border-radius:7px;padding:7px 12px">${esc(first+i*d)}</span></div>`;
     return `<div class="tb-viz"><p class="tb-help">Члены прогрессии</p>${rows}</div>`;
   }
   return '';
 }
 function attachVizActions(root){
   root.querySelectorAll('.tb-function').forEach(svg=>{
     function draw(m){const a=num(svg.dataset.a,1),b=num(svg.dataset.b,-4),c=num(svg.dataset.c,3);const X=x=>180+x*13,Y=y=>110-y*9;let plot='<path d="M10 110H350M180 8V210" stroke="#99a5ad" stroke-width="1"/>';let segments=[];
      for(let x=-13;x<=13;x+=.12){const y=a*x*x+b*x+c;if(y>=-12&&y<=12)segments.push(`${segments.length?'L':'M'}${X(x).toFixed(1)} ${Y(y).toFixed(1)}`);else if(segments.length){plot+=`<path d="${segments.join(' ')}" stroke="#378e73" fill="none" stroke-width="2.3"/>`;segments=[];}}
      if(segments.length)plot+=`<path d="${segments.join(' ')}" stroke="#378e73" fill="none" stroke-width="2.3"/>`;
      plot+=`<path d="M10 ${Y(m)}H350" stroke="#cc8842" stroke-width="2" stroke-dasharray="6 4"/>`;
      svg.innerHTML=plot;
     }
     const host=svg.parentElement,slider=host.querySelector('.tb-m'),label=host.querySelector('.tb-m-label');
     draw(num(slider.value));slider.addEventListener('input',()=>{const m=num(slider.value);label.textContent='m = '+m;draw(m)});
   });
 }
 function bind(){
   el('tbImport')?.addEventListener('change',importFile);
   el('tbForm')?.addEventListener('submit',saveTask);
   el('tb_visual')?.addEventListener('change',()=>{pendingImage=read('visual')==='image'?pendingImage:'';paintVisOptions()});
   el('tb_timing')?.addEventListener('change',()=>{});
   if(view==='editor')paintVisOptions();
   el('teacherBuilder')?.querySelectorAll('[data-do]').forEach(b=>b.addEventListener('click',()=>{
      const a=b.dataset.do,id=b.dataset.id;
      if(a==='library'){editingId=null;pendingImage='';view='library';render()}
      if(a==='new')newTask();
      if(a==='edit')openEdit(id);
      if(a==='copy'){const x=store.find(t=>t.id===id);if(x){const t=validRecord({...x,id:newId(),title:x.title+' (копия)',createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()});store.unshift(t);if(persist())render();else store.shift();}}
      if(a==='delete'){const x=store.find(t=>t.id===id);if(x&&confirm(`Удалить задание «${x.title}»?`)){store=store.filter(t=>t.id!==id);persist();render();}}
      if(a==='preview'){const x=store.find(t=>t.id===id);if(x){showPreview(x,el('tbLibraryPreview'));el('tbLibraryPreview')?.scrollIntoView({behavior:'smooth',block:'start'});}}
      if(a==='draft-preview'){const x=collect();if(!plain(x.title)||!plain(x.question)){showNotice('Для предпросмотра введи название и условие.',false);return;}showPreview(x,el('tbDraftPreview'));}
      if(a==='export')exportFile();
      if(a==='import')el('tbImport')?.click();
   }));
 }
 function exportFile(){const blob=new Blob([JSON.stringify({format:'algebra-teacher-tasks-v1',tasks:store},null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='algebra_teacher_tasks.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)}
 function importFile(e){const file=e.target.files?.[0];if(!file)return;if(file.size>MAX_JSON_BYTES){alert('Файл слишком большой (максимум 2 МБ).');return;}const r=new FileReader();r.onload=()=>{try{const data=JSON.parse(String(r.result));if(data.format!=='algebra-teacher-tasks-v1'||!Array.isArray(data.tasks))throw Error('Неверный формат');const incoming=data.tasks.slice(0,300).map(validRecord).filter(Boolean);let count=0;for(const t of incoming){if(!store.some(x=>x.id===t.id)){store.push(t);count++}}if(!persist())return;render();showNotice('Импортировано заданий: '+count,true);}catch(err){alert('Не удалось импортировать файл: '+err.message)}};r.readAsText(file);}
 window.AlgebraTeacherTasks={list:()=>JSON.parse(JSON.stringify(store)),open:()=>openBuilder('library')};
 teacherNav();
})();
