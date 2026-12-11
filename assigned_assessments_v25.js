(() => {
'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const api=()=>window.algebraAuth?.getClient?.();
const role=()=>window.AlgebraRoles?.getRole?.();
const date=s=>{try{return new Date(s).toLocaleString('ru-RU')}catch{return String(s)}};
let view='', selectedClass='', teacherClasses=[], studentAssignments=[], teacherAssignments=[], current=null, selectedKeys=[], showError='';
let examTimer=null,fullscreenListener=null,autoSubmitLock=false;
const message=(msg,error=false)=>{const e=$('aa-message');if(e){e.textContent=msg;e.hidden=false;e.classList.toggle('aa-error',error)}else alert(msg);};
function shell(title,detail){
  document.querySelectorAll('#nav .nav-button').forEach(x=>x.classList.remove('active'));
  $(view==='teacher'?'teacherActivitiesNav':'aaStudentNav')?.classList.add('active');
  $('app').innerHTML=`<div class="page-heading"><p class="eyebrow">${view==='teacher'?'КАБИНЕТ УЧИТЕЛЯ':'КАБИНЕТ УЧЕНИКА'}</p><h1>${esc(title)}</h1><p>${esc(detail)}</p></div><div id="aa-message" class="aa-notice" role="status" hidden></div><section id="aa-content"><p>Загрузка…</p></section>`;
  if($('breadcrumb'))$('breadcrumb').textContent=(view==='teacher'?'Кабинет учителя':'Кабинет ученика')+' / '+title;
  document.querySelector('.sidebar')?.classList.remove('open');window.scrollTo(0,0);
}
function client(){const c=api();if(!c)throw Error('Не удалось подключиться к Supabase.');return c;}
async function user(){const {data,error}=await client().auth.getUser();if(error||!data?.user)throw Error('Сначала войдите в аккаунт.');return data.user;}
async function query(promise){const {data,error}=await promise;if(error)throw Error(error.message);return data;}
function controls(...buttons){return `<div class="aa-actions">${buttons.map(([action,label,primary=false])=>`<button class="aa-btn ${primary?'primary':''}" type="button" data-aa="${esc(action)}">${esc(label)}</button>`).join('')}</div>`}
// Teacher assignments are opened from the existing 'Контрольные и соревнования' section.
function studentNav(){
 if($('aaStudentNav'))return;const nav=$('nav');if(!nav)return;
 const b=document.createElement('button');b.type='button';b.id='aaStudentNav';b.className='nav-button student-nav';b.hidden=role()!=='student';b.innerHTML='<span>✎</span> Назначенные контрольные';b.addEventListener('click',openStudent);nav.append(b);
}
async function openTeacher(preset=[]){if(role()!=='teacher'){alert('Только для учителя.');return;}view='teacher';current=null;selectedKeys=Array.isArray(preset)?preset.map(String):[];shell('Контрольные и соревнования','Назначение работ классу и проверка ответов учеников.');await loadTeacher();if(selectedKeys.length)compose();}
function openStudent(){if(role()!=='student'){alert('Только для ученика.');return;}view='student';current=null;shell('Назначенные контрольные','Здесь находятся контрольные, которые назначил ваш учитель.');loadStudent();}
function errorReport(e){console.error('Контрольные:',e);message('Ошибка: '+String(e.message||e)+'. Если таблицы не созданы, выполните SQL-скрипт настройки контрольных.',true);}
async function loadTeacher(){
 const dest=$('aa-content');if(!dest)return;
 try{
  const me=await user();teacherClasses=await query(client().from('classes').select('id,title,grade').eq('teacher_id',me.id).order('title'))||[];
  if(!teacherClasses.length){dest.innerHTML='<div class="aa-card"><h2>Пока нет классов</h2><p>Создайте класс в личном кабинете, затем добавьте учеников с помощью кода приглашения.</p></div>';return;}
  if(!teacherClasses.some(c=>c.id===selectedClass))selectedClass=teacherClasses[0].id;
  teacherAssignments=await query(client().from('assessments').select('id,title,status,class_id,created_at,due_at,duration_minutes,monitoring_mode,require_fullscreen').eq('teacher_id',me.id).order('created_at',{ascending:false}).limit(100))||[];
  teacherHome();
 }catch(e){if(dest)dest.innerHTML='<div class="aa-card">Ошибка загрузки. Убедитесь, что настроены таблицы контрольных.</div>';errorReport(e)}
}
function cls(){return teacherClasses.find(c=>c.id===selectedClass)}
function teacherHome(){
 const c=cls();if(!c)return;
 const items=teacherAssignments.filter(a=>a.class_id===c.id);
 const content=$('aa-content');if(!content)return;
 content.innerHTML=`<div class="aa-card"><label class="aa-field">Мой класс<select id="aaClass">${teacherClasses.map(x=>`<option value="${esc(x.id)}" ${x.id===selectedClass?'selected':''}>${esc(x.title)}${x.grade?' · '+x.grade+' класс':''}</option>`).join('')}</select></label>${controls(['compose','Создать контрольную',true],['competition','Соревнования'],['refresh-teacher','Обновить список'])}</div><div class="aa-card"><h2>Назначенные работы</h2>${items.length?items.map(a=>`<div class="aa-task"><div style="flex:1"><strong>${esc(a.title)}</strong><small>${date(a.created_at)} · ${a.duration_minutes?`${a.duration_minutes} мин · `:''}${a.monitoring_mode==='strict'?'Строгий контроль · ':a.monitoring_mode==='warn'?'Журнал событий · ':''}${a.status==='published'?'Назначена':a.status==='closed'?'Закрыта':'Черновик'}</small></div><button class="aa-btn" data-aa="review" data-id="${esc(a.id)}">Ответы учеников</button></div>`).join(''):'<p>Пока нет контрольных для этого класса.</p>'}</div>`;
 $('aaClass')?.addEventListener('change',e=>{selectedClass=e.target.value;selectedKeys=[];teacherHome()});
}
async function compose(){
  const c=cls();if(!c)return;
  const dest=$('aa-content');const tasks=(typeof TASKS!=='undefined'&&Array.isArray(TASKS)?TASKS:[]).filter(t=>!c.grade||Number(t.grade)===Number(c.grade));
  if(!tasks.length){message('Нет заданий банка для выбранного класса.',true);return;}
  dest.innerHTML=`<div class="aa-card"><h2>Новая контрольная · ${esc(c.title)}</h2><label class="aa-field">Название<input id="aaTitle" maxlength="150" value="Контрольная по алгебре"></label><p class="aa-muted">Назначение получат все ученики, которые уже вступили в класс. В этой версии назначаются задания из банка. Авторские задания можно проверить в пробном режиме; их синхронизацию добавим отдельно. Задания из банка можно выбрать ниже.</p><label class="aa-field">Ограничение времени (минуты, 0 — без ограничения)<input id="aaDuration" type="number" min="0" max="240" step="1" value="30"></label><label class="aa-field">Контроль переключения вкладок<select id="aaMonitoring"><option value="off">Без отслеживания</option><option value="warn" selected>Предупреждения и журнал событий</option><option value="strict">Строгий режим: досрочное завершение</option></select></label><label class="aa-field"><input id="aaFullscreen" type="checkbox"> Предложить полноэкранный режим</label><p class="aa-muted">Сайт фиксирует потерю видимости страницы, но не может узнать, какой сайт открыл ученик. Полноэкранный режим зависит от разрешений браузера. Прерывание соединения может помешать автоматической отправке; это не средство гарантированного предотвращения списывания.</p><p id="aaSelected">Выбрано заданий: ${selectedKeys.length}</p><div style="max-height:380px;overflow:auto">${tasks.map(t=>`<label class="aa-task"><input type="checkbox" data-aa-task="${esc(t.id)}" ${selectedKeys.includes(String(t.id))?'checked':''}><span><strong>${esc(t.title)}</strong><small>${esc(t.q).slice(0,155)}</small></span></label>`).join('')}</div>${controls(['publish','Назначить ученикам',true],['teacher-home','Отмена'])}</div>`;
}
async function publish(button){
 button.disabled=true;
 try{
  const c=cls();if(!c)throw Error('Класс не выбран.');
  const title=($('aaTitle')?.value||'').trim();if(!title)throw Error('Введите название работы.');
  const selected=(typeof TASKS!=='undefined'?TASKS:[]).filter(t=>selectedKeys.includes(String(t.id)));
  if(!selected.length)throw Error('Выберите хотя бы одно задание.');
  if(selected.length>100)throw Error('Максимум 100 заданий.');
  const duration=Number($('aaDuration')?.value||0), monitoring=$('aaMonitoring')?.value||'off', fullscreen=Boolean($('aaFullscreen')?.checked);
  if(!Number.isInteger(duration)||duration<0||duration>240)throw Error('Введите время от 0 до 240 минут.');
  if(!['off','warn','strict'].includes(monitoring))throw Error('Недопустимый режим контроля.');
  const me=await user(),db=client();
  const roster=await query(db.rpc('algebra_class_roster',{p_class_id:c.id}))||[];
  const recipients=[...new Set(roster.map(x=>x.student_id).filter(Boolean))];
  if(!recipients.length)throw Error('В классе пока нет учеников. Сначала попросите ученика вступить по коду.');
  const created=await query(db.from('assessments').insert({teacher_id:me.id,class_id:c.id,title,status:'draft',duration_minutes:duration,monitoring_mode:monitoring,require_fullscreen:fullscreen}).select('id').single());
  // Publishing occurs last: draft will remain invisible to students if an insert fails.
  const rows=selected.map((t,i)=>({assessment_id:created.id,position:i+1,source:'bank',bank_task_id:String(t.id),title:String(t.title||'Задание'),prompt:String(t.q||''),points:1,answer_kind:['number','expression','interval','choice','text','graph'].includes(t.answerType)?t.answerType:'text'}));
  await query(db.from('assessment_items').insert(rows));
  await query(db.from('assessment_recipients').insert(recipients.map(student_id=>({assessment_id:created.id,student_id}))));
  await query(db.from('assessments').update({status:'published'}).eq('id',created.id));
  selectedKeys=[];await loadTeacher();message(`✓ Контрольная назначена ученикам (${recipients.length}).`);
 }catch(e){errorReport(e)}finally{button.disabled=false}
}
let reviewState=null;
async function review(id){
 const dest=$('aa-content');try{
  const db=client();const assessment=teacherAssignments.find(a=>a.id===id);
  if(!assessment)throw Error('Работа не найдена.');
  const roster=await query(db.rpc('algebra_class_roster',{p_class_id:assessment.class_id}))||[];
  const names=new Map(roster.map(x=>[x.student_id,x.display_name||'Ученик']));
  const [recipients,submissions,items]=await Promise.all([
   query(db.from('assessment_recipients').select('student_id').eq('assessment_id',id)),
   query(db.from('assessment_submissions').select('id,student_id,answers,submitted_at').eq('assessment_id',id).order('submitted_at',{ascending:false})),
   query(db.from('assessment_items').select('id,position,title,prompt,points').eq('assessment_id',id).order('position'))
  ]);
  let grades=[];if(submissions.length)grades=await query(db.from('assessment_grades').select('submission_id,score,feedback').in('submission_id',submissions.map(s=>s.id)))||[];
  const gradeBy=new Map(grades.map(g=>[g.submission_id,g]));reviewState={assessment,submissions,items,gradeBy,names};
  const waiting=(recipients||[]).filter(x=>!submissions.some(s=>s.student_id===x.student_id));
  dest.innerHTML=`<div class="aa-card"><h2>${esc(assessment.title)}</h2><p>Назначено: ${(recipients||[]).length} · Сдано: ${submissions.length} · Не сдано: ${waiting.length}</p>${controls(['teacher-home','← К списку'],['review-refresh','Обновить'])}</div><div class="aa-card"><h3>Ответы учеников</h3>${submissions.length?submissions.map(s=>`<div class="aa-task"><div style="flex:1"><strong>${esc(names.get(s.student_id)||'Ученик')}</strong><small>Сдано: ${date(s.submitted_at)} · ${gradeBy.has(s.id)?'Оценка: '+gradeBy.get(s.id).score:'Ожидает проверки'}</small></div><button class="aa-btn" data-aa="inspect" data-id="${esc(s.id)}">Проверить</button></div>`).join(''):'<p>Пока никто не сдал работу.</p>'}${waiting.length?`<p class="aa-muted">Не сдали: ${waiting.map(x=>esc(names.get(x.student_id)||'Ученик')).join(', ')}</p>`:''}</div>`;
 }catch(e){errorReport(e);dest.innerHTML='<div class="aa-card">Не удалось загрузить сдачи. Проверьте таблицы и права доступа Supabase.</div>'}
}
function inspect(id){
 const r=reviewState,s=r?.submissions.find(x=>x.id===id);if(!s)return;
 const g=r.gradeBy.get(s.id), total=r.items.reduce((v,x)=>v+Number(x.points||1),0);
 const dest=$('aa-content');dest.innerHTML=`<div class="aa-card"><h2>Проверка · ${esc(r.names.get(s.student_id)||'Ученик')}</h2><p>${esc(r.assessment.title)} · ${date(s.submitted_at)}</p>${r.items.map((it,i)=>`<div class="aa-task"><div><strong>${i+1}. ${esc(it.title)}</strong><p>${esc(it.prompt)}</p><p class="aa-answer"><b>Ответ:</b> ${esc(s.answers?.[it.id]||'—')}</p><small>Баллы за задание: ${Number(it.points||1)}</small></div></div>`).join('')}${Array.isArray(s.answers?.__events)&&s.answers.__events.length?`<div class="aa-notice"><strong>Журнал событий (${s.answers.__events.length})</strong><ul>${s.answers.__events.map(e=>`<li>${esc(e.kind)} · ${date(e.at)}</li>`).join('')}</ul><p>Такие события не доказывают списывание.</p></div>`:''}${s.answers?.__finishReason?`<p>Причина завершения: ${esc(s.answers.__finishReason)}</p>`:''}<label class="aa-field">Итоговый балл (0–${total})<input id="aaScore" type="number" min="0" max="${total}" step="0.5" value="${g?.score??''}"></label><label class="aa-field">Комментарий учителя<textarea id="aaFeedback" rows="3" maxlength="12000">${esc(g?.feedback||'')}</textarea></label>${controls(['save-grade','Сохранить оценку',true],['review-back','← Назад к ответам'])}</div>`;
 dest.dataset.submission=id;
}
async function saveGrade(button){button.disabled=true;try{
 const s=$('aa-content')?.dataset.submission,sc=Number($('aaScore')?.value),max=reviewState.items.reduce((v,x)=>v+Number(x.points||1),0);
 if(!$('aaScore')?.value.trim()||!Number.isFinite(sc)||sc<0||sc>max)throw Error(`Введите балл от 0 до ${max}.`);
 const me=await user();const data={submission_id:s,graded_by:me.id,score:sc,feedback:$('aaFeedback')?.value||''};
 await query(client().from('assessment_grades').upsert(data,{onConflict:'submission_id'}));await review(reviewState.assessment.id);message('✓ Оценка сохранена и доступна ученику.');
 }catch(e){errorReport(e)}finally{button.disabled=false}}
async function loadStudent(){const dest=$('aa-content');if(!dest)return;try{
 const me=await user(),db=client();const rec=await query(db.from('assessment_recipients').select('assessment_id').eq('student_id',me.id))||[];
 if(!rec.length){studentAssignments=[];dest.innerHTML='<div class="aa-card">Учитель пока не назначил вам контрольные работы.</div>';return;}
 const ids=rec.map(x=>x.assessment_id);
 const [works,submissions]=await Promise.all([
  query(db.from('assessments').select('id,title,status,due_at,created_at,duration_minutes,monitoring_mode,require_fullscreen').in('id',ids).eq('status','published').order('created_at',{ascending:false})),
  query(db.from('assessment_submissions').select('id,assessment_id,submitted_at').eq('student_id',me.id).in('assessment_id',ids))
 ]);
 let grades=[];if(submissions.length)grades=await query(db.from('assessment_grades').select('submission_id,score,feedback').in('submission_id',submissions.map(x=>x.id)))||[];
 studentAssignments=works||[];const submissionsBy=new Map(submissions.map(x=>[x.assessment_id,x]));const gradesBy=new Map(grades.map(x=>[x.submission_id,x]));
 dest.innerHTML=`<div class="aa-card"><h2>Мои контрольные</h2>${studentAssignments.length?studentAssignments.map(a=>{const s=submissionsBy.get(a.id),g=s&&gradesBy.get(s.id),expired=a.due_at&&new Date(a.due_at)<new Date();return `<div class="aa-task"><div style="flex:1"><strong>${esc(a.title)}</strong><small>${s?`Сдано ${date(s.submitted_at)}${g?' · Оценка '+g.score:' · Ожидает проверки'}`:expired?'Срок сдачи истёк':'Ожидает выполнения'}</small>${g?.feedback?`<p>${esc(g.feedback)}</p>`:''}</div>${!s&&!expired?`<button class="aa-btn" data-aa="take" data-id="${esc(a.id)}">Начать</button>`:''}</div>`}).join(''):'<p>Нет опубликованных контрольных.</p>'}${controls(['refresh-student','Обновить'])}</div>`;
 }catch(e){dest.innerHTML='<div class="aa-card">Не удалось загрузить контрольные. Проверьте настройки Supabase.</div>';errorReport(e)}}
let taking=null,visibilityListener=null;
function cleanupAttempt(){
 if(examTimer){clearInterval(examTimer);examTimer=null;}
 if(visibilityListener){document.removeEventListener('visibilitychange',visibilityListener);visibilityListener=null;}
 if(fullscreenListener){document.removeEventListener('fullscreenchange',fullscreenListener);fullscreenListener=null;}
 // Do not request fullscreen exit automatically while another teacher/student view is active.
}
function showRemaining(){
 if(!taking)return;
 const clock=$('aaClock');if(!clock)return;
 const seconds=taking.deadline?Math.max(0,Math.ceil((taking.deadline-Date.now())/1000)):null;
 clock.textContent=seconds===null?'Без ограничения времени':`Осталось ${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}`;
 if(seconds!==null&&seconds<=0){taking.events.push({kind:'time-expired',at:new Date().toISOString()});autoFinish('Время истекло');}
}
function markEvent(kind){
 if(!taking||taking.submitting||taking.started+1500>Date.now())return;
 if(taking.work.monitoring_mode==='off')return;
 taking.events.push({kind,at:new Date().toISOString()});
 const notice=$('aaMonitorNotice');if(notice)notice.textContent=`Зафиксировано событий: ${taking.events.length}. Переключение вкладок само по себе не доказывает списывание.`;
 if(taking.work.monitoring_mode==='strict')autoFinish('Досрочное завершение: выход со страницы');
}
function autoFinish(reason){
 if(!taking||taking.submitting)return;
 const f=$('aaSubmitForm');if(f)submitStudent(f,reason,true);
}
async function take(id){try{
 const work=studentAssignments.find(x=>x.id===id);if(!work)throw Error('Контрольная не найдена.');
 const items=await query(client().from('assessment_items').select('id,position,title,prompt,answer_kind').eq('assessment_id',id).order('position'));
 if(!items?.length)throw Error('В этой работе пока нет заданий.');
 cleanupAttempt();
 const started=Date.now();taking={work,items,events:[],started,deadline:Number(work.duration_minutes)>0?started+Number(work.duration_minutes)*60000:null,submitting:false};
 const dest=$('aa-content');dest.innerHTML=`<div class="aa-card"><h2>${esc(work.title)}</h2><p id="aaClock" class="aa-notice" role="timer"></p><p id="aaMonitorNotice" class="aa-muted">${work.monitoring_mode==='strict'?'Строгий режим: выход со страницы завершает работу.':work.monitoring_mode==='warn'?'Переключения вкладок фиксируются в журнале.':'Отслеживание переключений отключено.'}</p><p class="aa-muted">Ответы отправляются один раз. До отправки решения и подсказки скрыты. Переключения вкладок не доказывают списывание.</p><form id="aaSubmitForm">${items.map((item,i)=>`<div class="aa-task"><div style="width:100%"><strong>${i+1}. ${esc(item.title)}</strong><p>${esc(item.prompt)}</p><label class="aa-field">Ваш ответ<textarea name="answer${i}" rows="2" maxlength="4000" placeholder="Введите ответ"></textarea></label></div></div>`).join('')}<div class="aa-actions"><button class="aa-btn primary" type="submit">Завершить и отправить учителю</button><button class="aa-btn" type="button" data-aa="cancel-take">Отмена</button></div></form></div>`;
 visibilityListener=()=>{if(document.hidden)markEvent('Вкладка скрыта')};
 document.addEventListener('visibilitychange',visibilityListener);
 fullscreenListener=()=>{if(taking?.fullscreenEntered&&!document.fullscreenElement)markEvent('Выход из полноэкранного режима')};
 document.addEventListener('fullscreenchange',fullscreenListener);
 if(work.require_fullscreen&&document.documentElement.requestFullscreen){
  try{await document.documentElement.requestFullscreen();if(taking)taking.fullscreenEntered=true;}
  catch{const notice=$('aaMonitorNotice');if(notice)notice.textContent+=' Браузер не разрешил полноэкранный режим.';}
 }
 showRemaining();examTimer=setInterval(showRemaining,1000);
 }catch(e){errorReport(e)}
}
async function submitStudent(form,reason='',automatic=false){
 if(!taking||taking.submitting)return;const t=taking;
 if(!automatic&&!confirm('Завершить контрольную? После отправки изменить ответы будет нельзя.'))return;
 t.submitting=true;const btn=form.querySelector('button[type="submit"]');if(btn)btn.disabled=true;
 try{
  const me=await user();const fd=new FormData(form),answers={};
  t.items.forEach((it,i)=>{answers[it.id]=String(fd.get('answer'+i)||'').trim()});
  answers.__events=t.events.slice(0,80);answers.__startedAt=new Date(t.started).toISOString();
  answers.__finishReason=reason||'Завершено учеником';
  await query(client().from('assessment_submissions').insert({assessment_id:t.work.id,student_id:me.id,answers}));
  cleanupAttempt();taking=null;
  if(document.fullscreenElement&&document.exitFullscreen){try{await document.exitFullscreen()}catch{}}
  await loadStudent();message('✓ Контрольная завершена. Ответы отправлены учителю.');
 }catch(e){t.submitting=false;if(btn)btn.disabled=false;errorReport(e)}
}
document.addEventListener('change',e=>{
 if(e.target.matches('[data-aa-task]')){const id=e.target.dataset.aaTask;if(e.target.checked){if(!selectedKeys.includes(id))selectedKeys.push(id)}else selectedKeys=selectedKeys.filter(x=>x!==id);const el=$('aaSelected');if(el)el.textContent=`Выбрано заданий: ${selectedKeys.length}`;}
});
document.addEventListener('submit',e=>{if(e.target.id==='aaSubmitForm'){e.preventDefault();submitStudent(e.target);}});
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-aa]');if(!b)return;
 const act=b.dataset.aa;
 if(act==='compose')compose();
 else if(act==='competition')window.AlgebraTeacherActivities?.open('match');
 else if(act==='teacher-home'){selectedKeys=[];teacherHome();}
 else if(act==='publish')publish(b);
 else if(act==='refresh-teacher')loadTeacher();
 else if(act==='review')review(b.dataset.id);
 else if(act==='review-refresh')review(reviewState.assessment.id);
 else if(act==='inspect')inspect(b.dataset.id);
 else if(act==='save-grade')saveGrade(b);
 else if(act==='review-back')review(reviewState.assessment.id);
 else if(act==='refresh-student')loadStudent();
 else if(act==='take')take(b.dataset.id);
 else if(act==='cancel-take'){if(confirm('Прервать выполнение? Ответы не сохранятся.')){cleanupAttempt();taking=null;loadStudent();}}
});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',studentNav);else studentNav();
window.AlgebraAssignments={openTeacher,openStudent};
})();
