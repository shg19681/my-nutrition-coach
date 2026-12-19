const azmFreeCopy=(ar,en)=>appLanguage==='en'?en:ar;
let azmFreeDate='';
let azmFreeParts=[];
let azmFreeResults=[];
let azmFreeSearchId=0;
let azmFreeRecipeName='';

function azmFreeJournal(){
 return state.freeFood||={};
}
function azmFreeNutrition(parts){
 return parts.reduce((sum,part)=>({
  calories:sum.calories+part.calories*part.grams/100,
  protein:sum.protein+part.protein*part.grams/100
 }),{calories:0,protein:0});
}
function azmFreeNumbers({calories,protein}){
 return fmt(Math.round(calories))+' '+azmFreeCopy('سعرة','kcal')+' · '+fmt(Math.round(protein*10)/10)+' '+azmFreeCopy('غ بروتين','g protein');
}
function azmFreeFoodPage(){
 const date=azmFreeDate||dateNow(),journal=azmFreeJournal();
 const entries=journal.days?.[date]||[];
 const totals=azmFreeNutrition(entries.flatMap(entry=>entry.parts));
 const targets=azmNutritionTargets();
 const label=(ar,en)=>safe(azmFreeCopy(ar,en));
 return `<div class="card"><h3>${label('الأكل الحر','Flexible eating')}</h3>
 <label class="field">${label('تاريخ السجل','Log date')}<input type="date" value="${safe(date)}" max="${dateNow()}" onchange="if(this.value){azmFreeDate=this.value;render()}"></label>
 <p><strong>${label('المسجّل اليوم','Logged for the day')}</strong> · ${azmFreeNumbers(totals)}</p>
 ${targets?`<p><strong>${label('الهدف اليومي التقديري','Estimated daily target')}</strong> · ${azmFreeNumbers(targets)}</p>`:`<p class="hint">${label('لحساب هدفك، سجّل وزنك وكمّل بيانات الجسم والنشاط في الإعدادات.','Log your weight and complete your profile and activity settings to see your targets.')}</p>`}
 </div>
 <div class="card"><h3>${label('إضافة أكل','Log food')}</h3>
 <form class="formGrid" onsubmit="azmFreeSearch(event)">
 <label class="field">${label('ابحث عن طعام أو منتج','Search foods or products')}<input name="query" required maxlength="100" placeholder="${label('مثال: chicken breast cooked','Example: chicken breast cooked')}"></label>
 <label class="field">${label('التصنيف','Category')}<select name="type"><option value="">${label('الكل','All')}</option><option value="Foundation,SR Legacy">${label('مكونات أساسية','Basic ingredients')}</option><option value="Survey (FNDDS)">${label('أطباق جاهزة','Prepared dishes')}</option><option value="Branded">${label('منتجات تجارية','Branded products')}</option></select></label>
 <button class="button secondary">${label('بحث بمكتبة USDA','Search USDA catalog')}</button>
 <p class="hint">${label('الأسماء في قاعدة USDA غالباً بالإنجليزي. اختَر النيّ أو المطبوخ حسب الوزن اللي سجلته.','USDA food names are usually in English. Match raw or cooked to how you weighed it.')}</p>
 </form>
 <div data-free-results aria-live="polite"></div>
 <details><summary>${label('إضافة من الملصق الغذائي','Add from a nutrition label')}</summary>
 <form class="formGrid" onsubmit="azmFreeAddPart(event)">
 <label class="field">${label('اسم المكوّن أو الطبق','Ingredient or dish name')}<input name="name" required maxlength="120"></label>
 <label class="field">${label('الوزن بالغرام','Weight in grams')}<input name="grams" type="number" step="0.1" min="0.1" max="30000" required></label>
 <label class="field">${label('سعرات لكل ١٠٠ غ','Calories per 100 g')}<input name="calories" type="number" min="0" max="1000" step="any" required></label>
 <label class="field">${label('بروتين لكل ١٠٠ غ','Protein per 100 g')}<input name="protein" type="number" min="0" max="100" step="any" required></label>
 <button class="button secondary">${label('أضف للسلة','Add ingredient')}</button>
 </form></details>
 <div data-free-parts>${azmFreePartsHtml()}</div>
 </div>
 <div class="card"><h3>${label('سجل الأكل','Food log')}</h3>
 ${entries.map((entry,index)=>`<details><summary>${safe(entry.name)} · ${azmFreeNumbers(azmFreeNutrition(entry.parts))}</summary>
 <ul>${entry.parts.map(part=>`<li>${safe(part.name)} · ${fmt(part.grams)} ${label('غ','g')} · ${azmFreeNumbers(azmFreeNutrition([part]))}</li>`).join('')}</ul>
 <button type="button" class="button ghost" onclick="azmFreeRemove(${index})">${label('حذف التسجيل','Delete entry')}</button></details>`).join('')||`<p class="hint">${label('ما فيه أكل مسجل لهاليوم.','No food logged for this date.')}</p>`}
 </div>`;
}
function azmFreePartsHtml(){
 if(!azmFreeParts.length)return '';
 return `<ul>${azmFreeParts.map((part,index)=>`<li>${safe(part.name)} · ${fmt(part.grams)} ${azmFreeCopy('غ','g')} · ${azmFreeNumbers(azmFreeNutrition([part]))}
 <button type="button" class="button ghost" onclick="azmFreeParts.splice(${index},1);azmFreeRenderParts()">${azmFreeCopy('شيل المكوّن','Remove ingredient')}</button></li>`).join('')}</ul>
 <p>${azmFreeNumbers(azmFreeNutrition(azmFreeParts))}</p>
 <form class="formGrid" onsubmit="azmFreeSaveEntry(event)">
 <label class="field">${azmFreeCopy('اسم الوجبة أو الوصفة','Meal or recipe name')}<input name="dish" maxlength="120" value="${safe(azmFreeRecipeName)}" placeholder="${azmFreeCopy('مثال: برياني دجاج','Example: Chicken biryani')}"></label>
 <label class="field">${azmFreeCopy('وزن الطبخة النهائي بالغرام (اختياري)','Final cooked recipe weight in grams (optional)')}<input name="yield" type="number" min="0.1" max="30000" step="0.1"></label>
 <label class="field">${azmFreeCopy('الكمية اللي أكلتها بالغرام من الطبخة','Grams eaten from the cooked recipe')}<input name="portion" type="number" min="0.1" max="30000" step="0.1"></label>
 <button class="button">${azmFreeCopy('سجّل الوجبة','Log meal')}</button><p class="hint" role="status"></p></form>`;
}
function azmFreeRenderParts(){
 const parts=document.querySelector('[data-free-parts]');
 if(parts)parts.innerHTML=azmFreePartsHtml();
}
const azmFreeArabicSearch=[
 [/سبانخ/,'spinach raw'],[/بقدونس|معدنوس/,'parsley fresh'],[/كزبرة|كزبره/,'cilantro raw'],
 [/ورقيات|خضرة|خضره|خضار ورقية/,'leafy greens'],
 [/كباب.*دجاج|دجاج.*كباب/,'chicken kebab'],
 [/كباب.*غنم|كباب.*خروف|كباب.*لحم|كباب|كفت[هة]/,'kebab'],
 [/برياني.*دجاج|دجاج.*برياني/,'chicken biryani'],
 [/برياني/,'biryani'],[/شاورما/,'shawarma'],[/فلافل/,'falafel'],[/حمص/,'hummus'],
 [/عدس/,'lentils'],[/تمر/,'dates'],[/رز|ارز|أرز|عيش/,'rice']
];
const azmKebabReference={
 name:'Beef kebabs, Mediterranean recipe',arName:'كباب لحم بقري',
 category:'USDA FDC 2478214',brand:'Wal-Mart Stores, Inc.',
 calories:196,protein:17,source:'USDA FDC',sourceId:2478214
};
const azmFreeGreens=[
 {name:'Spinach, raw',arName:'سبانخ نيّة',calories:23,protein:2.86,source:'USDA SR',sourceId:11457},
 {name:'Parsley, fresh',arName:'بقدونس طازج',calories:36,protein:2.97,source:'USDA SR',sourceId:11297},
 {name:'Cilantro leaves, raw',arName:'كزبرة خضراء نيّة',calories:23,protein:2.13,source:'USDA SR',sourceId:11165}
];
function azmFreeStartHerbStew(){
 azmFreeRecipeName=azmFreeCopy('مرق شبزي','Ghormeh sabzi');
 const form=document.querySelector('form[onsubmit="azmFreeSearch(event)"]');
 form.elements.query.value=azmFreeCopy('خضرة','leafy greens');
 form.elements.type.value='';
 form.requestSubmit();
}
function azmFreeShowResults(out){
 out.innerHTML=azmFreeResults.map((food,index)=>`<form class="meal" onsubmit="azmFreeAddPart(event,${index})">
  <div><strong>${safe(azmFreeCopy(food.arName||food.name,food.name))}</strong><small>${safe([food.category||food.source,food.brand].filter(Boolean).join(' · '))} · ${azmFreeNumbers(food)} / 100 g</small></div>
  <label class="field">${azmFreeCopy('الوزن بالغرام','Weight in grams')}<input name="grams" type="number" min="0.1" max="30000" step="0.1" required></label>
  <button class="button secondary">${azmFreeCopy('أضف','Add')}</button></form>`).join('')||azmFreeCopy('ما لقينا نتيجة بالسعرات والبروتين. جرّب اسم ثاني أو أدخل بيانات الملصق.','No result with both nutrients. Try another name or enter the label values.');
}
async function azmFreeSearch(event){
 event.preventDefault();
 const data=new FormData(event.currentTarget),out=document.querySelector('[data-free-results]');
 const id=++azmFreeSearchId;
 const original=String(data.get('query')).trim();
 const query=azmFreeArabicSearch.find(([pattern])=>pattern.test(original))?.[1]||original;
 if(/شبزي|سبزي|ghormeh|gormeh/i.test(original)){
  azmFreeResults=[];
  out.innerHTML=`<div class="meal"><div><strong>${azmFreeCopy('مرق شبزي','Ghormeh sabzi')}</strong>
  <small>${azmFreeCopy('احسبها كوصفة: أضف الخضرة واللحم والزيت والفاصوليا إذا استخدمتها. بعدها سجّل وزن القدر بعد الطبخ ووزن حصتك.','Build a recipe from your herbs, meat, oil and beans if used. Then enter the cooked batch weight and your portion.')}</small></div>
  <button type="button" class="button secondary" onclick="azmFreeStartHerbStew()">${azmFreeCopy('ابدأ وصفة مرق شبزي','Start ghormeh sabzi recipe')}</button></div>`;
  return;
 }
 const type=data.get('type');
 const kebab=/^(كباب|كفت[هة]|kebabs?)$/i.test(original)&&(!type||type==='Branded');
 const green=/^(خضرة|خضره|ورقيات|خضار ورقية|leafy greens)$/i.test(original);
 const greens=!type||type==='Foundation,SR Legacy'?azmFreeGreens.filter(food=>green||food.arName.startsWith(original)||food.name.toLowerCase().startsWith(original.toLowerCase())):[];
 azmFreeResults=kebab?[azmKebabReference]:greens;
 if(azmFreeResults.length)azmFreeShowResults(out);
 else out.textContent=azmFreeCopy('جاري البحث…','Searching…');
 const request=new URL('https://api.nal.usda.gov/fdc/v1/foods/search');
 request.search=new URLSearchParams({api_key:'DEMO_KEY',query,pageSize:'18'});
 if(type)request.searchParams.set('dataType',type);
 try{
  const response=await fetch(request);
  if(!response.ok)throw Error('Catalog request failed');
  const payload=await response.json();
  if(id!==azmFreeSearchId||!out.isConnected)return;
  const results=(payload.foods||[]).flatMap(food=>{
   const nutrient=(...ids)=>food.foodNutrients?.find(n=>ids.includes(n.nutrientId))?.value;
   const calories=nutrient(1008)??nutrient(2048,2047),protein=nutrient(1003);
   return typeof food.description==='string'&&Number.isFinite(calories)&&Number.isFinite(protein)
    ?[{name:food.description,category:String(food.foodCategory||food.dataType||''),brand:String(food.brandName||food.brandOwner||''),calories,protein,source:'USDA FDC',sourceId:food.fdcId}]:[];
  });
  azmFreeResults=[...azmFreeResults,...results.filter(food=>!kebab||food.sourceId!==azmKebabReference.sourceId)];
  azmFreeShowResults(out);
 }catch{
  if(id===azmFreeSearchId&&out.isConnected&&!azmFreeResults.length)out.textContent=azmFreeCopy('البحث غير متاح الحين. تقدر تضيف من الملصق الغذائي.','Search is temporarily unavailable. You can enter nutrition label values.');
 }
}
function azmFreeAddPart(event,index){
 event.preventDefault();
 const data=new FormData(event.currentTarget);
 const food=index===undefined?{name:String(data.get('name')).trim(),calories:Number(data.get('calories')),protein:Number(data.get('protein')),source:'Label'}:azmFreeResults[index];
 const grams=Number(data.get('grams'));
 if(!food?.name||!Number.isFinite(grams)||grams<=0)return;
 azmFreeParts.push({...food,name:azmFreeCopy(food.arName||food.name,food.name),grams});
 event.currentTarget.reset();
 azmFreeRenderParts();
}
async function azmFreeSaveEntry(event){
 event.preventDefault();
 if(!azmFreeParts.length)return;
 const data=new FormData(event.currentTarget),date=azmFreeDate||dateNow();
 const cooked=Number(data.get('yield')),portion=Number(data.get('portion'));
 if((cooked||portion)&&(!cooked||!portion||portion>cooked)){
  event.currentTarget.querySelector('[role=status]').textContent=azmFreeCopy('أدخل الوزن النهائي والكمية اللي أكلتها، والكمية لازم تكون ضمن وزن الطبخة.','Enter both weights. The portion cannot exceed the cooked recipe weight.');
  return;
 }
 const multiplier=cooked?portion/cooked:1;
 const journal=azmFreeJournal(),days=journal.days??={};
 const parts=azmFreeParts.map(part=>({...part,grams:part.grams*multiplier}));
 (days[date]??=[]).push({name:String(data.get('dish')).trim()||parts.map(part=>part.name).join(' + '),parts});
 azmFreeParts=[];
 azmFreeRecipeName='';
 await azmSaveFreeFood();
}
async function azmFreeRemove(index){
 const entries=azmFreeJournal().days?.[azmFreeDate||dateNow()];
 if(!entries?.[index]||!confirm(azmFreeCopy('تحذف هالتسجيل؟','Delete this entry?')))return;
 entries.splice(index,1);
 await azmSaveFreeFood();
}
async function azmSetFreeFoodMode(mode){
 azmFreeJournal().mode=mode;
 await azmSaveFreeFood();
}
async function azmSaveFreeFood(){
 save();
 render();
 await saveCloudSettings();
}
