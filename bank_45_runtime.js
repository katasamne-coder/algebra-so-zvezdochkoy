'use strict';
(function () {
  function norm(s) {
    return String(s ?? '').trim().replace(/\s+/g,'')
      .replace(/[−–—]/g,'-').replace(/²/g,'^2').replace(/³/g,'^3')
      .replace(/√\((\d+)\)/g,'√$1')
      .replace(/sqrt\((\d+)\)/gi,'√$1')
      .replace(/sqrt(\d+)/gi,'√$1')
      .replace(/\*/g,'·')
      .replace(/\+?infinity/gi,'+∞');
  }
  function num(s) {
    if (typeof parseAnswer === 'function') return parseAnswer(s);
    const n=Number(String(s).replace(',','.'));return Number.isFinite(n)?n:NaN;
  }
  function nearly(a,b) { return Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<1e-8*Math.max(1,Math.abs(b)); }
  function calculate(s, vars={}) {
    if (typeof evaluateL4Math === 'function') {
      try { return evaluateL4Math(s,vars); } catch(e) { return NaN; }
    }
    return NaN;
  }
  function intervals(s) {
    return norm(s).replace(/^[axmty]∈/,'').replace(/;/g,';');
  }
  function sameInterval(value,answer) {
    const a=intervals(value), b=intervals(answer);
    if (a===b) return true;
    const left=a.split('∪').sort(),right=b.split('∪').sort();
    return left.length===right.length && left.every((v,i)=>v===right[i]);
  }
  function checkBankAnswer(task, raw) {
    const input=norm(raw), expect=norm(task.answer);
    if (!input) return false;
    switch (task.answerType || 'number') {
      case 'number': return nearly(num(raw), Number(task.answer));
      case 'pair': {
        const a=input.split(/[,;]/), b=expect.split(/[,;]/);
        if(a.length!==2||b.length!==2) return false;
        if(task.id==='8.3.4') return a.every((v,i)=>nearly(num(v),num(b[i])));
        return a.map(num).sort((x,y)=>x-y).every((v,i)=>nearly(v,b.map(num).sort((x,y)=>x-y)[i]));
      }
      case 'interval': return sameInterval(input,expect);
      case 'inequality': {
        if(input===expect)return true;
        const m=expect.match(/^([amxy])>(-?\d+)$/);
        if(m) return input===`${m[2]}<${m[1]}`;
        return false;
      }
      case 'expression': {
        if(input===expect) return true;
        const samples=[{a:-3,x:-2},{a:1,x:4},{a:7,x:5}];
        return samples.every(v=>nearly(calculate(raw,v),calculate(String(task.answer),v)));
      }
      default: return input===expect;
    }
  }
  window.checkBankAnswer=checkBankAnswer;
  checkPractice=function(event,id){
    event.preventDefault();
    const task=TASKS.find(t=>t.id===id);
    const inp=document.getElementById('answer');
    if(!task||!inp)return;
    if(!inp.value.trim()){showFeedback('answerFeedback',false,'','Сначала введи ответ.');return;}
    const ok=checkBankAnswer(task,inp.value);
    if(ok){progress.completed[id]=true;save();}
    showFeedback('answerFeedback',ok,'Верно! Задача отмечена как выполненная.','Пока неверно. Проверь ответ или открой подсказку.');
  };
  solutionHtml=function(task){
    return `<div class="hint-box"><strong>Правильный ответ:</strong> ${esc(String(task.answer).replace('.',','))}</div>`;
  };
  toggleSolution=function(){
    state.solution=!state.solution;
    document.getElementById('solutionArea').innerHTML=state.solution?solutionHtml(TASKS.find(x=>x.id===state.taskId)):'';
    const btn=document.querySelector('#solutionArea').previousElementSibling.querySelectorAll('button')[1];
    if(btn) btn.textContent=state.solution?'Скрыть ответ':'Показать ответ';
  };
  const oldPracticePage=practicePage;
  practicePage=function(){
    return oldPracticePage().replace(/Посмотреть решение/g,'Показать ответ')
      .replace(/подсказками и разобранными решениями/g,'тремя подсказками и проверкой ответа');
  };
  finishTest=function(event){
    event.preventDefault();
    const test=state.test;let correct=0;
    test.items.forEach((item,i)=>{
      item.value=(document.getElementById('t'+i)?.value||'').trim();
      const task=TASKS.find(t=>t.id===item.id);
      item.correct=Boolean(task&&checkBankAnswer(task,item.value));
      if(item.correct)correct++;
    });
    test.status='finished';test.correct=correct;test.date=new Date().toISOString();
    progress.tests.unshift({date:test.date,grade:test.grade,count:test.items.length,correct});
    progress.tests=progress.tests.slice(0,50);save();go('test');
  };
})();
