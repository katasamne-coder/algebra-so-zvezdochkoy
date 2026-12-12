(()=>{
 'use strict';
 const api=()=>window.algebraAuth?.getClient?.();
 const signed=()=>window.AlgebraRoles?.getRole?.()==='student' && !window.algebraGuestMode;
 let userId=null;
 async function record(activityType,activityKey,grade,score,total){
  if(!signed()||!['lesson','bank','trainer'].includes(activityType))return;
  try{
   const db=api();if(!db)return;
   const {data:{user}}=await db.auth.getUser();if(!user)return;
   if(!Number.isInteger(grade)||grade<7||grade>9)return;
   if(!Number.isInteger(score)||!Number.isInteger(total)||total<1||score>total)return;
   const {error}=await db.from('algebra_learning_progress').upsert({
    student_id:user.id,activity_type:activityType,activity_key:String(activityKey).slice(0,100),grade,score,total,updated_at:new Date().toISOString()
   },{onConflict:'student_id,activity_type,activity_key'});
   if(error)throw error;
  }catch(e){console.warn('Прогресс пока не передан в Supabase:',e.message||e);}
 }
 async function hydrate(){
  if(!signed())return;
  try{
   const db=api();const {data:{user}}=await db.auth.getUser();if(!user)return;
   const {data,error}=await db.from('algebra_learning_progress').select('activity_type,activity_key,grade,score,total').eq('student_id',user.id);
   if(error)throw error;
   if(!signed())return;
   if(userId!==user.id){userId=user.id;window.algebraResetStudentLocalProgress?.(user.id);}
   const keys=(data||[]).filter(x=>x.activity_type==='bank'&&x.score===x.total).map(x=>x.activity_key);
   window.algebraReceiveSyncedBank?.(keys);
   // В прошлых версиях задачи 8 и 9 классов сохранялись только в браузере.
   // После привязки локальных данных к текущему аккаунту перенесём их в Supabase.
   const serverKeys=new Set(keys);
   const local=window.algebraGetLocalCompletedTasks?.()||[];
   for(const item of local){
     if(!serverKeys.has(item.id))await record('bank',item.id,item.grade,1,1);
   }
   const trainer={};(data||[]).filter(x=>x.activity_type==='trainer').forEach(x=>{trainer[x.activity_key]={best:x.score,total:x.total,date:new Date().toISOString()};});
   window.algebraReceiveSyncedTrainer?.(trainer);
  }catch(e){console.warn('Прогресс не удалось восстановить:',e.message||e);}
 }
 window.AlgebraLearningProgress={record,hydrate};
})();
