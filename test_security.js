(function () {
  'use strict';
  if (typeof testPage !== 'function' || typeof startTest !== 'function' || typeof finishTest !== 'function') {
    console.warn('Защита: не найдена основная логика контрольных.'); return;
  }
  const KEY = 'algebra-exam-monitor-v1';
  const modes = new Set(['off','warn','strict']);
  let settings = {mode:'off',fullscreen:false,minutes:0};
  let session = null;
  let ticker = null;
  let lastEventAt = 0;
  let lastEventKind = '';
  let internalFullscreenExit = false;
  const STARTUP_GRACE_MS = 3000; // Do not police browser transitions at test launch.
  const FULLSCREEN_GRACE_MS = 1800;
  const doc = document;
  const $ = id => doc.getElementById(id);
  function escapeHtml(s) {return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;','\'':'&#39;'}[c]));}
  function readStored() {try {return JSON.parse(localStorage.getItem(KEY)||'{}');}catch{return {};}}
  function store(data) {try{localStorage.setItem(KEY,JSON.stringify(data));}catch{}}
  let reports = Array.isArray(readStored().reports)?readStored().reports.slice(0,30):[];
  function persistReports() {store({reports});}
  function saveAnswers(){
    if (!session || state.test?.status!=='running') return;
    state.test.items.forEach((item,i)=>{const input=$('t'+i);if(input)item.value=input.value;});
  }
  function event(kind){
    if(!session || state.test?.status!=='running' || session.finishing)return;
    const now=Date.now();
    if(now < session.armedAt) return;
    if(kind==='fullscreen-exit' && now < session.fullscreenArmedAt) return;
    if(now-lastEventAt<1500 && (kind===lastEventKind || ['hidden','blur'].includes(kind)&&['hidden','blur'].includes(lastEventKind)))return;
    lastEventAt=now;lastEventKind=kind;
    saveAnswers();
    session.events.push({kind,at:new Date(now).toISOString()});
    if(session.mode==='strict'){
      finishAutomatically('strict');
    }else{
      session.pendingNotice=true;
      updateLiveInfo();
    }
  }
  function updateLiveInfo(){
    const status=$('exam-security-status');if(!status||!session)return;
    const n=session.events.length;
    status.textContent=`${session.mode==='strict'?'Строгий режим':'Режим предупреждений'} · зафиксировано событий: ${n}`;
    const note=$('exam-security-notice');
    if(note && session.pendingNotice && !doc.hidden){
      note.hidden=false;
      note.textContent=`Зафиксировано переключение или выход из полноэкранного режима (${n}). Это не является доказательством списывания. Событие добавлено в журнал.`;
      session.pendingNotice=false;
    }
  }
  function updateTime(){
    if(!session || state.test?.status!=='running'){stopTicker();return;}
    if(session.endsAt){
      const left=Math.max(0,Math.ceil((session.endsAt-Date.now())/1000));
      const display=$('exam-security-timer');
      if(display)display.textContent=`Осталось ${String(Math.floor(left/60)).padStart(2,'0')}:${String(left%60).padStart(2,'0')}`;
      if(left<=0)finishAutomatically('time');
    }
  }
  function stopTicker(){if(ticker){clearInterval(ticker);ticker=null;}}
  function beginSession(){
    if(!state.test||state.test.status!=='running')return;
    const duration=settings.minutes*60000;
    session={mode:settings.mode,fullscreen:settings.fullscreen,startsAt:new Date().toISOString(),endsAt:duration?Date.now()+duration:null,events:[],finishing:false,pendingNotice:false,reason:null,fullscreenEntered:false,armedAt:Date.now()+STARTUP_GRACE_MS,fullscreenArmedAt:Infinity};
    lastEventAt=0;lastEventKind='';
    stopTicker();ticker=setInterval(updateTime,1000);
    if(settings.mode!=='off'&&settings.fullscreen&&doc.documentElement.requestFullscreen){
      try{const p=doc.documentElement.requestFullscreen();if(p&&typeof p.then==='function'){p.then(()=>{if(session){session.fullscreenEntered=true;session.fullscreenArmedAt=Date.now()+FULLSCREEN_GRACE_MS;}}).catch(()=>{const n=$('exam-security-notice');if(n){n.hidden=false;n.textContent='Браузер не разрешил полноэкранный режим. Попробуйте включить его вручную.';}});}else {session.fullscreenEntered=Boolean(doc.fullscreenElement);session.fullscreenArmedAt=Date.now()+FULLSCREEN_GRACE_MS;}}catch{}
    }
    updateTime();
  }
  function saveReport(reason){
    if(!session || !state.test)return;
    const report={date:new Date().toISOString(),grade:state.test.grade,taskCount:state.test.items.length,correct:state.test.correct??null,mode:session.mode,events:session.events.slice(),reason};
    reports.unshift(report);reports=reports.slice(0,30);persistReports();
    if(window.AlgebraStudentResults)window.AlgebraStudentResults.send(report);
  }
  const originalFinish=finishTest;
  function commitFinish(e,reason){
    if(!session || session.finishing || state.test?.status!=='running')return;
    session.finishing=true;
    saveAnswers();
    const fake=e||{preventDefault(){}};
    try{
      originalFinish(fake);
      if(state.test?.status==='finished'){
        session.reason=reason;
        saveReport(reason);
        stopTicker();
        if(doc.fullscreenElement && typeof doc.exitFullscreen==='function'){
          internalFullscreenExit=true;doc.exitFullscreen().catch(()=>{});
        }
      }else session.finishing=false;
    }catch(error){session.finishing=false;console.error('Не удалось завершить контрольную',error);}
  }
  function finishAutomatically(reason){
    if(!session || session.finishing||state.test?.status!=='running')return;
    commitFinish({preventDefault(){}},reason);
  }
  finishTest=function(e){commitFinish(e,'normal');};
  const originalTestPage=testPage;
  testPage=function(){
    const html=originalTestPage();
    if(state.test?.status==='running')return html;
    if(state.test?.status==='finished')return html;
    return html.replace('Сгенерировать контрольную →', 'Начать контрольную →').replace('Если выбранных заданий меньше',`
      <section class="exam-settings" aria-label="Настройки контроля">
        <h3>Режим проведения</h3>
        <p>Обычная самостоятельная тренировка не отслеживается. Учительские режимы работают на текущем устройстве; личные кабинеты не синхронизированы.</p>
        <label class="control-label" for="examMode">Отслеживание переключений</label>
        <select class="select" id="examMode" onchange="window.ExamSecurity.updateSettings()">
          <option value="off">Без отслеживания (тренировка)</option>
          <option value="warn">Предупреждения и журнал событий</option>
          <option value="strict">Строгий режим: досрочное завершение</option>
        </select>
        <label class="exam-checkbox"><input type="checkbox" id="examFullscreen" onchange="window.ExamSecurity.updateSettings()"> Запросить полноэкранный режим</label>
        <label class="control-label" for="examMinutes">Ограничение времени (минуты, 0 — без ограничения)</label>
        <input class="input" id="examMinutes" type="number" min="0" max="180" step="1" value="0" onchange="window.ExamSecurity.updateSettings()">
        <p class="note">Важно: браузер не определяет, какой сайт открыт в другой вкладке. Потеря фокуса может быть случайной. Результаты журнала хранятся только в этом браузере.</p>
        <button type="button" class="btn secondary small" onclick="window.ExamSecurity.showReports()">Показать локальный журнал</button>
        <div id="examReports" class="exam-report-list" hidden></div>
      </section>
      <span class="exam-original-note">Если выбранных заданий меньше</span>`).replace('<span class="exam-original-note">Если выбранных заданий меньше</span>','Если выбранных заданий меньше');
  };
  const originalStart=startTest;
  startTest=function(){
    window.ExamSecurity.updateSettings();
    if(settings.mode==='strict'&&!confirm('Строгий режим: переключение вкладки или выход из полноэкранного режима может автоматически завершить контрольную. Продолжить?'))return;
    const prev=state.test;
    originalStart();
    if(state.test && state.test!==prev && state.test.status==='running'){beginSession();go('test',{},false);updateTime();}
  };
  const originalRunning=runningTest;
  runningTest=function(){
    const html=originalRunning();
    if(!session)return html;
    const mode=session.mode==='off'?'Самостоятельная тренировка':session.mode==='strict'?'Строгий режим':'Режим предупреждений';
    const message=`<div class="exam-live" aria-live="polite"><strong id="exam-security-status">${escapeHtml(mode)} · зафиксировано событий: ${session.events.length}</strong><span id="exam-security-timer"></span><p id="exam-security-notice" class="exam-warning" hidden></p></div>`;
    return html.replace('<div class="test-layout">',message+'<div class="test-layout">');
  };
  const originalResults=testResults;
  testResults=function(){
    const html=originalResults();
    if(!session)return html;
    const reason=session.reason==='strict'?'Контрольная досрочно завершена после выхода со страницы.':session.reason==='time'?'Время выполнения истекло.':'Контрольная завершена.';
    const record=`<section class="exam-summary"><h3>Журнал выполнения</h3><p>${escapeHtml(reason)} Событий: ${session.events.length}. Это не доказательство списывания.</p><p id="algebra-sync-status" role="status">${window.AlgebraStudentResults?.lastStatus||'Проверяем отправку результата учителю…'}</p></section>`;
    return html.replace('<div class="wide-layout">',record+'<div class="wide-layout">');
  };
  const originalCancel=cancelTest;
  cancelTest=function(){
    const prev=state.test;originalCancel();
    if(prev && state.test!==prev){stopTicker();session=null;}
  };
  doc.addEventListener('visibilitychange',()=>{
    if(!session || state.test?.status!=='running')return;
    if(doc.hidden){if(session.mode!=='off')event('hidden');else saveAnswers();}
    else{updateTime();updateLiveInfo();}
  });

  doc.addEventListener('fullscreenchange',()=>{
    if(internalFullscreenExit){internalFullscreenExit=false;return;}
    if(session && state.test?.status==='running' && session.mode!=='off' && session.fullscreenEntered && !doc.fullscreenElement)event('fullscreen-exit');
  });
  doc.addEventListener('input',e=>{
    if(session && state.test?.status==='running' && e.target.matches?.('.test-answer'))saveAnswers();
  });
  window.addEventListener('pagehide',()=>{saveAnswers();});
  window.ExamSecurity={
    updateSettings(){
      const mode=$('examMode')?.value;
      if(modes.has(mode))settings.mode=mode;
      settings.fullscreen=Boolean($('examFullscreen')?.checked);
      const n=Number($('examMinutes')?.value||0);
      settings.minutes=Number.isInteger(n)&&n>=0&&n<=180?n:0;
      return {...settings};
    },
    showReports(){
      const el=$('examReports');if(!el)return;
      el.hidden=!el.hidden;
      if(el.hidden)return;
      el.innerHTML=reports.length?reports.map(r=>`<div class="exam-report"><strong>${escapeHtml(new Date(r.date).toLocaleString('ru-RU'))} · ${r.grade} класс · ${r.correct??'—'}/${r.taskCount}</strong><div>${escapeHtml(r.mode)} · ${r.events.length} событий · ${escapeHtml(r.reason)}</div>${r.events.map(e=>`<small>${escapeHtml(new Date(e.at).toLocaleTimeString('ru-RU'))} — ${escapeHtml(e.kind)}</small>`).join('')}</div>`).join(''):'<p>Пока нет сохранённых результатов.</p>';
    },
    getReports(){return reports.map(r=>({...r,events:r.events.map(e=>({...e}))}));}
  };
})();
