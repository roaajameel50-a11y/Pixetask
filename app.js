(()=>{'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],KEY='pixetask_final_data_v2',SET='pixetask_final_settings_v2',TIMER='pixetask_timer_v2';
const defaultSettings={notifications:false,sound:true,voice:true,dark:false,theme:'auto'};
let batchTasks=[];
let tasks=JSON.parse(localStorage.getItem(KEY)||'[]'),settings={...defaultSettings,...JSON.parse(localStorage.getItem(SET)||'{}')},timer=JSON.parse(localStorage.getItem(TIMER)||'null'),page='dashboard',filter='all',period='week',cal=new Date(),selected=keyDate(new Date()),tickHandle=null,toastHandle=null,reminderHandle=null;
const REMINDERS='pixetask_schedule_reminders_v1';
let sentReminders=JSON.parse(localStorage.getItem(REMINDERS)||'{}');
const quotes=['الإنجاز يبدأ بخطوة واحدة.','استمر، فكل تقدم مهما كان صغيرًا يُحتسب.','نظّم يومك، وامنح أهدافك وقتًا لتكبر.','لا تنتظر الوقت المثالي؛ ابدأ الآن.','خطوة اليوم تصنع إنجاز الغد.','ركّز على التقدم، لا على الكمال.'];
function keyDate(d){return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`}
function dateObj(s){return new Date(s+'T12:00:00')}
function today(){return keyDate(new Date())}
function save(){localStorage.setItem(KEY,JSON.stringify(tasks));render()}
function saveSettings(){localStorage.setItem(SET,JSON.stringify(settings))}
function pts(s){return ({small:15,medium:30,large:60})[s]||30}
function clr(s){return ({purple:'#8058df',blue:'#438bdc',pink:'#e477b0',green:'#39ad85',orange:'#ee9b3e'})[s]||'#8058df'}
function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function toast(m){let x=$('#toast');x.textContent=m;x.classList.add('show');clearTimeout(toastHandle);toastHandle=setTimeout(()=>x.classList.remove('show'),2500)}
function due(t){return !t.done&&t.deadline&&new Date(t.deadline).getTime()<Date.now()}
function fmtDate(s){return new Intl.DateTimeFormat('ar-SA',{dateStyle:'medium'}).format(dateObj(s))}
function fmtDateTime(s){return s?new Intl.DateTimeFormat('ar-SA',{dateStyle:'medium',timeStyle:'short'}).format(new Date(s)):''}
function duration(t){return Number(t.duration)||30}
function card(t){
 const state=t.done?'مكتملة':due(t)?'متأخرة':timer?.taskId===t.id&&timer.status==='running'?'قيد التنفيذ':timer?.taskId===t.id&&timer.status==='paused'?'متوقفة مؤقتًا':'غير مكتملة';
 const schedule=[`التاريخ: ${fmtDate(t.date)}`,t.start?`من ${t.start}`:'',t.end?`إلى ${t.end}`:'',`المدة: ${duration(t)} دقيقة`,t.deadline?`الموعد النهائي: ${fmtDateTime(t.deadline)}`:''].filter(Boolean).join(' · ');
 return `<article class="task ${t.done?'completed':''}"><i class="task-stripe" style="--task-color:${clr(t.color)}"></i><div class="task-content"><b>${esc(t.name)}</b><p>${esc(t.desc||'بدون وصف')}</p><div class="task-tags visible-task-meta"><span>${esc(schedule)}</span><span>${t.size==='large'?'كبيرة':t.size==='small'?'صغيرة':'متوسطة'} · ${pts(t.size)} نقطة · ${state}</span></div></div><div class="task-buttons">${!t.done?`<button class="mini" data-act="timer" data-id="${t.id}">▶ مؤقت</button><button class="mini success" data-act="done" data-id="${t.id}">✓ إنجاز</button>`:''}<button class="mini" data-act="edit" data-id="${t.id}">تعديل</button><button class="mini delete" data-act="delete" data-id="${t.id}">حذف</button></div></article>`
}
function list(sel,arr){$(sel).innerHTML=arr.length?arr.map(card).join(''):'<div class="empty">لا توجد مهام هنا بعد ✨<br>أضيفي مهمة جديدة وابدئي الإنجاز.</div>'}
function showPage(p){page=p;$$('.page').forEach(x=>x.classList.toggle('active',x.id===p));$$('.nav').forEach(x=>x.classList.toggle('active',x.dataset.page===p));if(p==='reports')renderReports();if(p==='achievements')renderAchievements();if(p==='calendar'){renderCalendar();renderCalendarList()}}

function statsCard(label,value,sub,cls){return `<article class="stat"><span>${label}</span><strong class="${cls||''}">${value}</strong><small>${sub||''}</small></article>`}
function render(){
 const td=tasks.filter(t=>t.date===today()),done=td.filter(t=>t.done).length,remaining=td.length-done,rate=td.length?Math.round(done/td.length*100):0;
 $('#homeDone').textContent=done;$('#homeRemaining').textContent=remaining;$('#homeRate').textContent=rate+'%';$('#homeRing').style.setProperty('--progress',rate+'%');
 const upcoming=tasks.filter(t=>!t.done).sort((a,b)=>a.date.localeCompare(b.date)||(a.start||'').localeCompare(b.start||''));
 list('#upcomingList',upcoming);list('#todayList',tasks.filter(t=>t.done).sort((a,b)=>(b.completedAt||0)-(a.completedAt||0)));
 renderCalendar();renderCalendarList();renderReports();renderAchievements();updateTimerUI()
}

function showDialogCompat(el){if(typeof el.showModal==='function'){if(!el.open)el.showModal()}else el.setAttribute('open','')}
function closeDialogCompat(el){if(typeof el.close==='function'&&el.open)el.close();else el.removeAttribute('open')}
function openTask(t=null,date=selected){
 batchTasks=[];batchEditIndex=-1;renderBatchQueue();$('#taskForm').reset();$('#taskId').value=t?.id||'';$('#dialogTitle').textContent=t?'تعديل المهمة':'مهمة جديدة';
 $('#taskName').value=t?.name||'';$('#taskDesc').value=t?.desc||'';$('#taskDate').value=t?.date||date||today();
 const mins=duration(t||{duration:30}),presets=[15,30,45,60,120];
 $('#taskDuration').value=presets.includes(mins)?String(mins):'custom';$('#customDuration').value=mins;$('#customDurationWrap').classList.toggle('hidden',presets.includes(mins));
 $('#taskSize').value=t?.size||'medium';document.querySelectorAll('input[name="sizeChoice"]').forEach(x=>x.checked=x.value===(t?.size||'medium'));
 $('#taskStart').value=t?.start||'09:00';$('#taskEnd').value=t?.end||'09:30';$('#taskDeadline').value=t?.deadline||'';$('#taskColor').value=t?.color||'purple';
 document.querySelectorAll('.color-dots button').forEach(x=>x.classList.toggle('selected',x.dataset.color===(t?.color||'purple')));
 $('#modalReminder').checked=t?.reminder!==false;$('#previewText').textContent=`${mins} دقيقة · البداية: ${$('#taskStart').value} · النهاية: ${$('#taskEnd').value}`;$('#scheduleWarning').classList.add('hidden');showDialogCompat($('#taskDialog'))
}
function selectedDuration(){const v=$('#taskDuration').value;return v==='custom'?Number($('#customDuration').value):Number(v)}
$('#taskDuration').addEventListener('change',()=>{$('#customDurationWrap').classList.toggle('hidden',$('#taskDuration').value!=='custom');scheduleCheck()});
$('#customDuration').addEventListener('input',scheduleCheck);
function scheduleCheck(){
 const start=$('#taskStart').value,end=$('#taskEnd').value,date=$('#taskDate').value;
 $('#previewText').textContent=`${selectedDuration()||'—'} دقيقة · البداية: ${start||'—'} · النهاية: ${end||'—'}`;
 $('#scheduleWarning').classList.add('hidden');
 if(start&&end&&end===start){$('#scheduleWarning').textContent='وقت البداية والنهاية لا يمكن أن يكونا متطابقين.';$('#scheduleWarning').classList.remove('hidden')}
 if(date&&$('#taskDeadline').value&&$('#taskDeadline').value.slice(0,10)<date){$('#scheduleWarning').textContent='تنبيه: الموعد النهائي يسبق تاريخ المهمة.';$('#scheduleWarning').classList.remove('hidden')}
}
['#taskStart','#taskEnd','#taskDate','#taskDeadline'].forEach(sel=>$(sel).addEventListener('change',scheduleCheck));
document.querySelectorAll('input[name="sizeChoice"]').forEach(x=>x.addEventListener('change',()=>{$('#taskSize').value=x.value;scheduleCheck()}));
document.querySelectorAll('.color-dots button').forEach(x=>x.onclick=()=>{document.querySelectorAll('.color-dots button').forEach(b=>b.classList.remove('selected'));x.classList.add('selected');$('#taskColor').value=x.dataset.color});
function readTaskFromForm(){
 const id=$('#taskId').value,old=tasks.find(t=>t.id===id),st=$('#taskStart').value,en=$('#taskEnd').value,date=$('#taskDate').value,mins=selectedDuration();
 if(!$('#taskName').value.trim())throw Error('اسم المهمة مطلوب.');
 if(!date||!/^\d{4}-\d{2}-\d{2}$/.test(date)||Number.isNaN(dateObj(date).getTime())||keyDate(dateObj(date))!==date)throw Error('تاريخ المهمة غير صحيح.');
 if(!st||!/^([01]\d|2[0-3]):[0-5]\d$/.test(st))throw Error('وقت البداية غير صحيح.');
 if(!en||!/^([01]\d|2[0-3]):[0-5]\d$/.test(en)||st===en)throw Error('وقت النهاية غير صحيح أو يساوي وقت البداية.');
 if(!Number.isInteger(mins)||mins<1||mins>1440)throw Error('المدة يجب أن تكون بين دقيقة و24 ساعة.');
 const deadline=$('#taskDeadline').value;if(deadline&&(!Number.isFinite(new Date(deadline).getTime())||deadline.slice(0,10)<date))throw Error('الموعد النهائي غير صحيح أو يسبق تاريخ المهمة.');
 return {id:id||crypto.randomUUID?.()||String(Date.now()+Math.random()),name:$('#taskName').value.trim(),desc:$('#taskDesc').value.trim(),date,duration:mins,start:st,end:en,deadline,size:$('#taskSize').value,color:$('#taskColor').value,reminder:$('#modalReminder').checked,done:old?.done||false,createdAt:old?.createdAt||Date.now(),completedAt:old?.completedAt||null};
}
function renderBatchQueue(){
 const box=$('#batchQueue');if(!box)return;
 box.classList.toggle('hidden',batchTasks.length===0);
 box.innerHTML=batchTasks.length?`<b>قائمة المهام (${batchTasks.length})</b>`+batchTasks.map((t,i)=>`<div class="batch-queue-item"><span><strong>${i+1}. ${esc(t.name)}</strong><small>${fmtDate(t.date)} · ${t.start} – ${t.end} · ${t.duration} دقيقة · ${t.size==='large'?'كبيرة':t.size==='small'?'صغيرة':'متوسطة'}</small></span><span class="batch-item-actions"><button type="button" class="mini" data-edit-batch="${i}">تعديل</button><button type="button" class="mini" data-copy-batch="${i}">نسخ</button><button type="button" class="mini delete" data-remove-batch="${i}">حذف</button></span></div>`).join(''):'';
 $('#batchCount').textContent=batchTasks.length+' مهام جاهزة';
 $('#saveAllTasks').textContent='حفظ جميع المهام'+(batchTasks.length?' ('+(batchTasks.length+1)+')':'');
}
let batchEditIndex=-1;
function resetTaskEntry(date){
 $('#taskForm').reset();$('#taskId').value='';$('#taskDate').value=date;$('#taskStart').value='09:00';$('#taskEnd').value='09:30';$('#taskDuration').value='30';$('#customDuration').value=30;$('#customDurationWrap').classList.add('hidden');$('#taskSize').value='medium';$('#taskColor').value='purple';
 document.querySelectorAll('input[name="sizeChoice"]').forEach(x=>x.checked=x.value==='medium');document.querySelectorAll('.color-dots button').forEach(x=>x.classList.toggle('selected',x.dataset.color==='purple'));$('#modalReminder').checked=true;scheduleCheck();$('#taskName').focus();
}
$('#addAnotherTask').addEventListener('click',()=>{
 if($('#taskId').value){toast('لا يمكن إضافة دفعة أثناء تعديل مهمة محفوظة.');return}
 try{if(!$('#taskName').value.trim()){toast('اكتبي اسم المهمة أولًا.');return}const item=readTaskFromForm();if(batchEditIndex>=0){batchTasks[batchEditIndex]=item;batchEditIndex=-1}else batchTasks.push(item);renderBatchQueue();resetTaskEntry(item.date);toast('أضيفت المهمة إلى القائمة.');}
 catch(err){toast(err.message)}
});
$('#batchQueue').addEventListener('click',e=>{
 const edit=e.target.closest('[data-edit-batch]'),remove=e.target.closest('[data-remove-batch]'),copy=e.target.closest('[data-copy-batch]');
 if(remove){let i=+remove.dataset.removeBatch;batchTasks.splice(i,1);if(batchEditIndex===i)batchEditIndex=-1;renderBatchQueue();return}
 if(copy){let t={...batchTasks[+copy.dataset.copyBatch],id:crypto.randomUUID?.()||String(Date.now()+Math.random()),name:batchTasks[+copy.dataset.copyBatch].name+' (نسخة)'};batchTasks.splice(+copy.dataset.copyBatch+1,0,t);renderBatchQueue();return}
 if(edit){let i=+edit.dataset.editBatch,t=batchTasks[i];batchEditIndex=i;$('#taskName').value=t.name;$('#taskDesc').value=t.desc;$('#taskDate').value=t.date;$('#taskStart').value=t.start;$('#taskEnd').value=t.end;$('#taskDeadline').value=t.deadline||'';$('#taskDuration').value=[15,30,45,60,120].includes(t.duration)?String(t.duration):'custom';$('#customDuration').value=t.duration;$('#customDurationWrap').classList.toggle('hidden',$('#taskDuration').value!=='custom');$('#taskSize').value=t.size;document.querySelectorAll('input[name="sizeChoice"]').forEach(x=>x.checked=x.value===t.size);$('#taskColor').value=t.color;document.querySelectorAll('.color-dots button').forEach(x=>x.classList.toggle('selected',x.dataset.color===t.color));$('#modalReminder').checked=t.reminder!==false;$('#taskName').focus();}
});
$('#taskForm').onsubmit=e=>{
 e.preventDefault();
 try{
  const editing=!!$('#taskId').value;
  let current=null;
  if(editing||$('#taskName').value.trim()||batchTasks.length===0||batchEditIndex>=0)current=readTaskFromForm();
  if(!editing&&batchEditIndex>=0)batchTasks[batchEditIndex]=current;
  const all=editing?[current]:[...batchTasks,...(batchEditIndex>=0||!current?[]:[current])],idSet=new Set(tasks.map(t=>t.id));
  if(!all.length)throw Error('أضيفي مهمة واحدة على الأقل قبل الحفظ.');
  for(const t of all){if(idSet.has(t.id))throw Error('توجد مهمة مكررة؛ لم يتم حفظ أي مهمة.');idSet.add(t.id)}
  const next=editing?tasks.map(x=>x.id===current.id?current:x):[...tasks,...all];
  // Atomic local commit: persist complete new array before replacing in-memory state.
  localStorage.setItem(KEY,JSON.stringify(next));tasks=next;batchTasks=[];batchEditIndex=-1;renderBatchQueue();closeDialogCompat($('#taskDialog'));selected=current.date;cal=dateObj(selected);render();toast(editing?'تم تحديث المهمة':`تم حفظ ${all.length} مهام بنجاح`);
 }catch(err){toast(err.message)}
};
function renderCalendar(){
 const y=cal.getFullYear(),m=cal.getMonth();$('#monthTitle').textContent=new Intl.DateTimeFormat('ar-SA',{month:'long',year:'numeric'}).format(cal);
 const first=new Date(y,m,1),offset=first.getDay(),days=new Date(y,m+1,0).getDate();
 const cells=Math.ceil((offset+days)/7)*7,names=['ح','ن','ث','ر','خ','ج','س'];let out='';
 for(let i=0;i<cells;i++){
  const day=i-offset+1,d=new Date(y,m,day),k=keyDate(d),inMonth=d.getMonth()===m,items=tasks.filter(t=>t.date===k),hasDone=items.some(t=>t.done);
  out+=`<button class="week-day ${k===selected?'selected':''} ${inMonth?'':'outside-month'} ${items.length?'marked':''} ${hasDone?'has-done':''}" data-date="${k}"><span>${names[d.getDay()]}</span><strong>${d.getDate()}</strong><i></i></button>`;
 }
 $('#calendarGrid').innerHTML=out;
}
function renderCalendarList(){let arr=tasks.filter(t=>t.date===selected);$('#selectedDayTitle').textContent=new Intl.DateTimeFormat('ar-SA',{weekday:'long',day:'numeric',month:'long'}).format(dateObj(selected));$('#dayTaskCount').textContent=arr.length+' مهام · '+fmtDate(selected);$('#calendarAdd').setAttribute('aria-label','إضافة مهمة بتاريخ '+selected);$('#calendarList').innerHTML=arr.length?arr.map(t=>`<article class="task day-task ${t.done?'completed':''}"><i class="task-stripe" style="--task-color:${t.done?'var(--green)':due(t)?'var(--pink)':clr(t.color)}"></i><div class="task-content"><b>${esc(t.name)}</b><p>${fmtDate(t.date)} · ${t.start?'البداية '+esc(t.start):'بدون وقت بداية'}${t.end?' · النهاية '+esc(t.end):''} · المدة ${duration(t)} دقيقة${t.deadline?' · الموعد النهائي '+fmtDateTime(t.deadline):''}</p></div><span class="status-pill ${due(t)?'late':''}">${t.done?'مكتملة':due(t)?'متأخرة':'قادمة'}</span><div class="task-buttons">${!t.done?`<button class="mini" data-act="timer" data-id="${t.id}">▶</button><button class="mini success" data-act="done" data-id="${t.id}">✓</button>`:''}<button class="mini" data-act="edit" data-id="${t.id}">تعديل</button></div></article>`).join(''):'<div class="empty">لا توجد مهام في هذا اليوم.</div>'}

function rangeStart(){let d=new Date();if(period==='day')return keyDate(d);if(period==='week'){let x=new Date(d);x.setDate(x.getDate()-((x.getDay()+6)%7));return keyDate(x)}return keyDate(new Date(d.getFullYear(),d.getMonth(),1))}
function inPeriod(t){let start=rangeStart(),d=t.date;if(period==='day')return d===start;if(period==='month')return d.slice(0,7)===start.slice(0,7);let end=new Date(dateObj(start));end.setDate(end.getDate()+6);return d>=start&&d<=keyDate(end)}
function renderReports(){
 if(!$('#reportSummary'))return;let a=tasks.filter(inPeriod),done=a.filter(t=>t.done).length,late=a.filter(due).length,rate=a.length?Math.round(done/a.length*100):0,planned=a.reduce((s,t)=>s+duration(t),0),actual=a.filter(t=>t.done).reduce((s,t)=>s+duration(t),0);
 $('#plannedHours').textContent=(planned/60).toFixed(1)+' ساعة';$('#actualHours').textContent=(actual/60).toFixed(1)+' ساعة';
 $('#reportSummary').innerHTML=`<article class="metric report-feature"><span>نسبة الإنجاز</span><b>${rate}%</b><small>${done} من ${a.length} ↑</small></article><article class="metric report-feature"><span>الالتزام بالمواعيد</span><b>${a.length?Math.round((a.length-late)/a.length*100):0}%</b><small class="late">${late} متأخرة</small></article>`;
 let days=['السبت','الأحد','الإثنين','الثلاثاء','الأربعاء','الخميس','الجمعة'],vals=days.map((_,i)=>{let d=new Date();let sat=new Date(d);sat.setDate(d.getDate()-d.getDay());let x=new Date(sat);x.setDate(sat.getDate()+i);let k=keyDate(x);return tasks.filter(t=>t.date===k&&t.done).reduce((s,t)=>s+duration(t)/60,0)}),max=Math.max(.25,...vals),maxIndex=vals.indexOf(Math.max(...vals));$('#sizeStats').innerHTML=days.map((n,i)=>`<div class="bar-col ${i===maxIndex?'today':''}"><i style="height:${Math.max(3,vals[i]/max*100)}%"></i><span>${n}</span></div>`).join('');$('#chartCaption').textContent=vals[maxIndex]>0?`اليوم الأكثر إنتاجية: ${days[maxIndex]} بمعدل ${vals[maxIndex].toFixed(1)} ساعات عمل مركزة.`:'ابدأ بتسجيل مهامك لعرض ساعات الإنتاجية.';
 let sizes=[['كبيرة',a.filter(t=>t.size==='large').length],['متوسطة',a.filter(t=>t.size==='medium').length],['صغيرة',a.filter(t=>t.size==='small').length]];$('#taskDistribution').innerHTML=sizes.map(([n,v])=>`<div class="distribution-row"><span>● ${n}</span><b>${v} مهام</b></div>`).join('')
}

function renderAchievements(){
 const done=tasks.filter(t=>t.done),points=done.reduce((s,t)=>s+pts(t.size),0);
 const small=done.filter(t=>t.size==='small').length,medium=done.filter(t=>t.size==='medium').length,large=done.filter(t=>t.size==='large').length;
 $('#totalPoints').textContent=points+' نقطة';
 $('#achievementCounts').innerHTML=[['مهام صغيرة',small],['مهام متوسطة',medium],['مهام كبيرة',large]].map(([n,v])=>`<article class="achievement-count"><span>${n}</span><strong>${v}</strong></article>`).join('');
 const streak=(()=>{let n=0,d=new Date();while(true){const k=keyDate(d);if(tasks.some(t=>t.done&&t.date===k)){n++;d.setDate(d.getDate()-1)}else break}return n})();
 const items=[
  ['بطلة التركيز','إكمال 10 جلسات تركيز متتالية دون انقطاع.',Math.min(10,done.length),10],
  ['ملكة الإنجاز','إكمال 20 مهمة كبيرة بتأكيد نهائي موثق.',large,20],
  ['نجمة الالتزام','الالتزام بمواعيد المهام لـ 7 أيام متتالية دون تأخير.',streak,7],
  ['أسطورة الإنتاجية','تجاوز حاجز 500 نقطة إنتاجية من الإنجاز الفعلي.',points,500]
 ];
 $('#badgesList').innerHTML=items.map(([n,d,v,max])=>`<div class="badge-row"><div class="badge-icon">♨</div><div class="badge-info"><b>${n}</b><p>${d}</p><div class="progress"><i style="width:${Math.min(100,v/max*100)}%"></i></div></div><small>${v} / ${max}</small></div>`).join('');
}
function timerRemain(){if(!timer)return 0;if(timer.status==='running')return Math.max(0,timer.remainingMs-(Date.now()-timer.startedAt));return Math.max(0,timer.remainingMs)}
function persistTimer(){localStorage.setItem(TIMER,JSON.stringify(timer))}
function beginTimer(t){if(timer&&timer.status!=='finished'&&timer.taskId!==t.id){toast('لديك مؤقت محفوظ لمهمة أخرى؛ أكمليه أو أنهيه قبل بدء مؤقت جديد.');return}if(!timer||timer.taskId!==t.id||timer.status==='finished'){timer={taskId:t.id,status:'ready',remainingMs:duration(t)*60000,startedAt:null,reminded:false,expiredAlerted:false}}$('#timerTaskName').textContent=t.name;showDialogCompat($('#timerDialog'));updateTimerUI()}
function startTimer(){if(!timer)return;if(timer.status==='paused'||timer.status==='ready'){timer.status='running';timer.startedAt=Date.now();persistTimer();startTicker();toast('بدأ وقت التركيز')}}
function pauseTimer(){if(!timer||timer.status!=='running')return;timer.remainingMs=timerRemain();timer.status='paused';timer.startedAt=null;persistTimer();updateTimerUI();toast('تم إيقاف المؤقت مؤقتًا')}
function startTicker(){clearInterval(tickHandle);tickHandle=setInterval(()=>{if(!timer||timer.status!=='running')return;let rem=timerRemain();if(rem<=600000&&rem>0&&!timer.reminded){timer.reminded=true;persistTimer();const t=tasks.find(x=>x.id===timer.taskId);const msg=`باقي 10 دقائق على انتهاء مهمة «${t?.name||'المهمة'}».`;if(t?.reminder!==false){notify('باقي 10 دقائق',msg);playReminder(msg)}}if(rem<=0){timer.remainingMs=0;timer.status='expired';timer.startedAt=null;persistTimer();clearInterval(tickHandle);alertEnd();}updateTimerUI();},1000)}
function updateTimerUI(){if(!$('#timerClock'))return;let t=tasks.find(x=>x.id===timer?.taskId),rem=timerRemain(),sec=Math.ceil(rem/1000),hh=Math.floor(sec/3600),mm=Math.floor(sec%3600/60),ss=sec%60;$('#timerClock').textContent=hh?`${String(hh).padStart(2,'0')}:${String(mm).padStart(2,'0')}:${String(ss).padStart(2,'0')}`:`${String(mm).padStart(2,'0')}:${String(ss).padStart(2,'0')}`;$('#timerState').textContent=!timer?'جاهز للبدء':({ready:'جاهز للبدء',running:'قيد التنفيذ',paused:'متوقف مؤقتًا',expired:'انتهى الوقت',finished:'مكتمل'})[timer.status];$('#timerStart').disabled=timer?.status==='running'||timer?.status==='expired'||timer?.status==='finished';$('#timerPause').disabled=timer?.status!=='running';$('#timerNote').textContent=t?'المدة المحددة: '+duration(t)+' دقيقة. يستمر حساب الوقت بدقة عند العودة للتطبيق.':''}
function finishTask(){if(!timer)return;let t=tasks.find(x=>x.id===timer.taskId);if(t){t.done=true;t.completedAt=Date.now();}timer.status='finished';timer.startedAt=null;timer.remainingMs=0;persistTimer();save();updateTimerUI();toast('أحسنت! تم إنجاز المهمة 🎉')}
function notify(title,body){
 if(settings.notifications&&'Notification'in window&&Notification.permission==='granted'){
  try{new Notification(title,{body,icon:'assets/icon-192.png',tag:'pixetask-'+title+'-'+Date.now()})}catch(e){}
 }
}
function scheduledDateTime(t,field){
 if(!t.date||!t[field])return null;
 const [y,m,d]=t.date.split('-').map(Number),[hh,mm]=t[field].split(':').map(Number);
 const at=new Date(y,m-1,d,hh,mm,0,0);
 if(field==='end'&&t.start){
  const [sh,sm]=t.start.split(':').map(Number);
  if(hh*60+mm<=sh*60+sm)at.setDate(at.getDate()+1);
 }
 return at.getTime();
}
function scheduleReminder(t,field,label,now){
 const at=scheduledDateTime(t,field);
 if(!at)return;
 const key=`${t.id}:${t.date}:${field}`;
 if(sentReminders[key])return;
 // Fire only in the ten-minute window before the scheduled time.
 if(now>=at-10*60000&&now<at){
  sentReminders[key]=true;
  localStorage.setItem(REMINDERS,JSON.stringify(sentReminders));
  const message=field==='start'?`ستبدأ مهمة «${t.name}» بعد 10 دقائق.`:`باقي 10 دقائق على نهاية مهمة «${t.name}».`;
  notify(label,message);
  if(settings.sound||settings.voice)playReminder(message);
  toast(message);
 }
}
function playReminder(message){
 if(settings.sound){
  try{const C=window.AudioContext||window.webkitAudioContext;if(C){const c=new C(),o=c.createOscillator(),g=c.createGain();o.connect(g);g.connect(c.destination);o.frequency.value=820;g.gain.value=.07;o.start();o.stop(c.currentTime+.45)}}catch(e){}
 }
 if(settings.voice&&'speechSynthesis'in window){
  try{const u=new SpeechSynthesisUtterance(message);u.lang='ar-SA';speechSynthesis.speak(u)}catch(e){}
 }
}
function checkScheduledReminders(){
 const now=Date.now();
 tasks.filter(t=>!t.done&&t.reminder!==false).forEach(t=>{
  scheduleReminder(t,'start','موعد بدء المهمة',now);
  scheduleReminder(t,'end','اقترب موعد انتهاء المهمة',now);
 });
}
function startReminderWatcher(){
 checkScheduledReminders();
 clearInterval(reminderHandle);
 reminderHandle=setInterval(checkScheduledReminders,15000);
}
function alertEnd(){let msg='انتهى الوقت المخصص لهذه المهمة. أحسنت على ما أنجزته، وحان الآن وقت الانتقال إلى المهمة التالية. واصل تقدمك!';notify('انتهى وقت المهمة',msg);if(settings.sound){try{let C=window.AudioContext||window.webkitAudioContext;if(C){let c=new C(),o=c.createOscillator(),g=c.createGain();o.connect(g);g.connect(c.destination);o.frequency.value=740;g.gain.value=.08;o.start();o.stop(c.currentTime+.65)}}catch(e){}}if(settings.voice&&'speechSynthesis'in window){let u=new SpeechSynthesisUtterance(msg);u.lang='ar-SA';speechSynthesis.speak(u)}toast('انتهى الوقت المخصص للمهمة');}
function testAlert(){notify('تنبيه تجريبي','هذه رسالة اختبار من PixeTask');if(settings.sound){try{let C=AudioContext||webkitAudioContext,c=new C(),o=c.createOscillator();o.connect(c.destination);o.start();o.stop(c.currentTime+.25)}catch(e){}}if(settings.voice&&'speechSynthesis'in window){let u=new SpeechSynthesisUtterance('هذا تنبيه تجريبي من تطبيق PixeTask');u.lang='ar-SA';speechSynthesis.speak(u)}}
// يدعم الإعدادات القديمة التي كانت تحفظ dark كقيمة منطقية.
if(!['auto','dark','light'].includes(settings.theme))settings.theme=settings.dark?'dark':'auto';
const systemDark=window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)');
function isDark(){return settings.theme==='dark'||(settings.theme==='auto'&&!!systemDark?.matches)}
function setTheme(theme){settings.theme=theme;settings.dark=theme==='dark';saveSettings();applySettings()}
document.querySelectorAll('[data-theme]').forEach(b=>b.onclick=()=>setTheme(b.dataset.theme));
if(systemDark)systemDark.addEventListener?.('change',()=>{if(settings.theme==='auto')applySettings()});
document.querySelectorAll('[data-break]').forEach(b=>b.onclick=()=>{document.querySelectorAll('[data-break]').forEach(x=>x.classList.toggle('active',x===b))});
document.querySelectorAll('[data-alert]').forEach(b=>b.onclick=()=>{document.querySelectorAll('[data-alert]').forEach(x=>x.classList.toggle('active',x===b))});
function applySettings(){
 const dark=isDark();
 $('#notifySetting').checked=settings.notifications;$('#soundSetting').checked=settings.sound;$('#voiceSetting').checked=settings.voice;$('#darkSetting').checked=dark;
 document.body.classList.toggle('dark',dark);
 document.querySelectorAll('[data-theme]').forEach(b=>b.classList.toggle('active',b.dataset.theme===settings.theme));
 const meta=document.querySelector('meta[name="theme-color"]');if(meta)meta.content=dark?'#17171d':'#f5f5f7';
 $('#permissionStatus').textContent=('Notification'in window)?'حالة إذن الإشعارات: '+Notification.permission:'هذا المتصفح لا يدعم إشعارات الويب.';
}
function askNotifications(){if(!('Notification'in window)){toast('المتصفح لا يدعم الإشعارات');return}Notification.requestPermission().then(p=>{settings.notifications=p==='granted';saveSettings();applySettings();toast(p==='granted'?'تم تفعيل الإشعارات':'لم يتم منح إذن الإشعارات')})}
$('#nav').onclick=e=>{let b=e.target.closest('[data-page]');if(b)showPage(b.dataset.page)};$$('[data-go]').forEach(b=>b.onclick=()=>showPage(b.dataset.go));
$('#quickAdd').onclick=()=>openTask(null,today());$('#calendarAdd').onclick=()=>openTask(null,selected);$('#calendarAddTop').onclick=()=>openTask(null,selected);
$('#closeDialog').onclick=$('#cancelDialog').onclick=()=>closeDialogCompat($('#taskDialog'));$('#closeTimer').onclick=()=>closeDialogCompat($('#timerDialog'));
document.body.addEventListener('click',e=>{let a=e.target.closest('[data-act]');if(a){let t=tasks.find(x=>x.id===a.dataset.id);if(!t)return;switch(a.dataset.act){case'timer':beginTimer(t);break;case'done':t.done=true;t.completedAt=Date.now();save();toast('تم إنجاز المهمة');break;case'edit':openTask(t);break;case'delete':if(confirm('هل تريد حذف هذه المهمة؟')){tasks=tasks.filter(x=>x.id!==t.id);if(timer?.taskId===t.id){timer=null;persistTimer()}save()}break}return}let d=e.target.closest('[data-date]');if(d){selected=d.dataset.date;cal=dateObj(selected);renderCalendar();renderCalendarList()}});
$$('.filter').forEach(b=>b.onclick=()=>{filter=b.dataset.filter;$$('.filter').forEach(x=>x.classList.toggle('active',x===b));let a=filter==='all'?tasks:filter==='active'?tasks.filter(t=>!t.done):filter==='done'?tasks.filter(t=>t.done):tasks.filter(due);list('#allList',a.sort((x,y)=>x.date.localeCompare(y.date)))});
$$('.period').forEach(b=>b.onclick=()=>{period=b.dataset.period;$$('.period').forEach(x=>x.classList.toggle('active',x===b));renderReports()});
function shiftCalendarMonth(delta){let old=dateObj(selected),day=old.getDate(),target=new Date(cal.getFullYear(),cal.getMonth()+delta,1),last=new Date(target.getFullYear(),target.getMonth()+1,0).getDate();target.setDate(Math.min(day,last));selected=keyDate(target);cal=new Date(target);renderCalendar();renderCalendarList()}$('#prevMonth').onclick=()=>shiftCalendarMonth(-1);$('#nextMonth').onclick=()=>shiftCalendarMonth(1);
$('#timerStart').onclick=startTimer;$('#timerPause').onclick=pauseTimer;$('#timerFinish').onclick=finishTask;
[['#notifySetting','notifications'],['#soundSetting','sound'],['#voiceSetting','voice']].forEach(([s,k])=>$(s).onchange=()=>{settings[k]=$(s).checked;saveSettings();if(k==='notifications'&&settings[k])askNotifications();else applySettings()});
$('#darkSetting').onchange=()=>setTheme($('#darkSetting').checked?'dark':'light');
$('#testAlert').onclick=testAlert;
if($('#themeBtn'))$('#themeBtn').onclick=()=>setTheme(isDark()?'light':'dark');
$('#exportData').onclick=()=>{let blob=new Blob([JSON.stringify({tasks,settings},null,2)],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='pixetask-backup.json';a.click();URL.revokeObjectURL(a.href)};
$('#importData').onchange=e=>{let f=e.target.files[0];if(!f)return;let r=new FileReader();r.onload=()=>{try{let x=JSON.parse(r.result);if(!Array.isArray(x.tasks))throw Error();tasks=x.tasks;if(x.settings)settings={...defaultSettings,...x.settings};saveSettings();applySettings();save();toast('تم استيراد النسخة الاحتياطية')}catch(_){toast('ملف النسخة الاحتياطية غير صالح')}};r.readAsText(f)};
$('#clearData').onclick=()=>{if(confirm('سيتم حذف جميع المهام نهائيًا من هذا الجهاز. هل أنت متأكد؟')){tasks=[];timer=null;persistTimer();save();toast('تم حذف المهام')}};
const dailyMessages=[
'كل خطوة صغيرة تقرّبك من إنجاز كبير.','ابدأ بما تستطيع، وسيكبر إنجازك مع الاستمرار.','أنت قادر على صنع يوم جميل بقرار واحد: أن تبدأ.','لا تبحث عن الكمال؛ تقدّم قليلًا كل يوم.','إنجاز اليوم هو فخر الغد.','امنح هدفك وقتًا، وامنح نفسك فرصة للتألّق.','التقدّم الهادئ يظل تقدّمًا؛ استمر.','رتّب أولوياتك، وخذ أول خطوة بثقة.','أنت أقوى من التسويف، وأقرب للنجاح مما تظن.','كل دقيقة تستثمرها اليوم تصنع فرقًا غدًا.','لا تقارن بدايتك بمنتصف طريق أحد؛ ركّز على رحلتك.','اجعل تركيزك على الخطوة التالية، لا على طول الطريق.','يوم جديد يعني فرصة جديدة لتقترب من أحلامك.','احتفل بإنجازاتك الصغيرة؛ فهي أساس الإنجازات الكبيرة.','خذ نفسًا عميقًا، رتّب أفكارك، ثم ابدأ.','الاستمرارية تصنع ما لا تصنعه الحماسة وحدها.','قد لا تنجز كل شيء اليوم، لكن يمكنك إنجاز شيء مهم.','ثق بقدرتك على التعلّم والتحسّن في كل محاولة.','ابدأ الآن، فخطوة واحدة أفضل من انتظار طويل.','اجعل يومك مليئًا بما يقرّبك من أهدافك.','أنت تستحق أن ترى ثمرة تعبك؛ واصل العمل.','خفّف عن نفسك، وخذ الأمور خطوة بخطوة.','كل تحدٍ فرصة لتكتشف قوة جديدة بداخلك.','خطّط ببساطة، نفّذ بثبات، وافخر بتقدّمك.','لا تدع تأخيرًا بسيطًا يسرق منك بقية يومك.','إنجازك لا يحتاج ضجيجًا؛ يحتاج استمرارًا.','امنح أهم مهمة أفضل وقت وتركيز لديك.','كل محاولة جادة تقرّبك من النسخة التي تطمح إليها.','ابدأ يومك بنية طيبة وخطوة عملية.','تذكّر: أنت تتقدّم حتى عندما يكون التقدّم بطيئًا.','اصنع من هذا اليوم فرصة تستحق أن تتذكرها.'
];
function updateDailyMessage(){const d=new Date(),key=`${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`;let hash=0;for(let i=0;i<key.length;i++)hash=(hash*31+key.charCodeAt(i))>>>0;$('#todayText').textContent=new Intl.DateTimeFormat('ar-SA',{dateStyle:'full'}).format(d);$('#quote').textContent=dailyMessages[hash%dailyMessages.length]}
updateDailyMessage();
applySettings();render();showPage('dashboard');startReminderWatcher();if(timer?.status==='running'){// استعادة حساب الوقت بالاعتماد على timestamp عند العودة
 if(timerRemain()<=0){timer.remainingMs=0;timer.status='expired';timer.startedAt=null;persistTimer();alertEnd()}else startTicker()
}
// PWA: show a native install prompt when the browser supports it.
let deferredInstallPrompt=null;
const installButton=$('#installAppBtn');
const standalone=window.matchMedia('(display-mode: standalone)').matches||window.navigator.standalone===true;
if(installButton&&!standalone){
 window.addEventListener('beforeinstallprompt',event=>{
  event.preventDefault();deferredInstallPrompt=event;installButton.hidden=false;
 });
 installButton.addEventListener('click',async()=>{
  if(!deferredInstallPrompt)return;
  deferredInstallPrompt.prompt();
  await deferredInstallPrompt.userChoice;
  deferredInstallPrompt=null;installButton.hidden=true;
 });
 window.addEventListener('appinstalled',()=>{installButton.hidden=true;deferredInstallPrompt=null});
}
if('serviceWorker'in navigator&&location.protocol.startsWith('http'))window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
})();
