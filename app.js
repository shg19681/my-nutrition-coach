const KEY='my-coach-v1';const dateNow=()=>new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Kuwait'});const safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const initial={profile:{age:null,height:null,goalWeight:null,calories:null,protein:null,trainingDays:null,trainingTime:'',firstMeal:''},weights:[],measurements:[],day:1,openDay:7,done:{},water:{},chat:[],provider:'chatgpt',notes:[]};
let accountId=null, accountLoad=null, state=structuredClone(initial);
function save(){if(accountId)localStorage.setItem(KEY+':'+accountId,JSON.stringify(state));}
const latest=()=>[...state.weights].sort((a,b)=>a.date.localeCompare(b.date)).at(-1);
const fmt=x=>Number(x).toLocaleString(appLocale(),{maximumFractionDigits:1});
const days=[];
const items=[['dashboard','⌂','الرئيسية'],['weight','◉','الوزن'],['food','▤','الغذاء'],['training','◇','تماريني'],['insights','▤','تحليلك اليومي'],['measure','◫','القياسات'],['coach','✧','المدرب'],['settings','⚙','الإعدادات']];let page='dashboard';let selectedDay=state.day;
function nav(){if(!accountId)return;document.getElementById('desktopNav').innerHTML=items.map(([id,ic,n])=>`<button class="${page===id?'active':''}" onclick="go('${id}')">${ic} &nbsp; ${n}</button>`).join('');document.getElementById('mobileNav').innerHTML=items.map(([id,ic,n])=>`<button class="${page===id?'active':''}" onclick="go('${id}')"><span>${ic}</span>${n}</button>`).join('')}
function go(p){if(!accountId||accountLoad)return;trainingPhoto='';page=p;nav();render();window.scrollTo(0,0)}
function cardMetric(label,value,unit,hint){return `<div class="card"><div class="metric-label">${label}</div><div class="metric">${value} <small>${unit}</small></div><div class="hint">${hint}</div></div>`}
function chart(){const data=[...state.weights].sort((a,b)=>a.date.localeCompare(b.date)).slice(-12);if(data.length<2)return `<div class="empty">أضف وزن جديد عشان يطلع لك الرسم البياني للتقدم</div>`;const vals=data.map(x=>+x.weight);const min=Math.min(...vals)-.5,max=Math.max(...vals)+.5;const points=data.map((x,i)=>`${32+(i/(data.length-1))*440},${178-(x.weight-min)/(max-min)*145}`).join(' ');return `<svg class="chart" viewBox="0 0 500 205" preserveAspectRatio="none"><line x1="30" y1="32" x2="480" y2="32"/><line x1="30" y1="105" x2="480" y2="105"/><line x1="30" y1="178" x2="480" y2="178"/><polyline points="${points}"/><text x="30" y="195">${safe(data[0].date)}</text><text x="400" y="195">${safe(data.at(-1).date)}</text></svg>`}

function mealRows(d, checkboxes = false) {
  const isOpen = state.openDay === d;

  if (isOpen) {
    return `<div class="empty">يوم مفتوح كامل، بدون وجبات نظام محددة. لا يحتاج الطباخ لتحضير وجبات النظام إلا بطلب منفصل.</div>`;
  }

  if(d===7 && !state.openDay)return '<div class="empty">لا توجد وجبات معتمدة لليوم السابع. اختر اليوم المفتوح أو راجع الجدول أولاً.</div>';
  const sourceDay =
    d === 7 && state.openDay >= 1 && state.openDay <= 6
      ? state.openDay
      : d;

  return days[sourceDay - 1].map((m, i) => `
    <div class="meal">
      <div>
        <strong>${safe(m.name)}</strong>
        <small>${safe(m.t)} · ${safe(m.time)}<br>${safe(m.detail)}</small>
      </div>
      ${checkboxes
        ? `<label class="checkline">
             <input type="checkbox"
               ${state.done[sourceDay + '-' + i] ? 'checked' : ''}
               onchange="toggleMeal(${sourceDay},${i},this.checked)">
             تم
           </label>`
        : `<span class="pill">${safe(m.t)}</span>`
      }
    </div>
  `).join('');
}

function legacyDashboard(){const w=latest()?.weight||99.4;
const sourceDay =
  state.day === 7 && state.openDay >= 1 && state.openDay <= 6
    ? state.openDay
    : state.day;

const done = state.openDay === state.day
  ? 0
  : days[sourceDay - 1].filter(
      (_, i) => state.done[sourceDay + '-' + i]
    ).length;
return `<div class="card" style="margin-bottom:16px"><div class="rowbetween"><span>تمرين اليوم: ${sessionFor(dateNow()).status==='trained'?'تمرنت':sessionFor(dateNow()).status==='rest'?'راحة':'لم يُسجّل'}</span><button class="button secondary" onclick="go('training')">سجّل التمرين أو الراحة</button></div></div><section class="hero"><div><div class="tag">✦ رحلتك مستمرة</div><h2>هلا فيك، جاهز ليوم أقوى؟</h2><p>كل تسجيل صغير يقربك من هدفك.<br>اليوم ${state.day} من برنامجك الغذائي المتسلسل.</p></div><div class="round"><div><b>${state.day}/7</b>اليوم</div></div></section><div class="grid">${cardMetric('آخر وزن',fmt(w),'كجم','آخر تسجيل: '+safe(latest()?.date||'—'))}${cardMetric('الوزن المستهدف',fmt(state.profile.goalWeight),'كجم','تقدر تعدله بالإعدادات')}${cardMetric('التمارين',state.profile.trainingDays,'أيام/أسبوع','مقاومة + كارديو')}</div><div class="two" style="margin-top:18px"><div class="card"><div class="rowbetween"><h3>وجبات اليوم ${state.day}</h3><button class="button secondary" onclick="go('food')">الجدول كامل</button></div>${mealRows(state.day,true)}<div class="progress"><span style="width:${done*25}%"></span></div><div class="hint" style="margin-top:9px">أنجزت ${done} من 4 وجبات</div></div><div class="stack"><div class="card"><h3>تطور وزنك</h3>${chart()}<button class="button secondary" onclick="go('weight')">سجّل وزن اليوم</button></div><div class="card"><h3>هدفك اليومي المبدئي</h3><div class="rowbetween"><span>السعرات</span><b>${state.profile.calories} سعرة</b></div><div class="progress"><span style="width:65%"></span></div><p class="hint">هدف تخطيطي، مو استهلاك فعلي محسوب.</p><div class="rowbetween"><span>البروتين</span><b>${state.profile.protein} غ</b></div></div></div></div>`}
function weightPage(){const arr=[...state.weights].sort((a,b)=>b.date.localeCompare(a.date));return `<div class="two"><div class="card"><h3>سجّل وزنك</h3><form onsubmit="addWeight(event)" class="formGrid"><div class="field"><label>التاريخ</label><input name="date" type="date" required value="${dateNow()}"></div><div class="field"><label>الوزن (كجم)</label><input name="weight" type="number" min="30" max="350" step="0.1" placeholder="مثال: 80" required></div><div class="full"><button class="button">حفظ الوزن</button></div></form><p class="hint">الأفضل تقيس الصبح بعد الحمام وقبل الفطور وبنفس الميزان.</p></div><div class="card"><h3>منحنى الوزن</h3>${chart()}</div></div><div class="sectionHead"><h2>سجل الوزن</h2></div><div class="card"><table class="weightList"><thead><tr><th>التاريخ</th><th>الوزن</th><th></th></tr></thead><tbody>${arr.map(x=>`<tr><td>${safe(x.date)}</td><td>${fmt(x.weight)} كجم</td><td><button class="button ghost" onclick="deleteWeight('${safe(x.date)}')">حذف</button></td></tr>`).join('')}</tbody></table></div>`}
function legacyFoodPage(){return `<div class="card"><div class="rowbetween"><div><h3>برنامجك الغذائي المرن</h3><p class="subtle">أيام متسلسلة، مو مرتبطة بأيام الأسبوع. اضغط على أي يوم لعرض وجباته.</p></div><span class="tag">اليوم الحالي ${state.day}</span></div><div class="daytabs">${days.map((_,i)=>`<button class="${selectedDay===i+1?'active':''}" onclick="selectDay(${i+1})">اليوم ${i+1}${state.openDay===i+1?' ★':''}</button>`).join('')}</div><div class="sectionHead"><h2>وجبات اليوم ${selectedDay}</h2><button class="button ghost" onclick="openDay(${selectedDay})">${state.openDay===selectedDay?'إلغاء اليوم المفتوح':'اجعله اليوم المفتوح'}</button></div>${mealRows(selectedDay,true)}${chefSharePanel()}<div class="flex" style="margin-top:18px"><button class="button" onclick="advanceDay()">انتقل لليوم التالي ←</button><button class="button secondary" onclick="setCurrentDay(${selectedDay})">اعتمد هذا اليوم كالحالي</button></div></div><p class="notice" style="margin-top:14px">الوجبات من جدولك المصوّر. الأوزان المذكورة للدجاج واللحوم والأسماك والرز والبطاطا بعد الطبخ؛ الزيت بالغرام. السعرات والبروتين اليوميان في الإعدادات أهداف تقديرية وليسا حساباً مؤكداً لهذه الوجبات. اختر اليوم المفتوح بأي يوم يناسبك.</p>`}
async function azmMoveLegacyHips(button){
 button.disabled=true;
 const status=button.nextElementSibling;
 const {data,error}=await supabaseClient.rpc('azm_move_legacy_hips',{p_through:'2026-12-04'});
 if(error){status.textContent='تعذّر النقل';button.disabled=false;return;}
 await loadCloudMeasurements(accountId);save();status.textContent=String(data);
}
function measuresPage(){const arr=[...state.measurements].sort((a,b)=>b.date.localeCompare(a.date));return `<div class="two"><div class="card"><h3>أضف قياسات الجسم</h3>${new URLSearchParams(location.search).get('measurements')==='move-legacy-hips'?'<button class="button secondary" onclick="azmMoveLegacyHips(this)">انقل قياسات الحوض القديمة للخصر</button><span role="status"></span>':''}<form onsubmit="addMeasures(event)" class="formGrid"><div class="field full"><label>التاريخ</label><input type="date" name="date" required value="${dateNow()}"></div>${[['waist','محيط البطن'],['chest','الصدر'],['lowerWaist',appLanguage==='en'?'Lower waist (below the belly)':'الخصر تحت البطن'],['hips','الحوض'],['arm','الذراع'],['thigh','الفخذ']].map(([n,l])=>`<div class="field"><label>${l} (سم)</label><input type="number" step="0.1" min="1" max="250" name="${n}" placeholder="اختياري"></div>`).join('')}<div class="full"><button class="button">حفظ القياسات</button></div></form></div><div class="card"><h3>آخر القياسات</h3>${arr.length?Object.entries(arr[0]).filter(([k,v])=>k!=='date'&&v!=null).map(([k,v])=>`<div class="meal"><strong>${({waist:'البطن',chest:'الصدر',lowerWaist:appLanguage==='en'?'Lower waist':'الخصر تحت البطن',hips:'الحوض',arm:'الذراع',thigh:'الفخذ'})[k]}</strong><b>${fmt(v)} سم</b></div>`).join(''):'<div class="empty">ما سجلت قياسات للحين</div>'}</div></div><div class="sectionHead"><h2>سجل القياسات</h2></div><div class="card">${arr.length?arr.map(x=>`<div class="meal"><div><strong>${safe(x.date)}</strong><small>${Object.entries(x).filter(([k,v])=>k!=='date'&&v!=null).map(([k,v])=>`${({waist:'البطن',chest:'الصدر',lowerWaist:appLanguage==='en'?'Lower waist':'الخصر تحت البطن',hips:'الحوض',arm:'الذراع',thigh:'الفخذ'})[k]}: ${fmt(v)} سم`).join(' · ')}</small></div><button class="button ghost" onclick="deleteMeasure('${safe(x.date)}')">حذف</button></div>`).join(''):'<div class="empty">سجّل قياساتك الأولى</div>'}</div>`}
function coachPage(){return `<div class="card"><h3>راجع برنامجك مع ChatGPT</h3><p class="subtle">سجّل بياناتك هنا، ثم ارجع لمحادثتك واطلب مراجعة التطبيق. تقدر أيضاً تنسخ الملخص وتلصقه في ChatGPT. التحليل يتم في المحادثة ضمن حدود حسابك.</p><button class="button" onclick="copyCoachSummary()">نسخ ملخصي لـChatGPT</button><p id="copyStatus" class="hint" role="status"></p><div class="field"><label for="coachSummary">ملخص بياناتك للمراجعة</label><textarea id="coachSummary" readonly rows="14">${safe(coachSummary())}</textarea></div><p class="hint">الصور لا تدخل في النص المنسوخ؛ أرفق صور الأجهزة في المحادثة عند الحاجة. لا يتم إرسال بياناتك تلقائياً.</p></div>`}
function azmNutritionTargets(){
 const p=state.profile,prefs=azmFoodPreferencesForTargets();
 const weight=Number(latest()?.weight??prefs.weight),age=Number(p.age??prefs.age),height=Number(p.height??prefs.height);
 const sex=p.nutritionSex||prefs.sex,days=Number(p.trainingDays??prefs.training?.length),activity=Number(p.nutritionActivity??prefs.activity??1.2);
 if(!(weight>=30&&weight<=350&&height>=120&&height<=230&&age>=18&&age<=100&&['male','female'].includes(sex)&&Number.isInteger(days)&&days>=0&&days<=7&&[1.2,1.35,1.5].includes(activity)))return null;
 const primary=azmGymGoalSettings({}).primary;
 const goal=primary==='fat'?weight-1:primary==='muscle'?weight+1:Number(p.goalWeight||prefs.goal||weight);
 const targets=azmCalorieTargets({weight,height,age,sex,goal,activity,training:Array(days).fill(0)});
 const calories=Math.round((targets.training*days+targets.rest*(7-days))/70)*10;
 const protein=Math.round(weight*(days?(primary==='muscle'||primary==='strength'?1.8:primary==='fat'?1.7:1.4):1.2));
 return {calories,protein};
}
function azmFoodPreferencesForTargets(){
 return state.profile.azmFoodPreferences||Object.entries(state.mealWeeks||{}).sort(([a],[b])=>b.localeCompare(a)).find(([,week])=>week.preferences?.sex)?.[1].preferences||{};
}
function azmNutritionSettings(){
 const p=state.profile,prefs=azmFoodPreferencesForTargets(),en=appLanguage==='en',targets=getMealWeek(weekStart(dateNow()))?.nutritionTargets;
 const sex=p.nutritionSex||prefs.sex||'',activity=Number(p.nutritionActivity??prefs.activity??1.2);
 return `<label class="field">${en?'Sex for calorie estimate':'الجنس لحسبة السعرات'}<select name="nutritionSex" required><option value="">${en?'Choose':'اختَر'}</option><option value="male"${sex==='male'?' selected':''}>${en?'Male':'ذكر'}</option><option value="female"${sex==='female'?' selected':''}>${en?'Female':'أنثى'}</option></select></label>
 <label class="field">${en?'Activity outside training':'النشاط خارج التمرين'}<select name="nutritionActivity">${[[1.2,'أغلب اليوم جلوس','Mostly seated'],[1.35,'حركة خفيفة','Light activity'],[1.5,'حركة كثيرة','Active day']].map(([n,ar,english])=>`<option value="${n}"${n===activity?' selected':''}>${en?english:ar}</option>`).join('')}</select></label>
 <div class="full"><strong>${en?'Weekly meal plan targets':'أهداف جدول الأكل لهذا الأسبوع'}</strong><p class="hint">${targets?`${fmt(targets.calories)} ${en?'kcal':'سعرة'} · ${fmt(targets.protein)} ${en?'g protein':'غ بروتين'}`:(en?'Targets are set with the weekly meal plan.':'الأهداف تنحسب مع جدول الأكل الأسبوعي.')}</p></div>`;
}
function settingsPage(){const p=state.profile;return `${languageSettings()}<div class="card" style="margin-bottom:16px"><h3>تحديث التطبيق</h3><p class="hint">احفظ أي تعديلات أولاً، ثم اضغط الزر لتحميل أحدث نسخة بدون إغلاق التطبيق. يحتاج اتصالاً بالإنترنت.</p><button class="button secondary" onclick="refreshApp()">تحديث التطبيق</button><div id="refreshConfirm" hidden><p class="hint">سيُعاد تحميل التطبيق. التعديلات غير المحفوظة ستضيع. هل حفظت تعديلاتك وتريد المتابعة؟</p><div class="flex"><button class="button" onclick="refreshApp(true)">حفظت تعديلاتي، حدّث الآن</button><button class="button ghost" onclick="document.getElementById('refreshConfirm').hidden=true">إلغاء</button></div></div></div><div class="two"><div class="card"><h3>الملف الشخصي والأهداف</h3><form class="formGrid" onsubmit="saveSettings(event)">${[['age','العمر','سنة'],['height','الطول','سم'],['goalWeight','الوزن المستهدف','كجم'],['trainingDays','أيام النادي أسبوعياً','يوم']].map(([n,l,u])=>`<div class="field"><label>${l} (${u})</label><input name="${n}" type="number" step="${n==='goalWeight'?'0.1':'1'}" min="${n==='trainingDays'?0:1}" ${n==='trainingDays'?'max="7"':''} value="${p[n]??''}" required></div>`).join('')}${azmNutritionSettings()}<div class="field"><label>وقت النادي</label><input name="trainingTime" type="time" value="${p.trainingTime}"></div><div class="field"><label>وقت أول وجبة</label><input name="firstMeal" type="time" value="${p.firstMeal}"></div><div class="full"><button class="button">حفظ الإعدادات</button></div></form></div><div class="stack"><div class="card"><h3>حسابك</h3><button class="button secondary" onclick="signOut()">تسجيل الخروج</button>
</div>
<div class="card">
  <h3>نقل القياسات القديمة</h3>
  <p class="subtle">
    نقل القياسات المحفوظة على هذا الجهاز إلى Supabase
  </p>
  
<button type="button" class="button secondary" onclick="migrateOldMeasurements()">نقل القياسات إلى السحابة</button>

</div>
<div class="card"><h3>نسخة احتياطية</h3>
<p class="subtle">تُزامَن الأوزان والقياسات والإعدادات والتمارين عند تسجيل الدخول والاتصال بالإنترنت. ويمكنك تصدير نسخة احتياطية من بياناتك.</p><div class="flex"><button class="button secondary" onclick="exportData()">تصدير البيانات</button><label class="button ghost" style="cursor:pointer">استيراد ملف <input type="file" accept="application/json" hidden onchange="importData(event)"></label></div></div><div class="card"><h3>الخصوصية والتنبيهات</h3><p class="subtle">لا تُرسل بياناتك إلى ChatGPT تلقائياً. انسخ الملخص أو شارك الصور بنفسك عند طلب المراجعة. لا توجد تنبيهات آلية في الخلفية.</p></div></div></div>`}
function render(){if(!accountId||accountLoad)return;const targets=getMealWeek(weekStart(dateNow()))?.nutritionTargets;if(targets)Object.assign(state.profile,targets);document.getElementById('todayLabel').textContent=new Date().toLocaleDateString(appLocale(),{timeZone:'Asia/Kuwait',weekday:'long',day:'numeric',month:'long',year:'numeric'});document.getElementById('pageTitle').textContent=items.find(x=>x[0]===page)[2];document.getElementById('view').innerHTML=({dashboard,weight:weightPage,food:foodPage,measure:measuresPage,training:trainingPage,insights:insightsPage,coach:coachPage,settings:settingsPage})[page]();localizeUI();hydrateTrainingPhotoImages?.();}

async function addWeight(e) {
  e.preventDefault();

  const form = e.target;
  const f = new FormData(form);
  const date = f.get("date");
  const weight = Number(f.get("weight"));

  if (!Number.isFinite(weight) || weight < 30 || weight > 350) {
    alert("تأكد من الوزن");
    return;
  }

  const { data: { user }, error: authError } =
    await supabaseClient.auth.getUser();

  if (authError || !user) {
    alert("سجّل الدخول أولاً");
    return;
  }

  const { data: existing, error: lookupError } =
    await supabaseClient
      .from("weight_logs")
      .select("id")
      .eq("user_id", user.id)
      .eq("log_date", date)
      .limit(1);

  if (lookupError) {
    alert("تعذر فحص الوزن: " + lookupError.message);
    return;
  }

  const record = {
    user_id: user.id,
    log_date: date,
    weight_kg: weight
  };

  let result;

  if (existing.length > 0) {
    result = await supabaseClient
      .from("weight_logs")
      .update({ weight_kg: weight })
      .eq("id", existing[0].id)
      .eq("user_id", user.id)
      .select();
  } else {
    result = await supabaseClient
      .from("weight_logs")
      .insert(record)
      .select();
  }

  if (result.error || !result.data?.length) {
    alert(
      "تعذر حفظ الوزن: " +
      (result.error?.message || "لم يتم تأكيد الحفظ")
    );
    return;
  }

  state.weights = state.weights.filter(
    x => x.date !== date
  );

  state.weights.push({ date, weight });
  save();
  render();

  alert("تم حفظ الوزن في Supabase بنجاح");
}


async function deleteWeight(date) {
  if (!confirm("تحذف تسجيل الوزن؟")) return;

  const { data: { user }, error: authError } =
    await supabaseClient.auth.getUser();

  if (authError || !user) {
    alert("سجّل الدخول أولاً");
    return;
  }

  const { data, error } = await supabaseClient
    .from("weight_logs")
    .delete()
    .eq("user_id", user.id)
    .eq("log_date", date)
    .select("id");

  if (error) {
    alert("تعذر حذف الوزن: " + error.message);
    return;
  }

  if (!data?.length) {
    alert("ما لقينا الوزن بالسحابة. ما تم الحذف.");
    return;
  }

  state.weights = state.weights.filter(
    x => x.date !== date
  );

  save();
  render();

  alert("تم حذف الوزن من Supabase بنجاح");
}


async function addMeasures(e) {
  e.preventDefault();

  const form = e.target;
  const f = new FormData(form);
  const obj = { date: f.get("date") };

  for (const k of ["waist", "chest", "lowerWaist", "hips", "arm", "thigh"]) {
    if (f.get(k) !== "") {
      const n = Number(f.get(k));
      if (!Number.isFinite(n) || n <= 0 || n > 250) {
        alert("تأكد من القياسات");
        return;
      }
      obj[k] = n;
    }
  }

  if (Object.keys(obj).length === 1) {
    alert("أدخل قياس واحد على الأقل");
    return;
  }

  const { data: { user }, error: authError } =
    await supabaseClient.auth.getUser();

  if (authError || !user) {
    alert("سجّل الدخول أولاً");
    return;
  }

  const { data: existing, error: lookupError } =
    await supabaseClient
      .from("body_measurements")
      .select("id")
      .eq("user_id", user.id)
      .eq("log_date", obj.date)
      .limit(1);

  if (lookupError) {
    alert("تعذر فحص القياسات: " + lookupError.message);
    return;
  }

  const record = {
    user_id: user.id,
    log_date: obj.date,
    waist_cm: obj.waist,
    chest_cm: obj.chest,
    lower_waist_cm: obj.lowerWaist,
    hip_cm: obj.hips,
    arm_cm: obj.arm,
    thigh_cm: obj.thigh
  };

  let result;

  if (existing.length > 0) {
    result = await supabaseClient
      .from("body_measurements")
      .update({
        waist_cm: record.waist_cm,
        chest_cm: record.chest_cm,
        lower_waist_cm: record.lower_waist_cm,
        hip_cm: record.hip_cm,
        arm_cm: record.arm_cm,
        thigh_cm: record.thigh_cm
      })
      .eq("id", existing[0].id)
      .eq("user_id", user.id)
      .select("id");
  } else {
    result = await supabaseClient
      .from("body_measurements")
      .insert(record)
      .select("id");
  }

  if (result.error || !result.data?.length) {
    alert(
      "تعذر حفظ القياسات: " +
      (result.error?.message || "لم يتم تأكيد الحفظ")
    );
    return;
  }

  const priorMeasurement=state.measurements.find(x=>x.date===obj.date);
  state.measurements = state.measurements.filter(
    x => x.date !== obj.date
  );
  state.measurements.push({...priorMeasurement,...obj});
  save();
  render();

  alert("تم حفظ القياسات في Supabase بنجاح");
}


async function deleteMeasure(date) {
  if (!confirm("تحذف القياسات؟")) return;

  const { data: { user }, error: authError } =
    await supabaseClient.auth.getUser();

  if (authError || !user) {
    alert("سجّل الدخول أولاً");
    return;
  }

  const { data, error } = await supabaseClient
    .from("body_measurements")
    .delete()
    .eq("user_id", user.id)
    .eq("log_date", date)
    .select("id");

  if (error) {
    alert("تعذر حذف القياسات: " + error.message);
    return;
  }

  if (!data?.length) {
    alert("ما لقينا القياس بالسحابة. ما تم الحذف.");
    return;
  }

  state.measurements = state.measurements.filter(
    x => x.date !== date
  );

  save();
  render();

  alert("تم حذف القياسات من Supabase بنجاح");
}

async function toggleMeal(d,i,v){
  state.done[d+'-'+i]=v;
  save();
  render();
  await saveCloudSettings();
}
function selectDay(d){selectedDay=d;render()}async function openDay(d){
  state.openDay = state.openDay === d ? null : d;
  save();
  render();
  await saveCloudSettings();
}async function setCurrentDay(d){
  state.day=d;
  save();
  render();
  await saveCloudSettings();
}async function advanceDay(){
  state.day = state.day === 7 ? 1 : state.day + 1;
  selectedDay = state.day;
  save();
  render();
  await saveCloudSettings();
}
async function saveSettings(e) {
  e.preventDefault();
  const f = new FormData(e.target);

  for (const k of ['age', 'height', 'goalWeight', 'trainingDays']) {
    state.profile[k] = Number(f.get(k));
  }

  state.profile.nutritionSex=f.get('nutritionSex');
  state.profile.nutritionActivity=Number(f.get('nutritionActivity'));
 for (const k of ['trainingTime', 'firstMeal']) { 
    state.profile[k] = f.get(k);
  }
   save();
  render();

  await saveCloudSettings();
} 

function exportData(){const blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'});const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='my-nutrition-coach-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),500)}
async function importData(e){const file=e.target.files?.[0];if(!file)return;try{const obj=JSON.parse(await file.text());if(!obj.profile||!Array.isArray(obj.weights)||!Array.isArray(obj.measurements))throw Error();if(!confirm('استيراد الملف يستبدل البيانات الحالية. تبي تكمل؟'))return;state={...initial,...obj};save();render()}catch{alert('ملف النسخة الاحتياطية غير صالح')}}


const SUPABASE_URL = "https://xitctlzolmylyprzttur.supabase.co";

const SUPABASE_PUBLISHABLE_KEY =
  "sb_publishable_NxDgXdO5AnzLl_0hH5MG4g_C4kyDRg_";

const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY
);

async function signUp(email, password) {
  const { data, error } = await supabaseClient.auth.signUp({
    email,
    password
  });

  if (error) {
    alert("خطأ في إنشاء الحساب: " + error.message);
    return;
  }

  alert("تم إرسال رسالة تأكيد إلى بريدك الإلكتروني إذا كان التأكيد مطلوباً.");
}

async function signIn(email, password) {
  const { error } = await supabaseClient.auth.signInWithPassword({
    email,
    password
  });

  if (error) {
    alert("خطأ في تسجيل الدخول: " + error.message);
    return;
  }

  alert("تم تسجيل الدخول بنجاح");
}

async function signOut() {
  const { error } = await supabaseClient.auth.signOut();

  if (error) {
    alert("تعذر تسجيل الخروج: " + error.message);
    return;
  }

  resetAccount();
  showLogin();
  alert("تم تسجيل الخروج");
}

function showLogin() {
  for(const id of ["desktopNav","mobileNav"])document.getElementById(id).replaceChildren();
  document.getElementById("view").innerHTML = `
    <div class="card" style="max-width:420px;margin:40px auto">
      <h2>تسجيل الدخول</h2>
      <p>سجّل دخولك لمزامنة بياناتك بين أجهزتك.</p>

      <form id="loginForm" class="formGrid">
        <div class="field full">
          <label>البريد الإلكتروني</label>
          <input type="email" name="email" required>
        </div>

        <div class="field full">
          <label>كلمة المرور</label>
          <input type="password" name="password"
                 minlength="6" required>
        </div>

        <div class="full flex">
          <button class="button" type="submit">
            تسجيل الدخول
          </button>
          <button class="button secondary"
                  type="button" id="signupBtn">
            إنشاء حساب
          </button>
        </div>
      </form>
    </div>
  `;

  const form = document.getElementById("loginForm");

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const data = new FormData(form);
    await signIn(data.get("email"), data.get("password"));
  });

  document.getElementById("signupBtn").onclick = async () => {
    const data = new FormData(form);
    if (!form.reportValidity()) return;
    await signUp(data.get("email"), data.get("password"));
  };
}


function resetAccount(){
 accountId=null;
 accountLoad=null;
 state=structuredClone(initial);
 cloudSettingsExtras={};
 page='dashboard';
 if(typeof trainingDate!=='undefined')trainingDate='';
 if(typeof trainingPhoto!=='undefined')trainingPhoto='';
}
async function activateAccount(userId){
 if(accountId===userId)return;
 resetAccount();
 accountId=userId;
 try{const cached=JSON.parse(localStorage.getItem(KEY+':'+userId)||'null');
  if(cached)state={...state,...cached,profile:{...initial.profile,...cached.profile}};
 }catch{}
 for(const id of ['desktopNav','mobileNav'])document.getElementById(id).replaceChildren();
 document.getElementById('view').textContent='جاري تحميل بيانات حسابك…';
 const load=Promise.all([loadCloudWeights(userId),loadCloudMeasurements(userId),loadCloudSettings(userId)]);
 accountLoad=load;
 try{await load;}finally{
  if(accountId===userId&&accountLoad===load){
   accountLoad=null;
   selectedWeek=Object.keys(state.mealWeeks||{}).sort().at(-1)||weekStart(dateNow());
   selectedMealDate=selectedWeek;
   nav();
   render();
  }
 }
}
let authGeneration=0;
async function startAuth(){
 const generation=authGeneration;
 const {data}=await supabaseClient.auth.getUser();
 if(generation!==authGeneration)return;
 if(data?.user)await activateAccount(data.user.id);
 else showLogin();
}
supabaseClient.auth.onAuthStateChange((event,session)=>{
 if(event==='SIGNED_OUT'){
  authGeneration++;
  resetAccount();
  showLogin();
 }else if(event==='SIGNED_IN'&&session?.user&&session.user.id!==accountId){
  const generation=++authGeneration;
  setTimeout(()=>{if(generation===authGeneration)activateAccount(session.user.id);},0);
 }
});

startAuth();

async function loadCloudWeights(userId) {
  const { data, error } = await supabaseClient
    .from("weight_logs")
    .select("log_date, weight_kg")
    .eq("user_id", userId)
    .order("log_date", { ascending: true });

  if(accountId!==userId)return;
  if (error) {
    console.error("Weight sync error:", error.message);
    alert("تعذر تحميل الأوزان من السحابة");
    return;
  }

  const cloudWeights = data.map(row => ({
    date: row.log_date,
    weight: Number(row.weight_kg)
  }));

  
  // Supabase هو المصدر الأساسي للأوزان
  // السجلات المحذوفة من السحابة لا ترجع من الجهاز
  state.weights = cloudWeights.sort(
    (a, b) => a.date.localeCompare(b.date)
  );


  save();
}
async function migrateOldMeasurements() {
  const { data: { user }, error: authError } =
    await supabaseClient.auth.getUser();
  if (authError || !user) {
    alert("سجّل الدخول أولاً");
    return;
  }

  const oldMeasurements = state.measurements || [];

  if (!oldMeasurements.length) {
    alert("ما فيه قياسات محلية للنقل");
    return;
  }

  const { data: cloudRows, error: readError } =
    await supabaseClient
      .from("body_measurements")
      .select("log_date")
      .eq("user_id", user.id);

  if (readError) {
    alert("تعذر فحص القياسات: " + readError.message);
    return;
  }

  const existingDates = new Set(
    cloudRows.map(row => row.log_date)
  );

  const rows = oldMeasurements
    .filter(item => !existingDates.has(item.date))
    .map(item => ({
      user_id: user.id,
      log_date: item.date,
      waist_cm: item.waist ?? null,
      chest_cm: item.chest ?? null,
      lower_waist_cm: item.lowerWaist ?? null,
      hip_cm: item.hips ?? null,
      arm_cm: item.arm ?? null,
      thigh_cm: item.thigh ?? null
    }));

  if (!rows.length) {
    alert("كل تواريخ القياسات موجودة بالسحابة مسبقاً");
    return;
  }

  const { data, error } = await supabaseClient
    .from("body_measurements")
    .insert(rows)
    .select("id");

  if (error) {
    alert("فشل نقل القياسات: " + error.message);
    return;
  }

  alert("تم نقل " + data.length + " سجل قياسات بنجاح");
}

  
async function loadCloudMeasurements(userId) {
  const { data, error } = await supabaseClient
    .from("body_measurements")
    .select("log_date, waist_cm, chest_cm, lower_waist_cm, hip_cm, arm_cm, thigh_cm")
    .eq("user_id", userId)
    .order("log_date", { ascending: true });

  if(accountId!==userId)return;
  if (error) {
    console.error("Measurements sync error:", error.message);
    alert("تعذر تحميل القياسات من السحابة");
    return;
  }

  const cloudMeasurements = data.map(row => {
    const item = { date: row.log_date };

    const fields = {
      waist: row.waist_cm,
      chest: row.chest_cm,
      lowerWaist: row.lower_waist_cm,
      hips: row.hip_cm,
      arm: row.arm_cm,
      thigh: row.thigh_cm
    };

    for (const [key, value] of Object.entries(fields)) {
      if (value !== null && value !== undefined) {
        item[key] = Number(value);
      }
    }

    return item;
  });

  
  
  // Supabase هو المصدر الأساسي للقياسات
  state.measurements = cloudMeasurements.sort(
    (a, b) => a.date.localeCompare(b.date)
  );
  
  save();
}

let cloudSettingsExtras={};
let cloudWriteQueue=Promise.resolve();
function saveCloudSettings(){
 const owner=accountId;
 const task=cloudWriteQueue.then(()=>owner&&owner===accountId?writeCloudSettings(owner):false).catch(()=>{alert('تم الحفظ على الجهاز، لكن الاتصال بالسحابة تعذّر. حاول الحفظ مجدداً عند رجوع الاتصال.');return false;});
 cloudWriteQueue=task;return task;
}
async function writeCloudSettings(owner) {
  const { data: { user }, error: authError } =
    await supabaseClient.auth.getUser();

  if (authError || user?.id!==owner || accountId!==owner) {
    alert("سجّل الدخول أولاً");
    return;
  }

  const { error } = await supabaseClient
    .from("coach_settings")
    .upsert({
      user_id: user.id,
      settings: {
        ...cloudSettingsExtras,
        training: state.training || {},
        trainingRoutines: state.trainingRoutines || {},
        mealWeeks: state.mealWeeks || {},
        mealDone: state.mealDone || {},
        mealSwaps: state.mealSwaps || {},
        profile: state.profile,
        day: state.day,
        openDay: state.openDay,
        done: state.done
      },
      updated_at: new Date().toISOString()
    }, { onConflict: "user_id" });

  if (error) {
    alert("تم الحفظ على الجهاز، لكن تعذرت المزامنة: " + error.message);
    return false;
  }

  return true;
}



async function loadCloudSettings(userId) {
  const { data, error } = await supabaseClient
    .from("coach_settings")
    .select("settings")
    .eq("user_id", userId)
    .maybeSingle();

  if(accountId!==userId)return;
  if (error) {
    alert("تعذر تحميل الإعدادات: " + error.message);
    return;
  }

  if (!data?.settings) {cloudSettingsExtras={};state.training={};state.trainingRoutines={};state.mealWeeks={};state.mealDone={};state.mealSwaps={};return;}

  const s = data.settings;
  cloudSettingsExtras=s;
  state.mealWeeks=s.mealWeeks||{};state.mealDone=s.mealDone||{};state.mealSwaps=s.mealSwaps||{};
  state.training = s.training && typeof s.training === "object" ? s.training : {};
  state.trainingRoutines=s.trainingRoutines||{};

  if (s.profile) {
    state.profile = { ...state.profile, ...s.profile };
  }

  if (s.day !== undefined) state.day = s.day;
  if (s.openDay !== undefined) state.openDay = s.openDay;
  if (s.done) state.done = s.done;

  selectedDay = state.day;
  save();
  if(typeof migrateLegacyTrainingPhotos==='function')await migrateLegacyTrainingPhotos();
}

function refreshApp(confirmed=false){
 if(navigator.onLine===false)return alert('أنت غير متصل بالإنترنت. اتصل ثم جرّب التحديث.');
 if(!confirmed){document.getElementById('refreshConfirm').hidden=false;return;}
 const url=new URL(window.location.href);url.searchParams.set('_refresh',String(Date.now()));window.location.replace(url.href);
}
