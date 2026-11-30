(() => {
  'use strict';
  const settings = window.ALGEBRA_SUPABASE_CONFIG;
  const sdk = window.supabase;
  if (!settings || !sdk || typeof sdk.createClient !== 'function') {
    console.error('Алгебра: не удалось загрузить библиотеку Supabase или параметры подключения.');
    return;
  }
  const client = sdk.createClient(settings.url, settings.publishableKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
  });
  // Только вспомогательный клиент; никаких прав администратора в браузере.
  window.algebraAuth = Object.freeze({ getUser: () => client.auth.getUser(), getSession: () => client.auth.getSession() });
  const $ = (id) => document.getElementById(id);
  const elt = (tag, cls, value) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (value !== undefined) e.textContent = String(value);
    return e;
  };
  const add = (parent, tag, cls, value) => {
    const e = elt(tag, cls, value);
    parent.append(e);
    return e;
  };
  const button = (parent, title, action, primary=false) => {
    const b = add(parent,'button','algebra-auth-action' + (primary ? ' primary' : ''),title);
    b.type = 'button'; b.addEventListener('click',action); return b;
  };
  const labelInput = (parent, title, type, placeholder, required=true) => {
    const label=add(parent,'label','',title);
    const i=add(label,'input'); i.type=type; i.placeholder=placeholder;
    i.required=required; if(type==='password') i.minLength=8;
    return i;
  };
  function tell(message,isError=false) {
    const region=$('algebra-auth-message');
    region.textContent=message;
    region.classList.toggle('error',isError);
    region.hidden=false;
  }
  function hideMessage(){const m=$('algebra-auth-message');m.hidden=true;m.textContent='';}
  let isOpen=false; let signedUser=null; let profile=null; let latestRefresh=0;
  function close(){isOpen=false;$('algebra-auth-overlay').classList.remove('open');$('algebra-auth-button').focus();}
  function open(){isOpen=true;$('algebra-auth-overlay').classList.add('open');hideMessage();render();}
  const topbar=document.querySelector('.topbar') || document.querySelector('header') || document.body;
  const entry=add(topbar,'button');entry.id='algebra-auth-button';entry.type='button';entry.textContent='Войти';entry.addEventListener('click',open);
  const backdrop=add(document.body,'div');backdrop.id='algebra-auth-overlay';backdrop.setAttribute('role','presentation');
  const panel=add(backdrop,'section','algebra-auth-panel');panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');panel.setAttribute('aria-label','Личный кабинет');
  const head=add(panel,'div','algebra-auth-head');add(head,'h2','','Алгебра со звёздочкой');
  const closeBtn=add(head,'button','algebra-auth-close','×');closeBtn.type='button';closeBtn.setAttribute('aria-label','Закрыть');closeBtn.addEventListener('click',close);
  const content=add(panel,'div');content.id='algebra-auth-content';
  const notice=add(panel,'div','algebra-auth-message');notice.id='algebra-auth-message';notice.setAttribute('role','status');notice.hidden=true;
  backdrop.addEventListener('click',e=>{if(e.target===backdrop)close();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&isOpen)close();});

  function renderAuth(mode='login') {
    const wrap=$('algebra-auth-content');wrap.replaceChildren();
    const tabs=add(wrap,'div','algebra-auth-tabs');
    for (const [key,label] of [['login','Вход'],['register','Регистрация']]) {
      const tab=add(tabs,'button','',label);tab.type='button';tab.setAttribute('aria-selected',String(mode===key));
      tab.addEventListener('click',()=>{hideMessage();renderAuth(key);});
    }
    const form=add(wrap,'form','algebra-auth-form');
    const name=mode==='register'?labelInput(form,'Как к тебе обращаться','text','Имя или псевдоним'):null;
    const email=labelInput(form,'Электронная почта','email','name@example.com');email.autocomplete='email';
    const password=labelInput(form,'Пароль','password','Не менее 8 символов');password.autocomplete=mode==='register'?'new-password':'current-password';
    const submit=add(form,'button','algebra-auth-action primary',mode==='register'?'Зарегистрироваться':'Войти');submit.type='submit';
    add(form,'p','algebra-auth-small',mode==='register'?'Новый профиль создаётся с ролью ученика. Права учителя выдаёт только администратор. После регистрации проверь письмо для подтверждения адреса.':'Войти можно с подтверждённым адресом электронной почты.');
    form.addEventListener('submit',async e=>{
      e.preventDefault();submit.disabled=true;hideMessage();
      try {
        if(mode==='register') {
          const displayName=(name.value||'').trim();
          if(displayName.length<1||displayName.length>100)throw Error('Имя должно содержать от 1 до 100 символов.');
          const {data,error}=await client.auth.signUp({email:email.value.trim(),password:password.value,options:{data:{display_name:displayName},emailRedirectTo:window.location.origin+window.location.pathname}});
          if(error)throw error;
          if(data.session)await refresh();
          else tell('Регистрация отправлена. Проверь почту и перейди по ссылке подтверждения, затем войди.');
        } else {
          const {error}=await client.auth.signInWithPassword({email:email.value.trim(),password:password.value});
          if(error)throw error;
          await refresh();
        }
      } catch(err){tell(err.message||'Ошибка подключения. Попробуй ещё раз.',true);}
      finally{submit.disabled=false;}
    });
  }
  async function loadProfile(user){
    const {data,error}=await client.from('profiles').select('id,display_name,role').eq('id',user.id).maybeSingle();
    if(error)throw error;
    return data;
  }
  async function refresh(){
    const requestId=++latestRefresh;
    try{
      const {data,error}=await client.auth.getUser();if(error)throw error;
      const user=data.user;
      let p=user?await loadProfile(user):null;
      if(requestId!==latestRefresh)return;
      signedUser=user;profile=p;
      entry.textContent=user?(p?.display_name || 'Кабинет'):'Войти';
      if(isOpen)render();
    } catch(err){if(requestId===latestRefresh&&isOpen)tell('Не удалось загрузить профиль: '+(err.message||'неизвестная ошибка'),true);}
  }
  function render(){
    if(!signedUser){renderAuth();return;}
    renderCabinet();
  }
  function displayClass(parent,cls){
    const li=add(parent,'li','',cls.title || cls.id);
    if(cls.invite_code){add(li,'span','algebra-auth-tag','Код: '+cls.invite_code);}
  }
  async function teacherClasses(where){
    const {data,error}=await client.from('classes').select('id,title,grade,invite_code').order('created_at',{ascending:false});
    if(error){add(where,'p','algebra-auth-small','Не удалось получить классы: '+error.message);return;}
    if(!data.length){add(where,'p','algebra-auth-small','Пока нет классов.');return;}
    const list=add(where,'ul','algebra-auth-list');
    for(const cls of data){
      displayClass(list,cls);
      const view=button(list,'Ученики: '+cls.title,async()=>{
        view.disabled=true;
        try{
          const {data:roster,error:err}=await client.rpc('algebra_class_roster',{p_class_id:cls.id});
          if(err)throw err;
          const old=$('algebra-roster-output');if(old)old.remove();
          const panel=add(where,'div','algebra-auth-message');panel.id='algebra-roster-output';
          panel.textContent=roster?.length?roster.map(x=>x.display_name).join(', '):'Пока никто не вступил.';
        }catch(e){tell(e.message,true);}finally{view.disabled=false;}
      });
    }
  }
  async function studentClasses(where){
    const {data,error}=await client.from('class_members').select('class_id,joined_at').order('joined_at',{ascending:false});
    if(error){add(where,'p','algebra-auth-small','Не удалось получить участие: '+error.message);return;}
    if(!data.length){add(where,'p','algebra-auth-small','Ты пока не присоединилась ни к одному классу.');return;}
    const list=add(where,'ul','algebra-auth-list');
    for(const c of data)add(list,'li','','Класс: '+c.class_id+' (код и название можно уточнить у учителя)');
  }
  function renderCabinet(){
    const wrap=$('algebra-auth-content');wrap.replaceChildren();
    add(wrap,'p','',`Привет, ${profile?.display_name || signedUser.email || 'участник'}!`);
    add(wrap,'p','algebra-auth-small',`Почта: ${signedUser.email || 'не указана'} · Роль: ${profile?.role==='teacher'?'учитель':'ученик'}`);
    if(!profile){add(wrap,'p','algebra-auth-message','Профиль не найден. Проверь, что первый SQL-скрипт применён и работает триггер регистрации.');}
    if(profile?.role==='teacher'){
      const classes=add(wrap,'div','algebra-auth-section');add(classes,'h3','','Мои классы');
      const form=add(classes,'form','algebra-auth-form');
      const title=labelInput(form,'Название класса','text','Например, 9А');
      const grade=labelInput(form,'Класс (7–11)','number','9');grade.min=7;grade.max=11;
      const save=add(form,'button','algebra-auth-action primary','Создать класс');save.type='submit';
      form.addEventListener('submit',async e=>{
        e.preventDefault();save.disabled=true;
        try{
          const name=title.value.trim();if(!name||name.length>100)throw Error('Введите название класса до 100 символов.');
          const n=grade.value?Number(grade.value):null;if(n!==null&&(!Number.isInteger(n)||n<7||n>11))throw Error('Класс должен быть от 7 до 11.');
          const {error}=await client.from('classes').insert({teacher_id:signedUser.id,title:name,grade:n});
          if(error)throw error;tell('Класс создан. Код приглашения появится в списке.');renderCabinet();
        }catch(err){tell(err.message,true);}finally{save.disabled=false;}
      });
      const list=add(classes,'div');teacherClasses(list);
      add(classes,'p','algebra-auth-small','Роль учителя назначается администратором. Разделы авторских заданий и контрольных пока остаются отдельными локальными демонстрациями — не используйте их для настоящих проверочных работ.');
    }else if(profile?.role==='student'){
      const classes=add(wrap,'div','algebra-auth-section');add(classes,'h3','','Вступить в класс');
      const form=add(classes,'form','algebra-auth-row');const code=add(form,'input');code.placeholder='Код от учителя';code.required=true;code.maxLength=40;
      const join=add(form,'button','algebra-auth-action primary','Вступить');join.type='submit';
      form.addEventListener('submit',async e=>{
        e.preventDefault();join.disabled=true;
        try{
          const {error}=await client.rpc('algebra_join_class',{p_invite_code:code.value.trim()});if(error)throw error;
          tell('Ты присоединилась к классу!');renderCabinet();
        }catch(err){tell(err.message,true);}finally{join.disabled=false;}
      });
      const list=add(classes,'div');studentClasses(list);
      add(classes,'p','algebra-auth-small','Уроки и банк заданий доступны и без входа. Прогресс пока сохраняется только в браузере, синхронизацию добавим отдельно.');
    }
    const section=add(wrap,'div','algebra-auth-section');
    button(section,'Выйти из аккаунта',async()=>{
      const {error}=await client.auth.signOut();if(error){tell(error.message,true);return;}
      signedUser=null;profile=null;entry.textContent='Войти';renderAuth();tell('Ты вышла из аккаунта.');
    });
  }
  // События авторизации могут происходить при подтверждении почты и восстановлении сеанса.
  client.auth.onAuthStateChange(()=>{setTimeout(()=>{refresh();},0);});
  refresh();
})();
