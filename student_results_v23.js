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
 let selectedClass='', knownResults=[], knownStudents=[];
 const query=async req=>{const {data,error}=await req;if(error)throw error;return data||[];};
 const time=d=>d?new Date(d).toLocaleString('ru-RU'):'—';
 function open(){
  if(!window.AlgebraRoles?.canTeach()){alert('Этот раздел доступен только учителю.');return;}
  document.querySelectorAll('#nav .nav-button').forEach(x=>x.classList.remove('active'));
  $('teacherStudentResultsNav')?.classList.add('active');
  $('app').innerHTML='<div class="page-heading"><p class="eyebrow">КАБИНЕТ УЧИТЕЛЯ</p><h1>Классы</h1><p class="lead">Состав классов и учебные результаты учеников.</p></div><section class="content-panel" id="srPanel"><p role="status">Загрузка…</p></section>';
  document.querySelector('.sidebar')?.classList.remove('open');
  if($('breadcrumb'))$('breadcrumb').textContent='Кабинет учителя / Классы';
  load();window.scrollTo(0,0);
 }
 async function load(){
  const panel=$('srPanel');if(!panel)return;
  panel.innerHTML='<p role="status">Загрузка классов и результатов…</p>';
  try{
   const db=api();if(!db)throw Error('Нет подключения к Supabase.');
   const {data:{user},error:authError}=await db.auth.getUser();if(authError||!user)throw Error('Войдите как учитель.');
   const classes=await query(db.from('classes').select('id,title,grade').eq('teacher_id',user.id).order('title'));
   if(!classes.length){panel.innerHTML='<h2>Пока нет классов</h2><p>Создайте первый класс в личном кабинете учителя.</p>';return;}
   if(!classes.some(c=>c.id===selectedClass))selectedClass=classes[0].id;
   const chosen=classes.find(c=>c.id===selectedClass);
   const roster=await query(db.rpc('algebra_class_roster',{p_class_id:selectedClass}));
   knownStudents=roster||[];const ids=knownStudents.map(x=>x.student_id).filter(Boolean);
   let results=[], assignments=[], submissions=[], grades=[];
   // Independently completed tests by members of this class.
   if(ids.length){
    results=await query(db.from('algebra_student_results').select('id,student_id,grade,task_count,correct,monitoring_mode,finish_reason,events,finished_at').in('student_id',ids).order('finished_at',{ascending:false}).limit(250));
   }
   // Assigned assessments belong to this particular class, so their results cannot leak from another class.
   assignments=await query(db.from('assessments').select('id,title,status').eq('teacher_id',user.id).eq('class_id',selectedClass));
   if(assignments.length){
    submissions=await query(db.from('assessment_submissions').select('id,assessment_id,student_id,submitted_at').in('assessment_id',assignments.map(a=>a.id)));
    if(submissions.length)grades=await query(db.from('assessment_grades').select('submission_id,score,graded_at').in('submission_id',submissions.map(x=>x.id)));
   }
   knownResults=results;
   const subByStudent=new Map(),gradeById=new Map(grades.map(g=>[g.submission_id,g]));
   submissions.forEach(sub=>{const arr=subByStudent.get(sub.student_id)||[];arr.push(sub);subByStudent.set(sub.student_id,arr);});
   const byStudent=new Map();results.forEach(r=>{const arr=byStudent.get(r.student_id)||[];arr.push(r);byStudent.set(r.student_id,arr);});
   const selectedCount=assignments.filter(a=>a.status==='published').length;
   const assessed=submissions.filter(x=>gradeById.has(x.id)).length;
   panel.innerHTML=`<div class="sr-head"><label for="srClass">Мой класс</label><select class="select" id="srClass">${classes.map(c=>`<option value="${esc(c.id)}" ${c.id===selectedClass?'selected':''}>${esc(c.title)}${c.grade?' · '+esc(c.grade)+' класс':''}</option>`).join('')}</select><button class="btn secondary small" type="button" id="srRefresh">Обновить</button></div>
   <div class="sr-overview"><div><b>${ids.length}</b><span>учеников</span></div><div><b>${selectedCount}</b><span>назначенных работ</span></div><div><b>${submissions.length}</b><span>сданных работ</span></div><div><b>${assessed}</b><span>проверено</span></div></div>
   <h2>Ученики ${esc(chosen.title)}</h2>
   ${!ids.length?'<p>Пока никто не вступил в класс.</p>':`<div class="sr-scroll"><table class="sr-table"><thead><tr><th>Ученик</th><th>Самостоятельные контрольные</th><th>Назначенные: сдано / оценено</th><th>Последняя оценка</th></tr></thead><tbody>${knownStudents.map(student=>{const own=byStudent.get(student.student_id)||[], work=subByStudent.get(student.student_id)||[];const done=work.filter(s=>gradeById.has(s.id));const latest=done.sort((a,b)=>new Date(b.submitted_at)-new Date(a.submitted_at))[0];return `<tr><td><strong>${esc(student.display_name||'Ученик')}</strong></td><td>${own.length}${own.length?' · последний: '+own[0].correct+'/'+own[0].task_count:''}</td><td>${work.length} / ${done.length}</td><td>${latest?esc(gradeById.get(latest.id).score):'—'}</td></tr>`;}).join('')}</tbody></table></div>`}
   <p class="note">Здесь показаны результаты контрольных, переданные в Supabase. Прогресс мини-уроков, банка задач и тренажёра пока не синхронизируется между устройствами — эти показатели добавим после подключения сохранения прогресса.</p>
   <h2>История самостоятельных контрольных</h2>
   ${!results.length?'<p>Пока нет сохранённых результатов.</p>':`<div class="sr-scroll"><table class="sr-table"><thead><tr><th>Ученик</th><th>Дата</th><th>Результат</th><th>События</th><th></th></tr></thead><tbody>${results.map((r,i)=>`<tr><td>${esc(knownStudents.find(x=>x.student_id===r.student_id)?.display_name||'Ученик')}</td><td>${time(r.finished_at)}</td><td>${Number(r.correct)}/${Number(r.task_count)}</td><td>${Array.isArray(r.events)?r.events.length:0}</td><td><button class="btn secondary small" data-sr-details="${i}" type="button">Подробнее</button></td></tr>`).join('')}</tbody></table></div>`}
   <div id="srDetails" aria-live="polite"></div><p class="note">Для назначения контрольных и проверки ответов откройте раздел «Контрольные и соревнования» → «Назначения и проверка». Переключение вкладки само по себе не доказывает списывание.</p>`;
   $('srClass')?.addEventListener('change',e=>{selectedClass=e.target.value;load();});
   $('srRefresh')?.addEventListener('click',load);
   panel.querySelectorAll('[data-sr-details]').forEach(b=>b.addEventListener('click',()=>showDetails(Number(b.dataset.srDetails))));
  }catch(e){panel.innerHTML=`<p role="alert">Не удалось загрузить данные класса: ${esc(e.message||e)}.</p><button class="btn secondary small" id="srRetry">Повторить</button>`;$('srRetry')?.addEventListener('click',load);}
 }
 function showDetails(index){const r=knownResults[index],el=$('srDetails');if(!r||!el)return;const events=Array.isArray(r.events)?r.events:[];
  el.innerHTML=`<div class="sr-detail"><h3>Журнал контрольной</h3><p>${esc(time(r.finished_at))} · ${Number(r.correct)} из ${Number(r.task_count)}</p>${events.length?`<ul>${events.map(x=>`<li>${esc(time(x.at))}: ${esc(x.kind)}</li>`).join('')}</ul>`:'<p>Событий не зафиксировано.</p>'}</div>`;
 }
 function init(){const nav=$('nav');if(!nav||$('teacherStudentResultsNav'))return;const b=document.createElement('button');b.id='teacherStudentResultsNav';b.type='button';b.className='nav-button teacher-nav';b.hidden=window.AlgebraRoles?.getRole?.()!=='teacher';b.innerHTML='<span>▤</span> Классы';b.addEventListener('click',open);nav.append(b);}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
 window.AlgebraStudentResultsTeacher={open};
})();
