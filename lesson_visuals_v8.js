/* Девять исследовательских моделей. Подключается после visualization_full.js.
 * Визуализация уроков остаётся скрытой до завершения вопросов.
 */
(function(){
 'use strict';
 if (!window.AlgebraViz) return;
 const api=window.AlgebraViz;
 const num=(n,d=2)=>Number(n).toLocaleString('ru-RU',{maximumFractionDigits:d});
 const chip=(content,small)=>`<div class="lv-chip"><strong>${content}</strong>${small?`<span>${small}</span>`:''}</div>`;
 const pair=(a,b)=>`<div class="lv-pair">${chip(a,'до')}${chip('⇄','перестановка')}${chip(b,'после')}</div>`;
 const formula=(s)=>`<div class="lv-formula">${s}</div>`;
 const note=(s)=>`<p class="lv-note">${s}</p>`;
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function plot({xmin=-5,xmax=5,ymin=-5,ymax=5,curves=[],dots=[],lines=[],vlines=[],hline=null,labels=[]}){
  const W=600,H=310,L=44,R=20,T=14,B=35,w=W-L-R,h=H-T-B;
  const X=x=>L+(x-xmin)/(xmax-xmin)*w,Y=y=>T+(ymax-y)/(ymax-ymin)*h;
  let body=`<svg class="lv-graph" viewBox="0 0 ${W} ${H}" role="img" aria-label="Интерактивный математический график"><defs><clipPath id="lv-clip"><rect x="${L}" y="${T}" width="${w}" height="${h}"/></clipPath></defs>`;
  for(let x=Math.ceil(xmin);x<=xmax;x++){body+=`<line x1="${X(x)}" x2="${X(x)}" y1="${T}" y2="${H-B}" class="lv-grid"/>`;if(x%2===0)body+=`<text x="${X(x)}" y="${H-12}" class="lv-tick" text-anchor="middle">${x}</text>`}
  for(let y=Math.ceil(ymin);y<=ymax;y++){body+=`<line x1="${L}" x2="${W-R}" y1="${Y(y)}" y2="${Y(y)}" class="lv-grid"/>`;if(y%2===0)body+=`<text x="${L-8}" y="${Y(y)+4}" class="lv-tick" text-anchor="end">${y}</text>`}
  if(xmin<=0&&xmax>=0)body+=`<line x1="${X(0)}" x2="${X(0)}" y1="${T}" y2="${H-B}" class="lv-axis"/>`;
  if(ymin<=0&&ymax>=0)body+=`<line x1="${L}" x2="${W-R}" y1="${Y(0)}" y2="${Y(0)}" class="lv-axis"/>`;
  body+='<g clip-path="url(#lv-clip)">';
  curves.forEach((c,i)=>{const a=[];const N=400;for(let j=0;j<=N;j++){const x=xmin+(xmax-xmin)*j/N,y=c.f(x);if(!Number.isFinite(y)||y<ymin-50||y>ymax+50){a.push(null)}else a.push([X(x),Y(y)])}let d='',on=false;for(const p of a){if(!p){on=false;continue}d+=`${on?'L':'M'}${p[0].toFixed(2)},${p[1].toFixed(2)} `;on=true}body+=`<path d="${d}" class="lv-curve lv-curve-${i%3}"/>`});
  lines.forEach(l=>body+=`<line x1="${X(l.x1)}" y1="${Y(l.y1)}" x2="${X(l.x2)}" y2="${Y(l.y2)}" class="lv-line"/>`);
  vlines.forEach(x=>body+=`<line x1="${X(x)}" y1="${T}" x2="${X(x)}" y2="${H-B}" class="lv-guide"/>`);
  if(hline!==null)body+=`<line x1="${L}" y1="${Y(hline)}" x2="${W-R}" y2="${Y(hline)}" class="lv-guide"/>`;
  dots.forEach(p=>{body+=`<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="5.5" class="lv-dot"/>`});
  body+='</g>';
  labels.forEach(p=>body+=`<text x="${X(p.x)+6}" y="${Y(p.y)-9}" class="lv-label">${esc(p.text)}</text>`);
  body+='</svg>';return body;
 }
 function render(id,v){
  switch(id){
   case 'L1':{
    const n=Math.max(10,Math.min(99,Math.round(v))),a=Math.floor(n/10),b=n%10,back=b*10+a,s=a+b;
    return `<div class="lv-title">Десятки и единицы</div><div class="lv-digits"><div class="lv-digit"><b>${a}</b><small>десятки</small></div><div class="lv-digit"><b>${b}</b><small>единицы</small></div><div class="lv-swap">⇄</div><div class="lv-digit"><b>${b}</b><small>десятки</small></div><div class="lv-digit"><b>${a}</b><small>единицы</small></div></div>${pair(`${n} = 10·${a}+${b}`,`${back} = 10·${b}+${a}`)}<div class="lv-pair">${chip(s,'сумма цифр')}${chip(s?`${Math.floor(n/s)} (ост. ${n%s})`:'—','деление исходного')}${chip(s?`${Math.floor(back/s)} (ост. ${back%s})`:'—','деление перевёрнутого')}</div>${note(n===47?'Число 47 удовлетворяет обоим условиям задачи.':'Поменяй цифры и проверь оба деления. Перевёрнутая запись может начинаться с нуля.')}`;
   }
   case 'L2':{
    const x=Math.round(v);return `<div class="lv-title">Три соседних числа</div><div class="lv-numberline">${chip(x-1,'x − 1')}${chip(x,'x')}${chip(x+1,'x + 1')}</div>${formula(`<span class="lv-frac"><span>(${x+1})³ − (${x-1})³ − 2</span><span>(${x+1})·(${x-1}) + 1</span></span> = <strong>6</strong>`)}<div class="lv-pair">${chip(`6·${x}²`,'числитель')}${chip(`${x}²`,'знаменатель')}${chip('6','частное')}</div>${note('Меняй центральное число: соседние числа будут другими, но после сокращения результат останется равен 6 (при x ≠ 0).')}`;
   }
   case 'L3':{
    const x=v,y=x*x-6*x+11;return `${formula('x² − 6x + 11 = (x − 3)² + 2')}${plot({xmin:-1,xmax:7,ymin:0,ymax:19,curves:[{f:t=>(t-3)**2+2}],dots:[{x:3,y:2},{x,y}],vlines:[3],labels:[{x:3,y:2,text:'минимум (3; 2)'},{x,y,text:`(${num(x)}; ${num(y)})`}]})}<div class="lv-pair">${chip(num(x),'выбранное x')}${chip(num(y),'значение выражения')}${chip('2','наименьшее значение')}</div>${note('Вершина параболы находится в точке (3; 2). Квадрат (x − 3)² не бывает отрицательным.')}`;
   }
   case 'L4':{
    const s=v,p=3,k=s**3-3*p*s;return `<div class="lv-title">Корни можно не вычислять</div><div class="lv-pair">${chip(num(s),'x₁ + x₂')}${chip('3','x₁ · x₂')}</div>${formula('x₁³ + x₂³ = (x₁ + x₂)³ − 3x₁x₂(x₁ + x₂)')}${formula(`${num(s)}³ − 3·3·${num(s)} = <strong>${num(k)}</strong>`)}<svg class="lv-illustration" viewBox="0 0 540 125" role="img" aria-label="Два корня и карточки суммы и произведения"><rect x="15" y="15" width="145" height="70" rx="12" fill="#d5e9ff"/><rect x="200" y="15" width="145" height="70" rx="12" fill="#e4dcff"/><rect x="385" y="15" width="140" height="70" rx="12" fill="#d9efe5"/><g fill="#26384e" font-size="19" text-anchor="middle"><text x="87" y="55">x₁ + x₂</text><text x="272" y="55">x₁ · x₂</text><text x="455" y="55">x₁³ + x₂³</text></g><path d="M160 50 H200 M345 50 H385" stroke="#7c88a0" stroke-width="3" stroke-dasharray="5 5"/></svg>${note('Исходное уравнение имеет сумму корней 7 и произведение 3. Поэтому в условии урока ответ 280.')}`;
   }
   case 'L5':{
    const t=Math.round(v),base=t*t+3,coef=2*t;return `<div class="lv-title">Геометрическая модель квадрата суммы</div><svg class="lv-illustration" viewBox="0 0 480 260" role="img" aria-label="Квадрат суммы разбит на четыре части"><rect x="80" y="22" width="160" height="160" fill="#cfe6ff"/><rect x="240" y="22" width="100" height="160" fill="#dcd0ff"/><rect x="80" y="182" width="160" height="62" fill="#dcd0ff"/><rect x="240" y="182" width="100" height="62" fill="#d2efe0"/><path d="M80 22H340V244H80Z M240 22V244 M80 182H340" stroke="#8092a7" stroke-width="2" fill="none"/><g fill="#27384b" font-size="21" text-anchor="middle"><text x="160" y="112">t²</text><text x="290" y="109">t√3</text><text x="160" y="218">t√3</text><text x="290" y="220">3</text></g><text x="175" y="14" text-anchor="middle" font-size="14" fill="#5a6079">t</text><text x="291" y="14" text-anchor="middle" font-size="14" fill="#5a6079">√3</text></svg>${formula(`(${t} + √3)² = ${t*t} + ${coef}√3 + 3 = ${base} + ${coef}√3`)}${note(t===2?'При t = 2 получается 7 + 4√3 — именно выражение из урока.':'Измени t и сравни структуру квадрата суммы. Площади прямоугольников объясняют слагаемые.')}`;
   }
   case 'L6':{
    const a=Number(v),y=a+1/a;return `${formula(`a + 1/a = <strong>${num(y,3)}</strong> при a = ${num(a)}`)}${plot({xmin:0,xmax:5,ymin:0,ymax:7,curves:[{f:x=>x>0?x+1/x:NaN}],dots:[{x:a,y},{x:1,y:2}],hline:2,labels:[{x:1,y:2,text:'(1; 2)'}]})}<div class="lv-pair">${chip(num(((a-1)**2)/a,3),'(a − 1)² / a')}${chip('2','нижняя граница')}</div>${note('График подтверждает вывод, но доказательство опирается на неотрицательность квадрата и положительность a.')}`;
   }
   case 'L7':{
    const a=Number(v),d=4*(a-2)*(a+1),roots=d>=0?[a-Math.sqrt(d)/2,a+Math.sqrt(d)/2]:[],good=roots.length===2&&roots.every(x=>x>1);return `${plot({xmin:-2,xmax:7,ymin:-7,ymax:12,curves:[{f:x=>x*x-2*a*x+a+2}],vlines:[1],dots:roots.map(x=>({x,y:0})),labels:[{x:1,y:7,text:'граница x = 1'}]})}<div class="lv-pair">${chip(num(a),'параметр a')}${chip(roots.length?roots.map(x=>num(x,3)).join(' и '):'нет','действительные корни')}${chip(good?'Да':'Нет','оба корня > 1')}</div>${note('Оба корня строго правее 1 при 2 ≤ a < 3. При a = 2 корни совпадают и равны 2; это подходит.')}`;
   }
   case 'L8':{
    const a=Number(v),disc=18-a*a,ts=disc>=-1e-8?[-a+Math.sqrt(Math.max(0,disc)),-a-Math.sqrt(Math.max(0,disc))].map(t=>t/2).filter(t=>t>=-1e-8):[];
    const points=[];ts.forEach(t=>{if(Math.abs(t)<1e-7)points.push({x:0,y:a});else points.push({x:t,y:t+a},{x:-t,y:t+a})});const unique=points.filter((p,i)=>points.findIndex(q=>Math.abs(p.x-q.x)<1e-7&&Math.abs(p.y-q.y)<1e-7)===i);
    return `${plot({xmin:-4,xmax:4,ymin:-4,ymax:4,curves:[{f:x=>Math.abs(x)<=3?Math.sqrt(9-x*x):NaN},{f:x=>Math.abs(x)<=3?-Math.sqrt(9-x*x):NaN},{f:x=>Math.abs(x)+a}],dots:unique})}<div class="lv-pair">${chip(num(a,3),'сдвиг a')}${chip(unique.length,'число общих точек')}${chip('3','радиус окружности')}</div>${note('Синяя окружность неподвижна, фиолетовая V-образная линия перемещается. Особые положения: −3√2, −3, 3. Количество точек меняется при прохождении этих уровней.')}`;
   }
   case 'L9':{
    const n=Math.round(v),last=n+1,part= n<=3?Array.from({length:n},(_,i)=>i+1):[1,2,3,'…',n];
    const chips=part.map(k=>k==='…'?'<span class="lv-sumitem lv-ellipsis">⋯</span>':`<span class="lv-sumitem"><span>1/${k}</span><span class="lv-minus"> − 1/${k+1}</span></span>`).join('<span class="lv-plus"> + </span>');
    return `<div class="lv-title">Каждая дробь превращается в разность</div>${formula('1 / (k·(k + 1)) = 1/k − 1/(k + 1)')}<div class="lv-sum">${chips}</div><div class="lv-cancel">Промежуточные дроби сокращаются попарно</div>${formula(`S = 1 − 1/${last} = <strong>${n}/${last}</strong>`)}<div class="lv-pair">${chip(n,'число слагаемых')}${chip(`${n}/${last}`,'значение суммы')}</div>${note('Для суммы из 99 слагаемых останется 99/100. Попробуй менять их количество.')}`;
   }
  }
  return '';
 }
 api.updateLesson=function(id,value){
  const slider=document.getElementById('lesson-viz-slider');
  if(slider&&slider.dataset.lvConfigured!==id){
   const settings={L1:[10,99,1],L2:[2020,2035,1],L3:[-1,7,.25],L4:[4,10,1],L5:[1,6,1],L6:[.25,5,.05],L7:[-1,5,.1],L8:[-4.5,3.5,.05],L9:[1,99,1]};
   const [min,max,step]=settings[id]||[0,10,1];slider.min=min;slider.max=max;slider.step=step;slider.dataset.lvConfigured=id;
  }
  const output=document.getElementById('lesson-viz-value');if(output)output.textContent=num(value,3);
  const target=document.getElementById('lesson-viz-graphic');if(target)target.innerHTML=render(id,Number(value));
 };
 window.ALGEBRA_LESSON_VISUALS_V8={version:8,count:9,render};
})();
