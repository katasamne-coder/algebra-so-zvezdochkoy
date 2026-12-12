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
  window.algebraAuth = Object.freeze({ getUser: () => client.auth.getUser(), getSession: () => client.auth.getSession(), getClient: () => client });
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
  function passwordField(parent, title, placeholder) {
    const row=add(parent,'div','algebra-password-field');
    const label=add(row,'label','',title);
    const field=add(label,'input');
    field.type='password'; field.placeholder=placeholder;
    field.required=true;field.minLength=8;field.autocomplete='new-password';
    const toggle=add(row,'button','algebra-auth-action algebra-password-toggle','Показать');
    toggle.type='button';toggle.setAttribute('aria-label','Показать пароль');
    toggle.addEventListener('click',()=>{
      const visible=field.type==='text';
      field.type=visible?'password':'text';
      toggle.textContent=visible?'Показать':'Скрыть';
      toggle.setAttribute('aria-label',visible?'Показать пароль':'Скрыть пароль');
    });
    return field;
  }
  function validNewPassword(value,repeat) {
    if(value.length<8)return 'Пароль должен содержать не менее 8 символов.';
    if(value!==repeat)return 'Пароли не совпадают.';
    return '';
  }
  function tell(message,isError=false) {
    const region=$('algebra-auth-message');
    region.textContent=message;
    region.classList.toggle('error',isError);
    region.hidden=false;
  }
  function hideMessage(){const m=$('algebra-auth-message');m.hidden=true;m.textContent='';}
  let isOpen=false; let signedUser=null; let profile=null; let latestRefresh=0; let recoveryMode=false;
  let selectedRole=null, authMode='login', authResolved=false, guestActive=false, passwordSetupRequired=false;
  // Выбор в интерфейсе НЕ меняет права: проверяем роль только из profiles (RLS).
  function authenticatedRole(){return signedUser && profile && (profile.role==='student'||profile.role==='teacher')?profile.role:(guestActive&&!signedUser?'guest':null);}
  window.AlgebraRoles=Object.freeze({getRole:authenticatedRole, canTeach:()=>authenticatedRole()==='teacher', isGuest:()=>authenticatedRole()==='guest'});
  function navigation(){
    const role=authenticatedRole();
    document.body.dataset.accountRole=role||'guest';
    document.body.classList.toggle('algebra-gate-open',!role);
    document.querySelectorAll('.student-nav').forEach(e=>{e.hidden=role!=='student';});
    document.querySelectorAll('.teacher-nav').forEach(e=>{e.hidden=role!=='teacher';e.style.display=role==='teacher'?'':'none';});
    const teacherIds=['teacherBuilderNav','teacherActivitiesNav'];
    for(const id of teacherIds){const el=$(id);if(el){el.hidden=role!=='teacher';el.style.display=role==='teacher'?'':'none';}}
    const pill=document.querySelector('.topbar-pill');if(pill)pill.textContent=role==='teacher'?'Кабинет учителя':role==='student'?'Кабинет ученика':role==='guest'?'Гостевой режим':'7–9 классы';
    if(passwordSetupRequired){document.body.classList.add('algebra-gate-open');}
    if(role==='guest'){document.querySelectorAll('.student-route').forEach(e=>e.hidden=true);}else{document.querySelectorAll('.student-route').forEach(e=>e.hidden=false);}
  }
  function showGate(){
    navigation();
    if(authenticatedRole() && !passwordSetupRequired && (authenticatedRole()==='guest'||!selectedRole || selectedRole===authenticatedRole())){isOpen=false;backdrop.classList.remove('open');return;}
    isOpen=true;backdrop.classList.add('open');closeBtn.hidden=true;
    if(!recoveryMode){if(passwordSetupRequired)renderFirstPassword();else render();}
  }

  function close(){if(recoveryMode||passwordSetupRequired||!authenticatedRole())return;isOpen=false;$('algebra-auth-overlay').classList.remove('open');$('algebra-auth-button').focus();}
  function open(){isOpen=true;$('algebra-auth-overlay').classList.add('open');closeBtn.hidden=!authenticatedRole()||passwordSetupRequired;hideMessage();if(passwordSetupRequired)renderFirstPassword();else render();}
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

  // Возврат по ссылке восстановления пароля открывает специальную форму.
  function showRecoveryForm(){
    recoveryMode=true;
    isOpen=true;
    $('algebra-auth-overlay').classList.add('open');
    closeBtn.hidden=true;
    const wrap=$('algebra-auth-content'); wrap.replaceChildren(); hideMessage();
    add(wrap,'h3','','Установить новый пароль');
    add(wrap,'p','algebra-auth-small','Придумай новый пароль для своего аккаунта.');
    const form=add(wrap,'form','algebra-auth-form');
    const pass=passwordField(form,'Новый пароль','Не менее 8 символов');
    const repeat=passwordField(form,'Повтори пароль','Повтори новый пароль');
    const save=add(form,'button','algebra-auth-action primary','Сохранить пароль');save.type='submit';
    form.addEventListener('submit',async e=>{
      e.preventDefault(); hideMessage();
      const validation=validNewPassword(pass.value,repeat.value);
      if(validation){tell(validation,true);return;}
      save.disabled=true;
      try{
        const {error}=await client.auth.updateUser({password:pass.value});
        if(error)throw error;
        recoveryMode=false;
        await refresh();showGate();tell('Пароль успешно изменён.');
      }catch(err){tell(readableError(err),true);}finally{save.disabled=false;}
    });
  }
  function readableError(err){
    const message=String(err?.message||'Не удалось выполнить действие. Попробуй ещё раз.');
    if(/invalid login credentials/i.test(message))return 'Неверная почта или пароль. Проверь адрес либо нажми «Забыли пароль?». Убедись, что используешь тот же проект Supabase.';
    if(/email not confirmed/i.test(message))return 'Почта ещё не подтверждена. Открой письмо подтверждения или запроси его повторно.';
    if(/email rate limit exceeded|rate limit/i.test(message))return 'Превышен лимит отправки писем Supabase. Попробуй позже; не нажимай отправку несколько раз подряд.';
    return message;
  }
  function renderForgotPassword(){
    const wrap=$('algebra-auth-content');wrap.replaceChildren();hideMessage();
    add(wrap,'h3','','Восстановление пароля');
    add(wrap,'p','algebra-auth-small','Укажи адрес, использованный при регистрации. Ссылка для смены пароля придёт на почту.');
    const form=add(wrap,'form','algebra-auth-form');
    const email=labelInput(form,selectedRole==='student'?'Логин от учителя или прежняя почта':'Электронная почта',selectedRole==='student'?'text':'email',selectedRole==='student'?'Например, u_123abc4560':'name@example.com');email.autocomplete='username';
    const submit=add(form,'button','algebra-auth-action primary','Отправить ссылку');submit.type='submit';
    button(wrap,'Назад ко входу',()=>{hideMessage();renderAuth('login');});
    form.addEventListener('submit',async e=>{
      e.preventDefault();submit.disabled=true;hideMessage();
      try{
        const {error}=await client.auth.resetPasswordForEmail(email.value.trim(),{
          redirectTo:window.location.origin+window.location.pathname
        });
        if(error)throw error;
        tell('Если этот адрес зарегистрирован, письмо со ссылкой для смены пароля отправлено. Проверь входящие и спам.');
      }catch(err){tell(readableError(err),true);}finally{submit.disabled=false;}
    });
  }
  function renderRoleChooser(){
    selectedRole=null;
    const wrap=$('algebra-auth-content');wrap.replaceChildren();hideMessage();
    add(wrap,'h3','','Кто ты?');
    add(wrap,'p','algebra-auth-small','Выбери, как ты будешь использовать «Алгебру со звёздочкой».');
    const grid=add(wrap,'div','algebra-role-grid');
    for(const [role,title,details] of [
      ['student','Ученик','Мини-уроки, банк задач и тренажёр'],
      ['teacher','Учитель','Классы, авторские задания и контрольные']
    ]){
      const b=button(grid,title,()=>{selectedRole=role;if(role==='student')renderStudentWelcome();else renderAuth('login');},true);
      b.classList.add('algebra-role-choice');
      add(b,'span','algebra-role-details',details);
    }
  }
  function startGuest(){
    if(signedUser){tell('Чтобы открыть гостевой режим, сначала выйди из текущего аккаунта.',true);return;}
    guestActive=true;selectedRole='student';
    window.algebraSetGuestMode?.(true);
    entry.textContent='Гостевой режим';
    showGate();
    if(typeof go==='function')go('home');
  }
  function leaveGuest(){
    guestActive=false;
    window.algebraSetGuestMode?.(false);
    selectedRole='student';authMode='login';
    entry.textContent='Войти';
    showGate();
  }
  function renderStudentWelcome(){
    const wrap=$('algebra-auth-content');wrap.replaceChildren();hideMessage();
    button(wrap,'← Выбрать другую роль',()=>{selectedRole=null;renderRoleChooser();});
    add(wrap,'h3','','Добро пожаловать! ⭐');
    add(wrap,'p','algebra-auth-welcome','Ты можешь без входа проходить мини-уроки, решать задачи и пользоваться тренажёром. Но в гостевом режиме твой прогресс не сохраняется.');
    add(wrap,'p','algebra-auth-welcome','Хочешь сохранять свои результаты и получать контрольные работы? Попроси у учителя математики личный логин и пароль.');
    const actions=add(wrap,'div','algebra-guest-actions');
    button(actions,'Продолжить без входа',startGuest,true);
    button(actions,'Войти в аккаунт',()=>renderAuth('login'));
    add(wrap,'p','algebra-auth-small','Логин выдаёт учитель. Если у тебя уже был аккаунт с почтой, им тоже можно пользоваться.');
  }
  function renderGuestCabinet(){
    const wrap=$('algebra-auth-content');wrap.replaceChildren();hideMessage();
    add(wrap,'h3','','Гостевой режим');
    add(wrap,'p','algebra-auth-welcome','Мини-уроки, банк задач и тренажёр доступны без входа. Прогресс этой сессии не сохраняется.');
    button(wrap,'Войти в аккаунт',leaveGuest,true);
    button(wrap,'Вернуться к выбору роли',()=>{guestActive=false;window.algebraSetGuestMode?.(false);selectedRole=null;showGate();});
    button(wrap,'Продолжить как гость',()=>{isOpen=false;backdrop.classList.remove('open');},false);
  }
  function renderAuth(mode='login') {
    if(!selectedRole){renderRoleChooser();return;}
    if(selectedRole==='student')mode='login';
    authMode=mode;
    const wrap=$('algebra-auth-content');wrap.replaceChildren();
    const back=button(wrap,'← Выбрать другую роль',()=>{selectedRole=null;renderRoleChooser();});
    back.classList.add('algebra-role-back');
    add(wrap,'h3','',selectedRole==='teacher'?'Вход для учителя':'Вход для ученика');
    const tabs=add(wrap,'div','algebra-auth-tabs');
    for (const [key,label] of (selectedRole==='teacher'?[['login','Вход'],['register','Регистрация']]:[['login','Вход']])) {
      const tab=add(tabs,'button','',label);tab.type='button';tab.setAttribute('aria-selected',String(mode===key));
      tab.addEventListener('click',()=>{hideMessage();renderAuth(key);});
    }
    const form=add(wrap,'form','algebra-auth-form');
    const name=mode==='register'?labelInput(form,'Как к тебе обращаться','text','Имя или псевдоним'):null;
    const email=labelInput(form,selectedRole==='student'?'Логин от учителя или прежняя почта':'Электронная почта',selectedRole==='student'?'text':'email',selectedRole==='student'?'Например, u_123abc4560':'name@example.com');email.autocomplete='username';
    const password=labelInput(form,'Пароль','password','Не менее 8 символов');password.autocomplete=mode==='register'?'new-password':'current-password';
    const submit=add(form,'button','algebra-auth-action primary',mode==='register'?'Зарегистрироваться':'Войти');submit.type='submit';
    add(form,'p','algebra-auth-small',mode==='register'?(selectedRole==='teacher'?'После регистрации администратор должен подтвердить роль учителя. До подтверждения доступ к кабинету учителя не откроется.':'После регистрации подтверди адрес почты из письма.'):selectedRole==='student'?'Для входа нужен логин и временный пароль, выданные учителем. Ученики со старым аккаунтом могут входить по почте.':'Войди с подтверждённым адресом электронной почты.');
    if(mode==='login' && selectedRole==='teacher')button(wrap,'Забыли пароль?',renderForgotPassword);
    if(mode==='login' && selectedRole==='student')add(wrap,'p','algebra-auth-small','Если забыт пароль ученического аккаунта, попроси учителя выдать новый временный пароль.');
    form.addEventListener('submit',async e=>{
      e.preventDefault();submit.disabled=true;hideMessage();
      try {
        if(mode==='register') {
          const displayName=(name.value||'').trim();
          if(displayName.length<1||displayName.length>100)throw Error('Имя должно содержать от 1 до 100 символов.');
          const {data,error}=await client.auth.signUp({email:email.value.trim(),password:password.value,options:{data:{display_name:displayName},emailRedirectTo:window.location.origin+window.location.pathname}});
          if(error)throw error;
          if(data.session){await refresh();showGate();}
          else tell('Регистрация отправлена. Проверь почту и перейди по ссылке подтверждения, затем войди.');
        } else {
          const identifier=email.value.trim().toLowerCase();
          if(selectedRole==='student' && !identifier.includes('@') && !/^[a-z][a-z0-9_]{5,31}$/.test(identifier))throw Error('Проверь логин: используются латинские буквы, цифры и подчёркивание.');
          const actualEmail=selectedRole==='student' && !identifier.includes('@')?identifier+'@students.invalid':identifier;
          const {error}=await client.auth.signInWithPassword({email:actualEmail,password:password.value});
          if(error)throw error;
          await refresh();showGate();
        }
      } catch(err){tell(readableError(err),true);}
      finally{submit.disabled=false;}
    });
  }
  function renderFirstPassword(){
    const wrap=$('algebra-auth-content');wrap.replaceChildren();hideMessage();
    add(wrap,'h3','','Первый вход: смена пароля');
    add(wrap,'p','algebra-auth-small','Учитель выдал тебе временный пароль. Придумай свой новый пароль (не менее 12 символов). До смены пароля учебные разделы закрыты.');
    const form=add(wrap,'form','algebra-auth-form');
    const pass=passwordField(form,'Новый пароль','Не менее 12 символов');pass.minLength=12;
    const repeat=passwordField(form,'Повтори новый пароль','Повтори пароль');repeat.minLength=12;
    const save=add(form,'button','algebra-auth-action primary','Сохранить новый пароль');save.type='submit';
    form.addEventListener('submit',async e=>{
      e.preventDefault();
      if(pass.value.length<12 || pass.value!==repeat.value){tell('Пароль должен содержать не менее 12 символов, оба поля должны совпадать.',true);return;}
      save.disabled=true;
      try{
        const {data,error}=await client.functions.invoke('algebra-students',{body:{action:'change_password',password:pass.value}});
        if(error||data?.error)throw Error(data?.error||error?.message||'Ошибка сохранения пароля');
        passwordSetupRequired=false;pass.value='';repeat.value='';await refresh();
        if(!passwordSetupRequired){showGate();tell('Новый пароль сохранён!');}
      }catch(err){tell(err.message||'Не удалось сменить пароль.',true);}finally{save.disabled=false;}
    });
    button(wrap,'Выйти из аккаунта',async()=>{await client.auth.signOut();passwordSetupRequired=false;signedUser=null;profile=null;selectedRole=null;showGate();});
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
      let p=null; let profileError=null;
      if(user){try{p=await loadProfile(user);}catch(e){profileError=e;}}
      let needsPassword=false;
      if(user && p?.role==='student'){
        try{const {data:status,error:statusErr}=await client.functions.invoke('algebra-students',{body:{action:'status'}});if(statusErr)throw statusErr;needsPassword=Boolean(status?.mustChangePassword);}
        catch(e){console.warn('Не удалось проверить статус первого входа',e);if(user.email?.endsWith('@students.invalid')){needsPassword=true;profileError=Error('Не удалось проверить смену временного пароля. Проверьте функцию algebra-students.');}}
      }
      if(requestId!==latestRefresh)return;
      signedUser=user;profile=p;authResolved=true;passwordSetupRequired=needsPassword;
      if(user && p?.role==='student' && !needsPassword)window.AlgebraLearningProgress?.hydrate();
      entry.textContent=user?(p?.display_name || 'Кабинет'):(guestActive?'Гостевой режим':'Войти');
      // Роль выбирается до входа, но подтверждается только профилем из базы.
      if(user && passwordSetupRequired){showGate();}
      else if(user && p && selectedRole && p.role!==selectedRole){
        showGate();
        tell('Этот аккаунт имеет роль «'+(p.role==='teacher'?'учитель':'ученик')+'». Выбери соответствующую роль. Если ты учитель, попроси администратора назначить права учителя.',true);
      } else if(!recoveryMode){showGate();}
      if(profileError)tell('Вход выполнен, но профиль не загрузился: '+readableError(profileError),true);
      else if(user&&!p)tell('Профиль пользователя не найден. Проверь создание записи в таблице profiles.',true);
    } catch(err){if(requestId===latestRefresh){authResolved=true;showGate();tell('Не удалось загрузить профиль: '+(err.message||'неизвестная ошибка'),true);}}
  }
  function render(){
    if(passwordSetupRequired){renderFirstPassword();return;}
    if(!signedUser){if(guestActive){renderGuestCabinet();return;}if(!selectedRole)renderRoleChooser();else if(selectedRole==='student' && !authResolved)renderStudentWelcome();else renderAuth(authMode);return;}
    if(!profile){if(!selectedRole)renderRoleChooser();else renderAuth(authMode);return;}
    if(selectedRole && profile.role!==selectedRole){
      const wrap=$('algebra-auth-content');wrap.replaceChildren();
      add(wrap,'h3','','Для этого аккаунта назначена другая роль');
      add(wrap,'p','algebra-auth-small',`В Supabase этот аккаунт зарегистрирован как «${profile.role==='teacher'?'учитель':'ученик'}». Выбор на первом экране не меняет права.`);
      button(wrap,profile.role==='teacher'?'Продолжить как учитель':'Продолжить как ученик',()=>{selectedRole=profile.role;showGate();},true);
      button(wrap,'Выйти и выбрать другой аккаунт',async()=>{
        const {error}=await client.auth.signOut();if(error){tell(readableError(error),true);return;}
        signedUser=null;profile=null;selectedRole=null;showGate();
      });
      return;
    }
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
    // RPC возвращает названия только тех классов, куда вступил текущий ученик.
    const {data,error}=await client.rpc('algebra_my_classes');
    if(error){
      add(where,'p','algebra-auth-small',
        'Не удалось загрузить названия классов. Выполни SQL-файл НАСТРОЙКА_НАЗВАНИЙ_КЛАССОВ_v24.sql в Supabase, затем обнови страницу.');
      console.warn('algebra_my_classes:',error.message);
      return;
    }
    if(!data?.length){add(where,'p','algebra-auth-small','Ты пока не присоединилась ни к одному классу.');return;}
    const list=add(where,'ul','algebra-auth-list');
    for(const c of data){
      const label=String(c.title||'Класс без названия');
      const grade=c.grade?` (${c.grade} класс)` : '';
      add(list,'li','','Класс: '+label+grade);
    }
  }
  function renderCabinet(){
    const wrap=$('algebra-auth-content');wrap.replaceChildren();
    add(wrap,'p','',`Привет, ${profile?.display_name || signedUser.email || 'участник'}!`);
    add(wrap,'p','algebra-auth-small',profile?.role==='teacher'?'Роль: учитель':`Роль: ученик${signedUser.email?.endsWith('@students.invalid')?' · вход по логину':' · почта: '+(signedUser.email||'не указана')}`);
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
      add(classes,'p','algebra-auth-small','Роль учителя назначается администратором. Пробные контрольные учителя работают на этом устройстве. Прогресс класса и результаты учеников находятся в разделе «Классы». Назначение контрольных и проверка ответов — в разделе «Контрольные и соревнования».');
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

    }
    const security=add(wrap,'section','algebra-auth-section');
    add(security,'h3','','Безопасность аккаунта');
    add(security,'p','algebra-auth-small','Если ты уже вошла в аккаунт, можешь задать новый пароль без письма.');
    const securityButton=button(security,'Изменить пароль',()=>{
      securityButton.hidden=true;
      const form=add(security,'form','algebra-auth-form algebra-password-change-form');
      const pass=passwordField(form,'Новый пароль','Не менее 8 символов');
      const repeat=passwordField(form,'Повтори новый пароль','Повтори пароль');
      const actions=add(form,'div','algebra-auth-row');
      const save=add(actions,'button','algebra-auth-action primary','Сохранить новый пароль');save.type='submit';
      button(actions,'Отмена',()=>{form.remove();securityButton.hidden=false;});
      form.addEventListener('submit',async e=>{
        e.preventDefault();hideMessage();
        const validation=validNewPassword(pass.value,repeat.value);
        if(validation){tell(validation,true);return;}
        save.disabled=true;
        try{
          const {error}=await client.auth.updateUser({password:pass.value});
          if(error)throw error;
          pass.value='';repeat.value='';form.remove();securityButton.hidden=false;
          tell('Пароль изменён. При следующем входе используй новый пароль.');
        }catch(err){
          const message=readableError(err);
          tell(/reauth|nonce|secure password|recent login/i.test(message)?
            'Supabase запросил дополнительное подтверждение личности. Выйди и войди снова или воспользуйся восстановлением пароля по почте.':message,true);
        }finally{save.disabled=false;}
      });
    });
    const section=add(wrap,'div','algebra-auth-section');
    button(section,'Выйти из аккаунта',async()=>{
      const {error}=await client.auth.signOut();if(error){tell(error.message,true);return;}
      signedUser=null;profile=null;selectedRole=null;entry.textContent='Войти';showGate();tell('Ты вышла из аккаунта.');
    });
  }
  // События авторизации могут происходить при подтверждении почты и восстановлении сеанса.
  client.auth.onAuthStateChange((event)=>{
    if(event==='PASSWORD_RECOVERY'){
      // Не теряем форму при последующих событиях SIGNED_IN/TOKEN_REFRESHED.
      setTimeout(showRecoveryForm,0);
      return;
    }
    setTimeout(()=>{refresh();},0);
  });
  // При ошибочной или просроченной ссылке от Supabase показываем понятное сообщение.
  const urlHash=new URLSearchParams(location.hash.replace(/^#/,''));
  const urlSearch=new URLSearchParams(location.search);
  const redirectError=urlHash.get('error_description')||urlSearch.get('error_description');
  if(redirectError){
    isOpen=true;backdrop.classList.add('open');renderAuth('login');
    tell('Ссылка подтверждения или восстановления не сработала: '+redirectError.replace(/\+/g,' '),true);
  }
  document.body.classList.add('algebra-gate-open');
  showGate();
  refresh();
})();
