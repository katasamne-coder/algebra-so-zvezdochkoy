/* «Алгебра со звёздочкой»: единая запись правильно решённых задач 7–9 классов. */
(()=>{
 'use strict';
 const original=window.checkPractice;
 if(typeof original!=='function')return;
 window.checkPractice=function(event,id){
  const task=TASKS.find(t=>String(t.id)===String(id));
  const wasDone=Boolean(progress.completed[id]);
  const result=original.apply(this,arguments);
  if(task && !wasDone && progress.completed[id]){
   window.AlgebraLearningProgress?.record('bank',String(id),Number(task.grade),1,1);
  }
  return result;
 };
})();
