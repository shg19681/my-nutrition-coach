const azmFreeCopy=(ar,en)=>appLanguage==='en'?en:ar;
let azmFreeDate='';
let azmFreeParts=[];
let azmFreeResults=[];
let azmFreeSearchId=0;
let azmFreeRecipeName='';

function azmFreeJournal(){
 const journal=state.freeFood||={};
 for(const [key,entries] of Object.entries(journal.days||{})){
  const legacy=key.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if(!legacy)continue;
  const [,month,day,year]=legacy;
  const date=year+'-'+month.padStart(2,'0')+'-'+day.padStart(2,'0');
  (journal.days[date]??=[]).push(...entries);
  delete journal.days[key];
 }
 return journal;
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
function azmFreeDayEntries(date,entries){
 const label=(ar,en)=>safe(azmFreeCopy(ar,en));
 return entries.map((entry,index)=>`<details><summary>${safe(entry.name)} · ${azmFreeNumbers(azmFreeNutrition(entry.parts))}</summary>
 <ul>${entry.parts.map(part=>`<li>${safe(part.name)} · ${fmt(part.grams)} ${label('غ','g')} · ${azmFreeNumbers(azmFreeNutrition([part]))}</li>`).join('')}</ul>
 <button type="button" class="button ghost" data-date="${safe(date)}" onclick="azmFreeRemove(this.dataset.date,${index})">${label('حذف التسجيل','Delete entry')}</button></details>`).join('')||`<p class="hint">${label('ما فيه أكل مسجل لهاليوم.','No food logged for this date.')}</p>`;
}
function azmFreeRemaining(totals,targets){
 const calories=Math.round(targets.calories)-Math.round(totals.calories);
 const protein=(Math.round(targets.protein*10)-Math.round(totals.protein*10))/10;
 const label=(ar,en)=>safe(azmFreeCopy(ar,en));
 return `<p><strong>${label('باقي لك اليوم','Remaining today')}</strong> · ${azmFreeNumbers({calories:Math.max(0,calories),protein:Math.max(0,protein)})}</p>
 ${calories<0||protein<0?`<p class="hint">${label('فوق هدف اليوم بـ','Above today’s target by')} ${[
  calories<0?`${fmt(-calories)} ${label('سعرة','kcal')}`:'',
  protein<0?`${fmt(-protein)} ${label('غ بروتين','g protein')}`:''
 ].filter(Boolean).join(' · ')}</p>`:''}`;
}
function azmFreeDailyTargets(today){
 const weekly=getMealWeek(weekStart(today))?.nutritionTargets;
 for(const target of [azmNutritionTargets(),weekly,state.profile]){
  const calories=Number(target?.calories),protein=Number(target?.protein);
  if(calories>0&&protein>0&&Number.isFinite(calories)&&Number.isFinite(protein))return {calories,protein};
 }
 return null;
}
function azmFreePendingNote(){
 if(!azmFreeParts.length)return '';
 return `<p class="hint">${azmFreeCopy('في أكلة بانتظار الحفظ. اضغط «سجّل الوجبة» عشان تنحسب في مجموع يومها.','You have a meal waiting to be saved. Select “Log meal” to count it toward its day.')}</p>`;
}
function azmFreeFoodPage(){
 const today=dateNow(),date=azmFreeDate||today,days=azmFreeJournal().days||{};
 const entries=days[today]||[];
 const totals=azmFreeNutrition(entries.flatMap(entry=>entry.parts));
 const targets=azmFreeDailyTargets(today);
 const label=(ar,en)=>safe(azmFreeCopy(ar,en));
 const history=Object.keys(days).filter(day=>day<today&&days[day].length).sort().reverse();
 return `<div class="card"><h3>${label('الأكل الحر','Flexible eating')}</h3>
 <p><strong>${label('مجموع أكلك اليوم','Total logged today')}</strong> · ${azmFreeNumbers(totals)}</p>
 <div data-free-pending aria-live="polite">${azmFreePendingNote()}</div>
 ${targets?`<p><strong>${label('هدف اليوم','Daily target')}</strong> · ${azmFreeNumbers(targets)}</p>
 ${azmFreeRemaining(totals,targets)}`:`<p class="hint">${label('لحساب هدفك والمتبقي، سجّل وزنك وكمّل بيانات الجسم والنشاط في الإعدادات.','Log your weight and complete your profile and activity settings to see your targets and remaining amounts.')}</p>`}
 </div>
 <div class="card"><h3>${label('إضافة أكل','Log food')}</h3>
 <label class="field">${label('تاريخ تسجيل الوجبة','Meal log date')}<input data-free-date type="date" value="${safe(date)}" max="${today}" onchange="if(this.value){azmFreeDate=this.value===dateNow()?'':this.value;render()}"></label>
 <form class="formGrid" onsubmit="azmFreeSearch(event)">
 <label class="field">${label('ابحث عن طعام أو منتج','Search foods or products')}<input name="query" required maxlength="100" placeholder="${label('مثال: chicken breast cooked','Example: chicken breast cooked')}"></label>
 <label class="field">${label('التصنيف','Category')}<select name="type"><option value="">${label('الكل','All')}</option><option value="Foundation,SR Legacy">${label('مكونات أساسية','Basic ingredients')}</option><option value="Survey (FNDDS)">${label('أطباق جاهزة','Prepared dishes')}</option><option value="Branded">${label('منتجات تجارية','Branded products')}</option></select></label>
 <button class="button secondary">${label('بحث في مكتبة الأغذية','Search food catalog')}</button>
 <p class="hint">${label('ابحث بالعربي أو الإنجليزي. بعض النتائج تظهر باسم المصدر بالإنجليزي. اختَر النيّ أو المطبوخ حسب الوزن اللي سجلته.','Search in Arabic or English. Some results use the source’s English name. Match raw or cooked to how you weighed it.')}</p>
 </form>
 <details><summary>${label('مصادر مكتبة الأغذية','Food database sources')}</summary>
 <ul>
 <li><a href="https://fdc.nal.usda.gov/download-datasets/" target="_blank" rel="noopener noreferrer">USDA FoodData Central</a> · Foundation, SR Legacy, FNDDS</li>
 <li><a href="https://open.canada.ca/data/en/dataset/089885f9-ed53-44e6-854a-14d21a1ec2e0" target="_blank" rel="noopener noreferrer">Health Canada · Canadian Nutrient File 2015</a></li>
 <li><a href="https://www.gov.uk/government/publications/composition-of-foods-integrated-dataset-cofid" target="_blank" rel="noopener noreferrer">Public Health England · CoFID 2021</a> · <a href="https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/" target="_blank" rel="noopener noreferrer">OGL 3.0</a></li>
 </ul></details>
 ${azmFreeRecipeCatalog()}
 <details><summary>${label('المكونات المتوفرة مباشرة','Built-in ingredients')}</summary>
 <div class="flex">
 <button type="button" class="button secondary" onclick="azmFreeBrowseIngredients('rice')">${label('الأرز','Rice')}</button>
 <button type="button" class="button secondary" onclick="azmFreeBrowseIngredients('vegetables')">${label('الخضار','Vegetables')}</button>
 <button type="button" class="button secondary" onclick="azmFreeBrowseIngredients('leafy greens')">${label('الورقيات','Leafy greens')}</button>
 </div></details>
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
 <h4>${label('وجبات اليوم','Today’s meals')}</h4>
 ${azmFreeDayEntries(today,entries)}
 <h4>${label('ملخص الأيام السابقة','Past day summaries')}</h4>
 ${history.map(day=>`<details ${day===date?'open':''}><summary><time datetime="${safe(day)}">${safe(day)}</time> · ${azmFreeNumbers(azmFreeNutrition(days[day].flatMap(entry=>entry.parts)))}</summary>
 ${azmFreeDayEntries(day,days[day])}</details>`).join('')||`<p class="hint">${label('تطلع ملخصات الأيام اللي سجلت فيها أكل بعد ما تخلص.','Days with logged meals appear here after they end.')}</p>`}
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
 const pending=document.querySelector('[data-free-pending]');
 if(pending)pending.innerHTML=azmFreePendingNote();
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
const azmFreeVegetables=[
 ...azmFreeGreens,
 {name:'Cucumber, peeled, raw',arName:'خيار مقشّر نيّ',calories:12,protein:0.59,source:'USDA SR',sourceId:11206},
 {name:'Tomatoes, red, ripe, raw',arName:'طماطم نيّة',calories:18,protein:0.88,source:'USDA SR',sourceId:11529},
 {name:'Carrots, raw',arName:'جزر نيّ',calories:41,protein:0.93,source:'USDA SR',sourceId:11124},
 {name:'Broccoli, raw',arName:'بروكلي نيّ',calories:34,protein:2.82,source:'USDA SR',sourceId:11090},
 {name:'Cauliflower, raw',arName:'قرنبيط نيّ',calories:25,protein:1.92,source:'USDA SR',sourceId:11135},
 {name:'Zucchini, includes skin, raw',arName:'كوسا نيّة',calories:17,protein:1.21,source:'USDA SR',sourceId:11477}
];
const azmFreeRice=[
 {name:'White long-grain rice, cooked, plain',arName:'رز أبيض طويل الحبة مطبوخ سادة',calories:130,protein:2.69,source:'USDA SR',sourceId:20045},
 {name:'Brown long-grain rice, cooked, plain',arName:'رز بني طويل الحبة مطبوخ سادة',calories:123,protein:2.74,source:'USDA SR',sourceId:20037},
 {name:'White long-grain rice, dry',arName:'رز أبيض طويل الحبة نيّ (وزن جاف)',calories:365,protein:7.13,source:'USDA SR',sourceId:20044}
];
const azmFreeRiceQueries=new Map([
 ...['rice','رايس','ارز','رز','الرز','الارز','عيش','basmati rice','بسمتي','رز بسمتي','ارز بسمتي'].map(query=>[query,azmFreeRice]),
 ...['رز ابيض','ارز ابيض','white rice','cooked white rice','رز مطبوخ','cooked rice','رز ابيض مطبوخ'].map(query=>[query,azmFreeRice.slice(0,1)]),
 ...['رز بني','ارز بني','brown rice','cooked brown rice'].map(query=>[query,azmFreeRice.slice(1,2)]),
 ...['رز ني','ارز ني','رز جاف','raw rice','dry rice','uncooked rice'].map(query=>[query,azmFreeRice.slice(2)])
]);
function azmFreeBrowseIngredients(query){
 const form=document.querySelector('form[onsubmit="azmFreeSearch(event)"]');
 form.elements.query.value=query;
 form.requestSubmit();
 document.querySelector('[data-free-results]')?.scrollIntoView({block:'nearest'});
}
const azmFreeRecipeGroups=[
 ['إيراني','Iranian',[
  ['مرق شبزي','Ghormeh sabzi','سبزي|قرمه سبزي','خضرة:leafy greens|لحم:lamb|فاصوليا:kidney beans|زيت:vegetable oil'],
  ['زرشك بولو بالدجاج','Zereshk polo with chicken','زرشك|زرشک','رز:basmati rice|دجاج:chicken|زرشك:dried barberries|زيت:vegetable oil'],
  ['جوجه كباب','Joojeh kebab','جوجه|جوجة','دجاج:chicken breast|ليمون:lemon juice|روب:plain yogurt|زيت:vegetable oil'],
  ['كباب كوبيده','Koobideh kebab','كوبيده|كوبيدة','لحم غنم مفروم:ground lamb|لحم بقري مفروم:ground beef|بصل:onion'],
  ['قيمه','Gheymeh stew','قيمة|قیمه','لحم:lamb|حمص مجروش:yellow split peas|بطاطس:potatoes|معجون طماطم:tomato paste|زيت:vegetable oil'],
  ['ماهيچه','Lamb shank','ماهيجه|ماهيجة','موزات غنم:lamb shank|بصل:onion|زيت:vegetable oil'],
  ['ته چين','Tahchin','ته تشين|تهچین','رز:basmati rice|دجاج:chicken|روب:plain yogurt|بيض:egg|زيت:vegetable oil'],
  ['فسنجون','Fesenjan','فسنجان','دجاج:chicken|جوز:walnuts|دبس رمان:pomegranate molasses']
 ]],
 ['كويتي','Kuwaiti',[
  ['مرق هامور','Kuwaiti grouper stew','مرقة هامور|مرق سمك هامور|مرق الهامور|hamour stew|grouper stew','هامور:grouper|بصل:onion|طماطم:tomato|معجون طماطم:tomato paste|ثوم:garlic|زيت:vegetable oil'],
  ['مجبوس دجاج','Chicken machboos','مجبوس دياي|مكبوس دجاج','رز:basmati rice|دجاج:chicken|بصل:onion|زيت:vegetable oil'],
  ['مجبوس لحم','Lamb machboos','مكبوس لحم','رز:basmati rice|لحم غنم:lamb|بصل:onion|زيت:vegetable oil'],
  ['مطبق زبيدي','Zubaidi fish with rice','مطبق سمك','زبيدي:pomfret fish|رز:basmati rice|بصل:onion|زيت:vegetable oil'],
  ['مربين','Kuwaiti shrimp rice','مربین','روبيان:shrimp|رز:basmati rice|بصل:onion|زيت:vegetable oil'],
  ['هريس','Harees','هريسة','قمح حب:wheat berries|لحم:lamb|دجاج:chicken|سمن:ghee'],
  ['جريش','Jareesh','جريش كويتي','قمح مجروش:cracked wheat|لبن:yogurt|دجاج:chicken|زيت:vegetable oil'],
  ['تشريب','Tashreeb','ثريد','خبز:flatbread|لحم:lamb|بطاطس:potatoes|خضار:mixed vegetables|زيت:vegetable oil'],
  ['مرق بامية','Okra stew','باميه|بامية','بامية:okra|لحم:lamb|طماطم:tomatoes|زيت:vegetable oil']
 ]],
 ['لبناني','Lebanese',[
  ['تبولة','Tabbouleh','تبوله','بقدونس:parsley fresh|برغل:bulgur|طماطم:tomatoes|زيت زيتون:olive oil'],
  ['فتوش','Fattoush','سلطة فتوش','خس:lettuce|طماطم:tomatoes|خبز:flatbread|زيت زيتون:olive oil'],
  ['حمص بالطحينة','Hummus with tahini','حمص بطحينة','حمص:chickpeas|طحينة:tahini|ليمون:lemon juice|زيت زيتون:olive oil'],
  ['متبل باذنجان','Eggplant moutabal','متبل|بابا غنوج','باذنجان:eggplant|طحينة:tahini|ليمون:lemon juice|زيت زيتون:olive oil'],
  ['كبة','Kibbeh','كبه','لحم مفروم:ground beef|برغل:bulgur|بصل:onion|زيت:vegetable oil'],
  ['ورق عنب','Stuffed grape leaves','يالنجي|دولمه','ورق عنب:grape leaves|رز:rice|زيت زيتون:olive oil'],
  ['مجدرة','Mujadara','مجدّرة','عدس:lentils|رز:rice|بصل:onion|زيت زيتون:olive oil']
 ]],
 ['بحري','Seafood',[
  ['هامور مشوي','Grilled grouper','هامور','هامور:grouper fish|زيت زيتون:olive oil|ليمون:lemon juice'],
  ['زبيدي مشوي','Grilled pomfret','زبيدي','زبيدي:pomfret fish|زيت زيتون:olive oil|ليمون:lemon juice'],
  ['سمك ميد','Mullet','ميد','ميد:mullet fish|زيت:vegetable oil'],
  ['سلمون مشوي','Grilled salmon','سالمون|سلمون','سلمون:salmon|زيت زيتون:olive oil'],
  ['روبيان مشوي','Grilled shrimp','ربيان مشوي|جمبري مشوي','روبيان:shrimp|زيت زيتون:olive oil'],
  ['كاليماري','Calamari','حبار|سبيط','حبار:squid|طحين:flour|زيت:vegetable oil'],
  ['صيادية سمك','Sayadieh','صياديه','سمك:fish|رز:rice|بصل:onion|زيت:vegetable oil']
 ]],
 ['مشاوي','Grills',[
  ['شيش طاووق','Shish tawook','شيش طاوق|شيش طاووك','دجاج:chicken breast|روب:plain yogurt|زيت:vegetable oil'],
  ['كباب لحم','Meat kebab','كفتة مشوية|كباب غنم','لحم مفروم:ground lamb|بصل:onion|زيت:vegetable oil'],
  ['تكة لحم','Grilled meat skewers','تكا لحم|تكة','لحم غنم:lamb|ليمون:lemon juice|زيت:vegetable oil'],
  ['عرايس','Arayes','عرايس لحم','خبز عربي:pita bread|لحم مفروم:ground beef|زيت:vegetable oil'],
  ['ستيك لحم','Beef steak','ستيك|فيليه لحم','ستيك بقري:beef steak|زبدة:butter|زيت:vegetable oil'],
  ['دجاج مشوي','Grilled chicken','دياي مشوي','دجاج:chicken|زيت:vegetable oil|ليمون:lemon juice'],
  ['ريش غنم','Lamb chops','ريش مشوية','ريش غنم:lamb chops|زيت:vegetable oil']
 ]]
];
const azmFreeRecipes=azmFreeRecipeGroups.flatMap(([, ,recipes])=>recipes);
function azmFreeRecipeCatalog(){
 return `<details><summary>${azmFreeCopy('مكتبة الأطباق','Dish library')}</summary>
 ${azmFreeRecipeGroups.map(([ar,en,recipes])=>`<details><summary>${azmFreeCopy(ar,en)}</summary><div class="flex">
 ${recipes.map(recipe=>`<button type="button" class="button secondary" onclick="azmFreeChooseRecipe(${azmFreeRecipes.indexOf(recipe)})">${safe(azmFreeCopy(recipe[0],recipe[1]))}</button>`).join('')}
 </div></details>`).join('')}</details><div data-free-recipe></div>`;
}
function azmFreeChooseRecipe(index){
 const recipe=azmFreeRecipes[index],panel=document.querySelector('[data-free-recipe]');
 if(!recipe||!panel)return;
 azmFreeRecipeName=azmFreeCopy(recipe[0],recipe[1]);
 const ingredients=recipe[3].split('|').map(item=>item.split(':'));
 panel.innerHTML=`<div class="card"><strong>${safe(azmFreeRecipeName)}</strong>
 <p class="hint">${azmFreeCopy('اختَر المكونات اللي استخدمتها وحط وزن كل واحد. تقدر تبحث عن أي مكوّن ثاني.','Select the ingredients you used and enter their weights. You can also search for any other ingredient.')}</p>
 <div class="flex">${ingredients.map(([ar,en],i)=>`<button type="button" class="button secondary" onclick="azmFreeSearchRecipeIngredient(${index},${i})">${safe(azmFreeCopy(ar,en))}</button>`).join('')}</div></div>`;
 azmFreeRenderParts();
}
function azmFreeSearchRecipeIngredient(index,i){
 const [,query]=azmFreeRecipes[index][3].split('|')[i].split(':');
 const form=document.querySelector('form[onsubmit="azmFreeSearch(event)"]');
 form.elements.query.value=query;
 form.elements.type.value='';
 form.dataset.ingredientSearch='1';
 form.requestSubmit();
}
function azmFreeRecipeKey(value){
 return value.toLowerCase().normalize('NFKC').replace(/[ً-ٟـ]/g,'').replace(/[أإآ]/g,'ا').replace(/[ةه]$/g,'ه').trim();
}
function azmFreeShowResults(out){
 out.innerHTML=azmFreeResults.map((food,index)=>`<form class="meal" onsubmit="azmFreeAddPart(event,${index})">
  <div><strong>${safe(azmFreeCopy(food.arName||food.name,food.name))}</strong><small>${safe([...new Set([food.category,food.brand,food.source])].filter(Boolean).join(' · '))} · ${azmFreeNumbers(food)} / 100 g</small></div>
  <label class="field">${azmFreeCopy('الوزن بالغرام','Weight in grams')}<input name="grams" type="number" min="0.1" max="30000" step="0.1" required></label>
  <button class="button secondary">${azmFreeCopy('أضف','Add')}</button></form>`).join('')||azmFreeCopy('ما لقينا نتيجة بالسعرات والبروتين. جرّب اسم ثاني أو أدخل بيانات الملصق.','No result with both nutrients. Try another name or enter the label values.');
}
const azmFoodSources={
 found:'USDA Foundation Foods',sr:'USDA SR Legacy',survey:'USDA FNDDS',
 ca:'Health Canada CNF',uk:'UK CoFID (Public Health England)'
};
const azmFoodArabicWords=new Map([
 ['دجاج','chicken'],['دياي','chicken'],['صدر','breast'],['فخذ','thigh'],
 ['لحم','meat'],['بقر','beef'],['بقري','beef'],['غنم','lamb'],['خروف','lamb'],
 ['سمك','fish'],['سلمون','salmon'],['تونا','tuna'],['تونه','tuna'],['روبيان','shrimp'],['ربيان','shrimp'],
 ['بيض','egg'],['حليب','milk'],['لبن','yogurt'],['زبادي','yogurt'],['جبن','cheese'],['لبنه','labneh'],
 ['رز','rice'],['ارز','rice'],['عيش','rice'],['ابيض','white'],['بني','brown'],
 ['شوفان','oats'],['خبز','bread'],['معكرونه','pasta'],['طحين','flour'],
 ['بطاط','potato'],['بطاطس','potato'],['بطاطا','potato'],['خيار','cucumber'],['طماطم','tomato'],
 ['جزر','carrot'],['بصل','onion'],['ثوم','garlic'],['بروكلي','broccoli'],['كوسا','zucchini'],
 ['قرنبيط','cauliflower'],['سبانخ','spinach'],['بقدونس','parsley'],['جرجير','arugula'],['خس','lettuce'],
 ['باذنجان','eggplant'],['باميه','okra'],['فلفل','pepper'],['كزبره','cilantro'],
 ['تمر','dates'],['موز','banana'],['تفاح','apple'],['فراوله','strawberry'],['برتقال','orange'],
 ['ليمون','lemon'],['عنب','grape'],['تين','fig'],['رمان','pomegranate'],['افوكادو','avocado'],
 ['عدس','lentil'],['حمص','chickpea'],['فول','broad bean'],['فاصوليا','bean'],
 ['لوز','almond'],['جوز','walnut'],['كاجو','cashew'],['فستق','pistachio'],['سمسم','sesame'],
 ['زيت','oil'],['زيتون','olive'],['زبده','butter'],['عسل','honey'],['سكر','sugar'],['طحينه','tahini'],
 ['ني','raw'],['نيه','raw'],['مطبوخ','cooked'],['مطبوخه','cooked'],['مشوي','grilled'],['مشويه','grilled'],
 ['مسلوق','boiled'],['مسلوقه','boiled'],['مقلي','fried'],['مقليه','fried'],['مجمد','frozen'],['مجمده','frozen']
]);
let azmFoodCatalogPromise;
function azmFreeCatalogQuery(original,fallback){
 const words=original.split(/\s+/);
 const translated=words.map(word=>{
  const key=azmFreeRecipeKey(word).replace(/^ال/,'').replace(/ئ/g,'ي');
  return azmFoodArabicWords.get(key)||word;
 }).join(' ');
 return /[\u0600-\u06ff]/.test(translated)?fallback:translated;
}
function azmFreeCatalogTokens(value){
 return value.toLowerCase().normalize('NFKD').replace(/\p{M}/gu,'').match(/[a-z0-9]+/g)||[];
}
async function azmFreeCatalogSearch(query,type){
 if(type==='Branded')return [];
 azmFoodCatalogPromise??=fetch('/food-catalog.json?v=20261220-1').then(response=>{
  if(!response.ok)throw Error('Food catalog unavailable');
  return response.json();
 }).catch(error=>{
  azmFoodCatalogPromise=undefined;
  throw error;
 });
 const words=azmFreeCatalogTokens(query);
 if(!words.length)return [];
 const catalog=await azmFoodCatalogPromise;
 const candidates=[];
 for(const row of catalog){
  const [key,sourceId,name,category,calories,protein]=row;
  if(type==='Foundation,SR Legacy'&&key==='survey')continue;
  if(type==='Survey (FNDDS)'&&key!=='survey')continue;
  const tokens=azmFreeCatalogTokens(name);
  if(!words.every(word=>tokens.some(token=>token===word||token===word+'s'||token===word+'es')))continue;
  const score=(tokens.join(' ').startsWith(words.join(' '))?0:10)+tokens.length;
  candidates.push({name,category,calories,protein,source:azmFoodSources[key],sourceId,score});
 }
 candidates.sort((a,b)=>a.score-b.score);
 const seen=new Set();
 return candidates.filter(food=>{
  const key=[food.name.toLowerCase(),food.calories,food.protein].join('|');
  if(seen.has(key))return false;
  seen.add(key);
  return true;
 }).slice(0,25);
}
async function azmFreeSearch(event){
 event.preventDefault();
 const data=new FormData(event.currentTarget),out=document.querySelector('[data-free-results]');
 const id=++azmFreeSearchId;
 const original=String(data.get('query')).trim();
 const fallback=azmFreeArabicSearch.find(([pattern])=>pattern.test(original))?.[1]||original;
 const query=azmFreeCatalogQuery(original,fallback);
 const recipeKey=azmFreeRecipeKey(original);
 const ingredientSearch=event.currentTarget.dataset.ingredientSearch;
 delete event.currentTarget.dataset.ingredientSearch;
 const dishMatches=azmFreeRecipes.flatMap((recipe,index)=>
  [recipe[0],recipe[1],...recipe[2].split('|')].some(name=>azmFreeRecipeKey(name)===recipeKey)?[index]:[]);
 if(dishMatches.length&&!ingredientSearch){
  azmFreeResults=[];
  out.innerHTML=dishMatches.map(index=>`<div class="meal"><strong>${safe(azmFreeCopy(azmFreeRecipes[index][0],azmFreeRecipes[index][1]))}</strong>
  <button type="button" class="button secondary" onclick="azmFreeChooseRecipe(${index})">${azmFreeCopy('ابدأ الوصفة','Start recipe')}</button></div>`).join('');
  return;
 }
 const type=data.get('type');
 const kebab=/^(كباب|كفت[هة]|kebabs?)$/i.test(original)&&(!type||type==='Branded');
 const green=/^(خضره|ورقيات|خضار ورقيه|leafy greens)$/.test(recipeKey);
 const vegetables=/^(خضار|الخضار|خضروات|الخضروات|vegetables?|veggies)$/.test(recipeKey);
 const rice=azmFreeRiceQueries.get(recipeKey);
 if(green||vegetables||rice){
  azmFreeResults=rice||(green?azmFreeGreens:azmFreeVegetables);
  azmFreeShowResults(out);
  return;
 }
 const matchesVegetable=food=>[food.arName,food.name].some(name=>azmFreeRecipeKey(name).startsWith(recipeKey));
 const local=!type||type==='Foundation,SR Legacy'?azmFreeVegetables.filter(matchesVegetable):[];
 azmFreeResults=kebab?[azmKebabReference]:local;
 if(azmFreeResults.length)azmFreeShowResults(out);
 else out.textContent=azmFreeCopy('جاري البحث…','Searching…');
 try{
  const catalog=await azmFreeCatalogSearch(query,type);
  if(id!==azmFreeSearchId||!out.isConnected)return;
  if(catalog.length){
   azmFreeResults=[...azmFreeResults,...catalog];
   azmFreeShowResults(out);
   return;
  }
 }catch{
  if(id!==azmFreeSearchId||!out.isConnected)return;
 }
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
 const data=new FormData(event.currentTarget),date=document.querySelector('[data-free-date]').value||dateNow();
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
async function azmFreeRemove(date,index){
 const entries=azmFreeJournal().days?.[date];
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
