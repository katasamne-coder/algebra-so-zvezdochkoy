(()=>{
 'use strict';
 const api=()=>window.algebraAuth?.getClient?.();
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 let lastStatus='Результат сохранён на устройстве. Передача в Supabase проверяется…';
 const notify=msg=>{lastStatus=msg;const e=document.getElementById('algebra-sync-status');if(e)e.textContent=msg;};
 async function send(report){
  notify('Отправляем результат в Supabase…');
  try {
   const client=api();if(!client){notify('Не удалось подключиться к Supabase. Результат остался только на устройстве.');return;}
   const {data:{user},error:authErr}=await client.auth.getUser();if(authErr||!user){notify('Нужно войти как ученик, чтобы передать результат учителю. Он сохранён на этом устройстве.');return;}
   if(window.AlgebraRoles?.getRole()!=='student'){notify('Это пробная контрольная без отправки учителю.');return;}
   const payload={student_id:user.id,grade:report.grade,task_count:report.taskCount,correct:report.correct,monitoring_mode:report.mode,finish_reason:report.reason,
     events:Array.isArray(report.events)?report.events.slice(0,80).map(x=>({kind:String(x.kind).slice(0,60),at:x.at})):[]};
   const {error}=await client.from('algebra_student_results').insert(payload);
   if(error)throw error;
   notify('✓ Результат контрольной отправлен в Supabase. Учитель твоего класса сможет его увидеть.');
  }catch(e){console.warn('Не удалось передать результат контрольной',e);notify('Не удалось отправить результат учителю: '+String(e.message||'ошибка сети')+'. Результат остался на устройстве.');}
 }
 window.AlgebraStudentResults={send,get lastStatus(){return lastStatus;}};
 const $=id=>document.getElementById(id);
 let selectedClass='',knownClasses=[],knownResults=[];
 function title(){const el=$('breadcrumb');if(el)el.textContent='Кабинет учителя / Результаты учеников';}
 function open(){
  if(!window.AlgebraRoles?.canTeach()){alert('Этот раздел доступен только учителю.');return;}
  document.querySelectorAll('#nav .nav-button').forEach(x=>x.classList.remove('active'));
  $('teacherStudentResultsNav')?.classList.add('active');
  $('app').innerHTML='<div class="page-heading"><p class="eyebrow">КАБИНЕТ УЧИТЕЛЯ</p><h1>Результаты учеников</h1><p class="lead">Самостоятельные контрольные участников ваших классов. Данные загружаются из Supabase.</p></div><section class="content-panel" id="srPanel"><p role="status">Загрузка…</p></section>';
  document.querySelector('.sidebar')?.classList.remove('open');title();load();window.scrollTo(0,0);
 }
 async function load(){
  const panel=$('srPanel');if(!panel)return;
  try{
   const client=api();if(!client)throw Error('Клиент Supabase не подключён.');
   const {data:classes,error}=await client.from('classes').select('id,title,grade').order('title');if(error)throw error;
   knownClasses=classes||[];if(!selectedClass||!knownClasses.some(x=>x.id===selectedClass))selectedClass=knownClasses[0]?.id||'';
   if(!knownClasses.length){panel.innerHTML='<h2>Пока нет классов</h2><p>Создайте класс в личном кабинете учителя, затем передайте ученику код приглашения.</p>';return;}
   const {data:roster,error:rosterError}=await client.rpc('algebra_class_roster',{p_class_id:selectedClass});if(rosterError)throw rosterError;
   const names=new Map((roster||[]).map(x=>[x.student_id,x.display_name]));
   const ids=[...names.keys()];let rows=[];
   if(ids.length){const res=await client.from('algebra_student_results').select('id,student_id,grade,task_count,correct,monitoring_mode,finish_reason,events,finished_at').in('student_id',ids).order('finished_at',{ascending:false}).limit(250);if(res.error)throw res.error;rows=res.data||[];}
   knownResults=rows;
   panel.innerHTML=`<div class="sr-head"><label for="srClass">Класс</label><select class="select" id="srClass">${knownClasses.map(c=>`<option value="${esc(c.id)}" ${c.id===selectedClass?'selected':''}>${esc(c.title)}</option>`).join('')}</select><button class="btn secondary small" type="button" id="srRefresh">Обновить</button></div>
     <p class="note">Учеников в классе: ${ids.length}. Результатов: ${rows.length}. Отображаются последние 250 работ. Эти контрольные ученики формируют самостоятельно, а не получают как назначение учителя.</p>
     ${!ids.length?'<p>Учеников пока нет. Передайте им код класса из личного кабинета.</p>':!rows.length?'<p>Пока нет отправленных контрольных. Попросите ученика вступить в класс, войти в аккаунт и завершить контрольную.</p>':`<div class="sr-scroll"><table class="sr-table"><thead><tr><th>Ученик</th><th>Дата</th><th>Класс</th><th>Результат</th><th>События</th><th></th></tr></thead><tbody>${rows.map((r,i)=>`<tr><td>${esc(names.get(r.student_id)||'Ученик')}</td><td>${esc(new Date(r.finished_at).toLocaleString('ru-RU'))}</td><td>${r.grade}</td><td>${r.correct}/${r.task_count}</td><td>${(r.events||[]).length}</td><td><button class="btn secondary small" type="button" data-sr-details="${i}">Подробнее</button></td></tr>`).join('')}</tbody></table></div>`}
     <div id="srDetails" aria-live="polite"></div><p class="note">Событие переключения вкладки не доказывает списывание. Сайт не получает адреса других сайтов. Результаты отправляются самим браузером ученика и не защищены от умышленной подделки.</p>`;
   $('srClass')?.addEventListener('change',e=>{selectedClass=e.target.value;load();});
   $('srRefresh')?.addEventListener('click',load);
   panel.querySelectorAll('[data-sr-details]').forEach(b=>b.addEventListener('click',()=>showDetails(Number(b.dataset.srDetails))));
  }catch(e){panel.innerHTML=`<p role="alert">Не удалось загрузить результаты: ${esc(e.message||e)}.</p><p>Проверьте, что SQL-файл версии 23 выполнен в Supabase SQL Editor и ученик вступил в ваш класс.</p><button class="btn secondary small" id="srRetry">Повторить</button>`;$('srRetry')?.addEventListener('click',load);}
 }
 function showDetails(index){const r=knownResults[index],el=$('srDetails');if(!r||!el)return;let events=Array.isArray(r.events)?r.events:[];
  el.innerHTML=`<div class="sr-detail"><h3>Журнал контрольной</h3><p>${esc(new Date(r.finished_at).toLocaleString('ru-RU'))} · ${r.correct} из ${r.task_count}. ${r.finish_reason==='strict'?'Досрочно завершена при потере фокуса.':r.finish_reason==='time'?'Завершена по времени.':'Завершена учеником.'}</p><p>Режим: ${r.monitoring_mode==='strict'?'строгий':r.monitoring_mode==='warn'?'предупреждения':'без отслеживания'}.</p>${events.length?`<ul>${events.map(x=>`<li>${esc(new Date(x.at).toLocaleString('ru-RU'))}: ${esc(x.kind==='hidden'?'вкладка скрыта':x.kind==='blur'?'потеря фокуса':x.kind==='fullscreen-exit'?'выход из полноэкранного режима':x.kind)}</li>`).join('')}</ul>`:'<p>Событий не зафиксировано.</p>'}</div>`;
 }
 function init(){const nav=$('nav');if(!nav||$('teacherStudentResultsNav'))return;const b=document.createElement('button');b.id='teacherStudentResultsNav';b.type='button';b.className='nav-button teacher-nav';b.hidden=true;b.innerHTML='<span>▤</span> Результаты учеников';b.addEventListener('click',open);nav.append(b);}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
 window.AlgebraStudentResultsTeacher={open};
})();
