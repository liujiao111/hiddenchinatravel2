const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const {JSDOM}=require("jsdom");
const html=fs.readFileSync(path.join(__dirname,"../src/app/api/admin/crm/ui.ts"),"utf8").split("String.raw"+String.fromCharCode(96))[1].split(String.fromCharCode(96)+";")[0];
const guests=[{id:"11111111-1111-4111-8111-111111111111",name:"Synthetic Guest A",category:"travel",status:"following",channel:"email",country:"Italy",party:"3",trip_days:7,travel_timing:"2027-03-25",service:"private_driver",currency:"CNY",payment_status:"unknown",personal_profit_mode:"fixed",created_at:"2026-12-11T01:00:00Z",source:"Google Ads",requirements:"Full original consultation",refs:[],activities:[]},{id:"22222222-2222-4222-8222-222222222222",name:"Synthetic Guest B",booked_date:"2026-12-03",category:"travel",status:"booked",channel:"form",country:"USA",currency:"CNY",payment_status:"unknown",personal_profit_mode:"fixed",created_at:"2026-11-02T02:00:00Z",refs:[],activities:[]}];
const pause=()=>new Promise(r=>setTimeout(r,10));
async function until(predicate){for(let i=0;i<80;i++){if(predicate())return;await pause();}throw Error("UI condition timeout");}
function fixture(input=guests,user={role:"admin",display_name:"Admin",menu_permissions:[],finance_access:true,export_access:true},summaryOverride){
 const rows=structuredClone(input),calls=[],errors=[];let failEdit=false,confirmClose=false,failMediaOnce=true;
 const dom=new JSDOM(html,{url:"https://crm.example.test/api/admin/crm",runScripts:"dangerously",beforeParse(w){Object.defineProperty(w.crypto,"subtle",{value:require("node:crypto").webcrypto.subtle});w.addEventListener("error",e=>errors.push(e.message));w.confirm=()=>confirmClose;w.fetch=async(url,init)=>{const body=JSON.parse(init.body);calls.push(body);let data,status=200;if(body.action==="identity")data={user};else if(body.action==="files_folders")data={folders:body.folder?["destinations/dali"]:["business","destinations"]};else if(body.action==="files_begin"){if(body.name==="retry.jpg"&&failMediaOnce){failMediaOnce=false;status=500;data={error:"Synthetic failure"};}else data={ticket:body.name,chunkBytes:1024};}else if(body.action==="files_list")data={items:[{id:"f1",name:body.kind==="media"?"mountains.webp":"quote.pdf",category:body.kind==="media"?"Yunnan":"general",alt:"snowy mountains",size:1000,originalSize:2000,width:2400,height:1000,createdAt:"2026-12-21T00:00:00Z",actor:"admin",url:body.kind==="media"?"https://img.hiddenchinatravel.com/test.webp":null}],next:null};else if(body.action==="contact_list")data={total:1,linked:0,items:[{ref:"HCT-20261218-AAAAAAAAAAAAAAAA",channel:"email",event_type:"email_click",captured_at:"2026-12-18T05:00:00Z",conversion_page:"/private-yunnan-tours",cta_location:"floating_contact",first_source:"chatgpt",last_source:"chatgpt"}]};else if(body.action==="contact_detail")data={record:{ref:body.ref,first:{source:"chatgpt"}},related:[]};else if(body.action==="contact_customers")data={items:[{id:rows[0].id,name:rows[0].name,email:"synthetic@example.test"}]};else if(body.action==="contact_attach")data={ok:true};else if(body.action==="assignment_users")data={items:[{id:"admin",username:"admin",is_active:true},{id:"33333333-3333-4333-8333-333333333333",username:"lea",is_active:true}]};else if(body.action==="assign"){for(const row of rows.filter(r=>body.ids.includes(r.id))){row.assigned_to=body.target;row.assigned_name=body.target?"lea":null;}data={ok:true};}else if(body.action==="summary")data={travel:2,finance:[],workbench:{today:"2026-12-11",counts:{new:rows.filter(r=>(r.tasks||[]).includes("new")).length,depart7:rows.filter(r=>(r.tasks||[]).includes("depart7")).length},departures:rows.filter(r=>(r.tasks||[]).includes("depart7")),actions:rows.filter(r=>(r.tasks||[]).includes("new")),traveling:[]},cumulative:[{currency:"CNY",enquiry_count:51,booked_count:15,conversion_rate:29.41,review_count:15,quoted_amount:166178,booked_amount:166178,ground_cost:115780,extra_cost:0,estimated_profit:50398,personal_profit:26516.16,actual_profit:null,actual_personal_profit:null,booked_amount_count:15,ground_cost_count:15,profit_count:15,personal_profit_count:15,legacy_profit_count:0}]};else if(body.action==="list"){const list=rows.filter(r=>(!body.search||r.name.toLowerCase().includes(body.search.toLowerCase()))&&(!body.from||r.created_at.slice(0,10)>=body.from)&&(!body.to||r.created_at.slice(0,10)<=body.to)&&(body.view!=="orders"||r.status==="booked")&&(!body.ownerFilter||(body.ownerFilter==="unassigned"?!r.assigned_to:r.assigned_to===body.ownerFilter))&&(!body.task||(r.tasks||[]).includes(body.task))&&(!body.serviceFilter||(body.serviceFilter==="unknown"?!r.service:r.service===body.serviceFilter)));data={items:list.slice(body.page*50,(body.page+1)*50),total:list.length,hasMore:list.length>(body.page+1)*50};}else if(body.action==="detail")data=rows.find(r=>r.id===body.id);else if(body.action==="resolve_import_review"){const row=rows.find(r=>r.id===body.id);if(row&&row.updated_at===body.updated_at&&row.details?.review){row.details.import_review_resolutions=[{reason:row.details.review}];delete row.details.review;delete row.import_review;row.tasks=(row.tasks||[]).filter(x=>x!=="review");row.editor.can_resolve_import_review=false;data={ok:true};}else{status=409;data={error:"记录已变化"};}}else if(body.action==="edit"){if(failEdit){status=500;data={error:"Synthetic save failure"};}else{const row=rows.find(r=>r.id===body.id);Object.assign(row,body.patch);if(Object.hasOwn(body.patch,"assigned_to"))row.assigned_name=body.patch.assigned_to==="admin"?"admin":body.patch.assigned_to?"lea":null;data={ok:true};}}else{data={ok:true};}if(body.action==="summary"&&summaryOverride)data=summaryOverride(data);return {ok:status===200,status,json:async()=>data};};}});
 const d=dom.window.document,$=id=>d.getElementById(id);
 const submit=id=>$(id).dispatchEvent(new dom.window.Event("submit",{bubbles:true,cancelable:true}));
 const change=(id,v)=>{$(id).value=v;$(id).dispatchEvent(new dom.window.Event("change",{bubbles:true}));};
 return {dom,d,$,rows,calls,errors,submit,change,fail:v=>failEdit=v,confirm:v=>confirmClose=v};
}
test("workspace keeps customer name first and edit last; switches full/compact and order views",async()=>{const f=fixture();try{await until(()=>!f.$("overview").hidden&&f.$("workCards").children.length>0);f.d.querySelector('[data-tab="leads"]').click();await until(()=>f.$("rows").children.length===2);assert.equal(f.$("tableHead").firstElementChild.textContent,"客户姓名");assert.equal(f.$("tableHead").lastElementChild.textContent,"操作");assert.equal(f.$("tableHead").children.length,15);assert.match(f.$("rows").textContent,/私人包车/);assert.match(f.$("rows").firstElementChild.firstElementChild.textContent,/Synthetic Guest A/);f.change("columnView","full");assert.equal(f.$("tableHead").children.length,23);assert.equal(f.dom.window.localStorage.getItem("hct-crm-view"),"full");f.change("columnView","compact");f.d.querySelector('[data-tab="orders"]').click();await until(()=>f.$("rows").children.length===1);assert.match(f.$("rows").textContent,/Synthetic Guest B/);assert.match(f.$("tableHead").textContent,/地接价/);assert.match(f.$("tableHead").textContent,/成交日期/);assert.match(f.$("rows").textContent,/2026-12-03/);assert.equal(f.calls.filter(c=>c.action==="list").at(-1).view,"orders");assert.deepEqual(f.errors,[]);}finally{f.dom.window.close();}});
test("drawer view and edit, unsaved cancel, failed save retention, successful save preserves filters and scroll",async()=>{const f=fixture();try{await until(()=>!f.$("overview").hidden&&f.$("workCards").children.length>0);f.d.querySelector('[data-tab="leads"]').click();await until(()=>f.$("rows").children.length===2);f.$("fromDate").value="2026-12-01";f.$("search").value="Guest A";f.submit("filter");await until(()=>f.$("rows").children.length===1);f.$("tableScroll").scrollLeft=90;f.$("rows").querySelector(".name").click();await until(()=>!f.$("detailPanel").hidden);assert.equal(f.$("listPanel").hidden,false);assert.equal(f.$("detailForm").querySelector('[name="name"]').readOnly,true);assert.equal(f.$("detailFields").querySelectorAll("details[open]").length,2);f.$("startEdit").click();const input=f.$("detailForm").querySelector('[name="name"]');assert.equal(input.readOnly,false);input.value="Changed Guest";f.$("cancelDetail").click();assert.equal(f.$("detailPanel").hidden,false);f.confirm(true);f.$("cancelDetail").click();assert.equal(f.$("detailPanel").hidden,true);assert.equal(f.rows[0].name,"Synthetic Guest A");f.$("rows").querySelector(".editBtn").click();await until(()=>!f.$("detailPanel").hidden);f.$("detailForm").querySelector('[name="country"]').value="France";f.fail(true);f.submit("detailForm");await until(()=>f.$("drawerMessage").textContent.includes("Synthetic save failure"));assert.equal(f.$("detailPanel").hidden,false);assert.equal(f.$("detailForm").querySelector('[name="country"]').value,"France");f.fail(false);f.submit("detailForm");await until(()=>f.$("message").textContent==="已保存修改");assert.equal(f.$("detailPanel").hidden,true);assert.equal(f.rows[0].country,"France");assert.equal(f.$("fromDate").value,"2026-12-01");assert.equal(f.$("search").value,"Guest A");assert.equal(f.$("tableScroll").scrollLeft,90);assert.equal(f.calls.filter(c=>c.action==="list").at(-1).from,"2026-12-01");assert.deepEqual(f.errors,[]);}finally{f.dom.window.close();}});
test("all fields use text nodes and fixed columns have independent sticky edges",()=>{assert.match(html,/\.table \.nameCell\{position:sticky;left:0/);assert.match(html,/\.table \.editCell\{position:sticky;right:0/);assert.match(html,/role="dialog" aria-modal="true"/);assert.match(html,/max-width:600px/);assert.match(html,/e\.textContent=String\(text\)/);});

test("page totals separate currencies, prefer computed profit over legacy, preserve zero and negative amounts, ignore unknowns, update after filtering and edit",async()=>{const f=fixture([{...guests[0],quote_amount:1000.25,total_profit:120.15,legacy_reported_profit:900,personal_profit:0},{...guests[1],quote_amount:500.75,total_profit:null,legacy_reported_profit:55.25,personal_profit:null},{...guests[0],id:"third",name:"USD guest",currency:"USD",quote_amount:100,total_profit:-10.35,personal_profit:4.05},{...guests[0],id:"fourth",name:"Unknown guest",currency:"EUR",total_profit:null,personal_profit:null}]);try{await until(()=>f.$("workCards").children.length>0);f.d.querySelector('[data-tab="leads"]').click();await until(()=>!f.$("pageTotals").hidden);const read=(currency,key)=>f.d.querySelector('[data-currency="'+currency+'"][data-metric="'+key+'"]')?.textContent;assert.equal(read("CNY","turnover"),"CNY 1,501.00");assert.equal(read("USD","turnover"),"USD 100.00");assert.equal(read("EUR","turnover"),"—");assert.equal(read("CNY","profit"),"CNY 175.40");assert.equal(read("CNY","own"),undefined);assert.equal(read("USD","profit"),"USD -10.35");assert.equal(read("EUR","profit"),"—");assert.match(f.$("pageTotals").textContent,/含 1 条历史登记利润/);f.$("search").value="Guest A";f.submit("filter");await until(()=>f.$("rows").children.length===1);assert.equal(read("CNY","turnover"),"CNY 1,000.25");assert.equal(read("CNY","profit"),"CNY 120.15");assert.equal(read("USD","profit"),undefined);f.$("rows").querySelector(".editBtn").click();await until(()=>!f.$("detailPanel").hidden);f.rows[0].total_profit=200;f.rows[0].quote_amount=1200;f.$("detailForm").querySelector('[name="country"]').value="France";f.submit("detailForm");await until(()=>f.$("message").textContent==="已保存修改");assert.equal(read("CNY","turnover"),"CNY 1,200.00");assert.equal(read("CNY","profit"),"CNY 200.00");f.$("search").value="No matching guest";f.submit("filter");await until(()=>!f.$("empty").hidden);assert.equal(f.$("pageTotals").hidden,true);assert.deepEqual(f.errors,[]);}finally{f.dom.window.close();}});
test("page totals cover current page only and refresh when paging and switching order view",async()=>{const rows=Array.from({length:51},(_,i)=>({...guests[0],id:String(i),name:"Guest "+i,status:i===50?"booked":"following",quote_amount:i===50?999:10,total_profit:i===50?99:1,personal_profit:i===50?9:0.1}));const f=fixture(rows);try{await until(()=>!f.$("overview").hidden&&f.$("workCards").children.length>0);f.d.querySelector('[data-tab="leads"]').click();await until(()=>f.$("rows").children.length===50);const profit=()=>f.d.querySelector('[data-metric="profit"]').textContent;const turnover=()=>f.d.querySelector('[data-metric="turnover"]').textContent;assert.equal(profit(),"CNY 50.00");assert.equal(turnover(),"CNY 500.00");f.$("next").click();await until(()=>f.$("rows").children.length===1);assert.equal(profit(),"CNY 99.00");assert.equal(turnover(),"CNY 999.00");f.$("prev").click();await until(()=>f.$("rows").children.length===50);assert.equal(profit(),"CNY 50.00");assert.equal(turnover(),"CNY 500.00");f.d.querySelector('[data-tab="orders"]').click();await until(()=>f.$("rows").children.length===1);assert.equal(profit(),"CNY 99.00");assert.equal(turnover(),"CNY 999.00");assert.deepEqual(f.errors,[]);}finally{f.dom.window.close();}});

test("cumulative overview displays current totals, conversion, unknown settlement and no import-only module",async()=>{const f=fixture();try{await until(()=>!f.$("overview").hidden&&f.$("workCards").children.length>0);f.d.querySelector('[data-tab="leads"]').click();await until(()=>f.$("rows").children.length===2);f.d.querySelector('[data-tab="overview"]').click();await until(()=>f.$("cumulative").querySelector("tbody"));const table=f.$("cumulative");assert.match(table.textContent,/29\.41%/);assert.match(table.textContent,/166,178\.00/);assert.match(table.textContent,/50,398\.00/);assert.doesNotMatch(table.textContent,/26,516\.16|个人利润/);assert.equal(table.querySelector("tbody tr").lastElementChild.textContent,"—");assert.equal(f.$("historical"),null);assert.deepEqual(f.errors,[]);}finally{f.dom.window.close();}});

test("workbench is default, task cards drill down, quick follow-up edits refresh homepage",async()=>{const f=fixture([{...guests[0],status:"new",tasks:["new"],action_level:"urgent"},{...guests[1],tasks:["depart7"],action_level:"attention",days_to_departure:1,departure_date:"2026-12-12"}]);try{await until(()=>f.$("workCards").children.length===13);assert.equal(f.$("overview").hidden,false);assert.match(f.$("departures").textContent,/明日出发/);assert.match(f.$("workActions").textContent,/超24小时/);f.d.querySelector('[data-task="depart7"]').click();await until(()=>f.$("rows").children.length===1);assert.equal(f.calls.filter(c=>c.action==="list").at(-1).task,"depart7");assert.match(f.$("taskFilterLabel").textContent,/7天内出发/);assert.match(f.$("rows").textContent,/7天内出发/);f.$("clearTask").click();await until(()=>f.calls.filter(c=>c.action==="list").at(-1).task==="");f.d.querySelector('[data-tab="overview"]').click();await until(()=>!f.$("overview").hidden&&f.$("departures").querySelector(".miniActions"));f.$("departures").querySelectorAll(".miniActions button")[1].click();await until(()=>!f.$("detailPanel").hidden);const field=f.$("detailForm").querySelector('[name="followup_date"]');field.value="2026-12-12";f.submit("detailForm");await until(()=>f.$("message").textContent==="已保存修改");assert.equal(f.rows[1].followup_date,"2026-12-12");assert.equal(f.$("overview").hidden,false);assert.deepEqual(f.errors,[]);}finally{f.dom.window.close();}});
test("travel service labels are Chinese in list, drawer, AI fields and logs, while select values remain enums",async()=>{const f=fixture([{...guests[0],details:{ai_extraction:{fields:{service:"private_driver"}},intake_original:{service:"private_tour"}},activities:[{kind:"ai",created_at:"2026-12-13",body:'AI structured extraction v2: {"service":"private_driver"}'}]},{...guests[1],service:"private_tour"}]);try{await until(()=>f.$("workCards").children.length>0);f.d.querySelector('[data-tab="leads"]').click();await until(()=>f.$("rows").children.length===2);assert.match(f.$("rows").textContent,/私家团/);assert.match(f.$("rows").textContent,/私人包车/);assert.doesNotMatch(f.$("rows").textContent,/private_tour|private_driver/);f.$("rows").querySelector(".name").click();await until(()=>!f.$("detailPanel").hidden);const s=f.$("detailForm").querySelector('[name="service"]');assert.equal(s.value,"private_driver");assert.equal(s.selectedOptions[0].textContent,"私人包车");assert.doesNotMatch(f.$("detailFields").textContent,/private_tour|private_driver/);assert.match(f.$("history").textContent,/私人包车/);assert.doesNotMatch(f.$("history").textContent,/private_driver/);assert.deepEqual(f.errors,[]);}finally{f.dom.window.close();}});

test("Driver staff see only granted menus, fixed service filters and no financial or export controls",async()=>{
 const f=fixture([{...guests[0],service:"private_driver",ground_cost:100,quote_amount:150},{...guests[1],service:"private_tour"}],{role:"staff",display_name:"Driver staff",menu_permissions:["driverCustomers","driverOrders"],finance_access:false,export_access:false});
 try{
  await until(()=>f.$("rows").children.length===1&&!f.$("listPanel").hidden);
  assert.equal(f.$("listTitle").textContent,"私人包车客户");assert.equal(f.$("serviceFilter").value,"private_driver");assert.equal(f.$("serviceFilter").disabled,true);
  assert.equal(f.d.querySelector('[data-tab="tourCustomers"]').hidden,true);assert.equal(f.d.querySelector('[data-tab="driverOrders"]').hidden,false);assert.equal(f.$("usersNav").hidden,true);assert.equal(f.$("export").hidden,true);
  assert.equal(f.calls.some(x=>x.action==="summary"),false);
  f.change("columnView","full");assert.doesNotMatch(f.$("tableHead").textContent,/地接价|总利润|个人利润/);
  f.$("rows").querySelector(".name").click();await until(()=>!f.$("detailPanel").hidden);
  assert.equal(f.$("detailForm").querySelector('[name="ground_cost"]'),null);assert.ok(f.$("detailForm").querySelector('[name="quote_amount"]'));assert.equal(f.$("runAI").hidden,true);
  f.$("closeDetail").click();f.d.querySelector('[data-tab="driverOrders"]').click();await until(()=>f.calls.filter(x=>x.action==="list").at(-1)?.view==="orders");assert.equal(f.calls.filter(x=>x.action==="list").at(-1).serviceFilter,"private_driver");
  assert.deepEqual(f.errors,[]);
 }finally{f.dom.window.close();}
});

test("Sidebar groups open by default and collapse independently across navigation",async()=>{
 const f=fixture();
 try{
  await until(()=>!f.$("overview").hidden&&f.$("workCards").children.length>0);
  const customers=f.$("customerNav"),orders=f.$("orderNav");
  assert.equal(f.$("overviewNav").open,true);assert.equal(customers.open,true);assert.equal(orders.open,true);
  f.d.querySelector('[data-tab="driverCustomers"]').click();
  await until(()=>f.$("listTitle").textContent==="私人包车客户");
  assert.equal(customers.open,true);assert.ok(customers.classList.contains("current"));
  f.d.querySelector('[data-tab="driverOrders"]').click();
  await until(()=>f.$("listTitle").textContent==="私人包车订单");
  assert.equal(orders.open,true);assert.equal(customers.open,true);assert.equal(f.$("overviewNav").open,true);
  customers.open=false;
  f.d.querySelector('[data-tab="overview"]').click();await until(()=>!f.$("overview").hidden&&f.$("workCards").children.length>0);
  assert.equal(customers.open,false);assert.equal(orders.open,true);
  f.d.querySelector('[data-tab="driverOrders"]').click();await until(()=>f.$("listTitle").textContent==="私人包车订单");
  assert.equal(customers.open,false);assert.equal(orders.open,true);
  assert.equal(f.d.querySelector('[data-tab="driverOrders"]').getAttribute("aria-current"),"page");
 }finally{f.dom.window.close();}
});
test("Sidebar hides entire unauthorized groups and opens first permitted submenu",async()=>{
 const f=fixture(guests,{role:"staff",display_name:"Driver staff",menu_permissions:["driverCustomers"],finance_access:false,export_access:false});
 try{
  await until(()=>f.$("listTitle").textContent==="私人包车客户");
  assert.equal(f.$("customerNav").hidden,false);assert.equal(f.$("customerNav").open,true);
  assert.equal(f.$("orderNav").hidden,true);assert.equal(f.d.querySelector('[data-tab="tourCustomers"]').hidden,true);
  assert.equal(f.d.querySelector('[data-tab="driverCustomers"]').hidden,false);
 }finally{f.dom.window.close();}
});

test("Personal profit is not rendered or edited even when the stored row contains legacy values",async()=>{
 const f=fixture([{...guests[0],quote_amount:1000,ground_cost:700,total_profit:300,personal_profit:123.45,personal_profit_fixed:123.45,actual_personal_profit:99.99,personal_profit_ratio:50}]);
 try{
  await until(()=>f.$("workCards").children.length>0);
  assert.doesNotMatch(f.$("overview").textContent,/个人利润|个人分成/);
  f.d.querySelector('[data-tab="leads"]').click();await until(()=>f.$("rows").children.length===1);
  f.change("columnView","full");assert.doesNotMatch(f.$("tableHead").textContent,/个人利润/);assert.match(f.$("tableHead").textContent,/总利润/);
  assert.doesNotMatch(f.$("pageTotals").textContent,/个人利润|123\.45/);
  f.$("rows").querySelector(".editBtn").click();await until(()=>!f.$("detailPanel").hidden);
  assert.equal(f.$("detailForm").querySelector('[name*="personal_profit"]'),null);
  assert.doesNotMatch(f.$("detailPanel").textContent,/个人利润|个人分成/);
  assert.match(f.$("profitPreview").textContent,/预计总利润/);
  f.$("detailForm").querySelector('[name="country"]').value="France";f.submit("detailForm");await until(()=>f.$("message").textContent==="已保存修改");
  assert.equal(f.rows[0].personal_profit_fixed,123.45);assert.equal(f.rows[0].actual_personal_profit,99.99);
  assert.deepEqual(f.errors,[]);
 }finally{f.dom.window.close();}
});

test("business overviews use independent periods and scoped drilldowns",async()=>{
 const f=fixture();
 try{
  await until(()=>f.$("workCards").children.length>0);
  const summary=()=>f.calls.filter(c=>c.action==="summary").at(-1);
  assert.equal(summary().overview,"overview");assert.equal(summary().period,"month");
  f.change("overviewPeriod","today");f.submit("overviewFilter");await until(()=>summary().period==="today"&&f.$("workCards").children.length>0);
  f.d.querySelector('[data-tab="tourOverview"]').click();await until(()=>summary().overview==="tourOverview"&&f.$("workCards").children.length>0);
  assert.equal(summary().period,"month");
  f.change("overviewPeriod","custom");assert.equal(f.$("overviewFromLabel").hidden,false);
  f.$("overviewFrom").value="2020-01-01";f.$("overviewTo").value="2020-01-07";f.submit("overviewFilter");
  await until(()=>summary().period==="custom"&&f.$("workCards").children.length>0);
  assert.equal(summary().from,"2020-01-01");assert.equal(summary().to,"2020-01-07");
  f.d.querySelector('[data-tab="driverOverview"]').click();await until(()=>summary().overview==="driverOverview"&&f.$("workCards").children.length>0);
  assert.equal(f.$("driverDispatch").hidden,false);assert.match(f.$("driverDispatch").textContent,/今日出车/);
  f.d.querySelector('[data-task="depart7"]').click();await until(()=>f.calls.some(c=>c.action==="list"&&c.serviceFilter==="private_driver"&&c.task==="depart7"));
  f.d.querySelector('[data-tab="tourOverview"]').click();await until(()=>summary().overview==="tourOverview"&&f.$("workCards").children.length>0);
  assert.equal(summary().period,"custom");assert.equal(f.$("overviewFrom").value,"2020-01-01");
  f.d.querySelector('[data-tab="overview"]').click();await until(()=>summary().overview==="overview"&&f.$("workCards").children.length>0);
  assert.equal(summary().period,"today");assert.deepEqual(f.errors,[]);
 }finally{f.dom.window.close();}
});
test("staff overview navigation hides independently unauthorized overview tabs",async()=>{
 const f=fixture(guests,{role:"staff",display_name:"Driver staff",menu_permissions:["driverOverview","driverCustomers","driverOrders"],finance_access:false,export_access:false});
 try{await until(()=>f.$("workCards").children.length>0);assert.equal(f.d.querySelector('[data-tab="overview"]').hidden,true);assert.equal(f.d.querySelector('[data-tab="tourOverview"]').hidden,true);assert.equal(f.d.querySelector('[data-tab="driverOverview"]').hidden,false);assert.equal(f.calls.filter(c=>c.action==="summary").at(-1).overview,"driverOverview");assert.deepEqual(f.errors,[]);}finally{f.dom.window.close();}
});

test("login label uses account username and only yanqiurong has the nickname",async()=>{
 for(const [username,role,expected] of [["lea","staff","当前登录用户：lea"],["yanqiurong","staff","当前登录用户：yanqiurong（小板）"],["admin","admin","当前登录用户：admin"]]){
  const f=fixture(guests,{role,username,display_name:"Different display name",menu_permissions:["driverCustomers"],finance_access:false,export_access:false});
  try{await until(()=>!f.$("app").hidden);assert.equal(f.$("signedInUser").textContent,expected);assert.deepEqual(f.errors,[]);}finally{f.dom.window.close();}
 }
});

test("owner is read-only in list and changes only when detail edit is saved",async()=>{const f=fixture();try{await until(()=>!f.$("app").hidden);f.d.querySelector('[data-tab="leads"]').click();await until(()=>f.$("rows").children.length===2);assert.match(f.$("tableHead").textContent,/负责人/);assert.equal(f.$("ownerBatch"),null);assert.equal(f.$("rows").querySelector('select'),null);f.$("rows").querySelector(".name").click();await until(()=>!f.$("detailPanel").hidden);assert.equal(f.$("detailForm").querySelector('[name="assigned_to"]').disabled,true);f.$("startEdit").click();const owner=f.$("detailForm").querySelector('[name="assigned_to"]');assert.equal(owner.disabled,false);owner.value="33333333-3333-4333-8333-333333333333";assert.equal(f.calls.some(c=>c.action==="edit"),false);f.confirm(true);f.$("cancelDetail").click();assert.equal(f.rows[0].assigned_to,undefined);f.$("rows").querySelector(".editBtn").click();await until(()=>!f.$("detailPanel").hidden);f.$("detailForm").querySelector('[name="assigned_to"]').value="33333333-3333-4333-8333-333333333333";f.submit("detailForm");await until(()=>f.$("message").textContent==="已保存修改");assert.equal(f.rows[0].assigned_name,"lea");assert.equal(f.calls.find(c=>c.action==="edit").patch.assigned_to,"33333333-3333-4333-8333-333333333333");assert.equal(f.calls.some(c=>c.action==="assign"),false);f.$("ownerFilter").value="unassigned";f.submit("filter");await until(()=>f.$("rows").children.length===1);assert.deepEqual(f.errors,[]);}finally{f.dom.window.close();}});

test("business notes appear in edit and compact/full/order lists; full text opens in a dialog and survives save",async()=>{const notes="12月16日：客户要求增加沙溪古镇\n酒店自行预订。<script>not executable</script>";const f=fixture([{...guests[0],internal_notes:notes},{...guests[1],internal_notes:"订单备注：更换车辆"}]);try{await until(()=>!f.$("app").hidden);f.d.querySelector('[data-tab="leads"]').click();await until(()=>f.$("rows").children.length===2);const head=f.$("tableHead");assert.equal(head.children[head.children.length-2].textContent,"备注");const link=f.$("rows").querySelector(".noteLink");assert.ok(link.textContent.endsWith("…"));assert.equal(Array.from(link.textContent).length,11);link.click();assert.equal(f.$("noteDialogBackdrop").hidden,false);assert.equal(f.$("noteDialogText").textContent,notes);assert.equal(f.$("noteDialogText").querySelector("script"),null);f.$("closeBusinessNote").click();assert.equal(f.$("noteDialogBackdrop").hidden,true);assert.equal(f.$("noteDialogText").textContent,"");f.$("rows").querySelector(".editBtn").click();await until(()=>!f.$("detailPanel").hidden);const field=f.$("detailForm").querySelector('[name="internal_notes"]');assert.ok(field);assert.equal(field.closest("details").querySelector("summary").textContent,"业务进度");assert.equal(field.value,notes);assert.equal(f.$("detailForm").querySelector('[name="next_action"]'),null);field.value=notes+"\n新增蓝月谷";f.submit("detailForm");await until(()=>f.$("message").textContent==="已保存修改");assert.equal(f.rows[0].internal_notes,notes+"\n新增蓝月谷");f.$("rows").querySelector(".noteLink").click();assert.match(f.$("noteDialogText").textContent,/新增蓝月谷/);f.$("closeBusinessNote").click();f.change("columnView","full");assert.ok(f.$("rows").querySelector(".noteLink"));f.change("columnView","compact");f.d.querySelector('[data-tab="orders"]').click();await until(()=>f.$("rows").children.length===1);assert.match(f.$("rows").querySelector(".noteLink").textContent,/订单备注/);assert.deepEqual(f.errors,[]);}finally{f.dom.window.close();}});

test("fresh detail capabilities render all active owner options independent of cached list; staff cannot edit owner",async()=>{
 const employeeId="44444444-4444-4444-8444-444444444444",disabledId="55555555-5555-4555-8555-555555555555";
 const f=fixture([{...guests[0],editor:{can_assign:true,assignment_users:[{id:"admin",username:"admin",is_active:true},{id:employeeId,username:"xiaolong",is_active:"t"},{id:disabledId,username:"inactive",is_active:false}]}}]);
 try{await until(()=>!f.$("app").hidden);f.d.querySelector('[data-tab="leads"]').click();await until(()=>f.$("rows").children.length===1);f.$("rows").querySelector(".editBtn").click();await until(()=>!f.$("detailPanel").hidden);
 const select=f.$("detailForm").querySelector('[name="assigned_to"]');assert.ok(select);assert.equal(select.disabled,false);assert.deepEqual([...select.options].map(o=>o.value),["unassigned","admin",employeeId]);select.value=employeeId;f.submit("detailForm");await until(()=>f.$("message").textContent==="已保存修改");assert.equal(f.calls.filter(c=>c.action==="edit").at(-1).patch.assigned_to,employeeId);
 }finally{f.dom.window.close();}
 const g=fixture([{...guests[0],editor:{can_assign:false,assignment_users:[]}}]);
 try{await until(()=>!g.$("app").hidden);g.d.querySelector('[data-tab="leads"]').click();await until(()=>g.$("rows").children.length===1);g.$("rows").querySelector(".editBtn").click();await until(()=>!g.$("detailPanel").hidden);assert.equal(g.$("detailForm").querySelector('[name="assigned_to"]'),null);
 }finally{g.dom.window.close();}
});

 test("overview puts cohort conversion and separate currency money cards before workbench; no unauthorized profit",async()=>{const period=d=>({...d,stats:{travel:32,booked:11,cohort_booked:9,conversion_rate:28.13},rows:[{currency:"CNY",booked_count:10,booked_amount:1234,booked_amount_count:9,estimated_profit:120,profit_count:8,actual_profit:0},{currency:"USD",booked_count:1,booked_amount:200,booked_amount_count:1,estimated_profit:null,profit_count:0,actual_profit:null}]});for(const user of [{role:"admin",finance_access:true,export_access:true},{role:"staff",menu_permissions:["overview","tourCustomers"],finance_access:false,export_access:false}]){const f=fixture(guests,user,period);try{await until(()=>f.$("overviewMoney").children.length>0);const card=f.d.querySelector('[data-overview-metric="conversion_rate"]');assert.match(card.textContent,/28\.13%/);assert.match(card.textContent,/9 \/ 32/);assert.ok(f.$("stats").compareDocumentPosition(f.$("workCards"))&f.dom.window.Node.DOCUMENT_POSITION_FOLLOWING);assert.ok(f.$("workCards").compareDocumentPosition(f.$("cumulative"))&f.dom.window.Node.DOCUMENT_POSITION_FOLLOWING);const money=f.d.querySelector('[data-overview-money="booked_amount"]');assert.equal(money.querySelector('[data-overview-currency="CNY"]').textContent,"CNY 1,234.00");assert.equal(money.querySelector('[data-overview-currency="USD"]').textContent,"USD 200.00");assert.equal(!!f.d.querySelector('[data-overview-money="estimated_profit"]'),user.role==="admin");assert.deepEqual(f.errors,[]);}finally{f.dom.window.close();}}});
 test("business metric SQL excludes tagged QA without changing ordinary lead lists",()=>{const s=fs.readFileSync(path.join(__dirname,"../src/lib/crm-store.ts"),"utf8");assert.match(s,/const realBusinessLeadSql=.*HCT QA TEST%.*@example\.test/);const overview=s.slice(s.indexOf("export async function overviewDashboard"));assert.match(overview,/realBusinessLeadSql/);const list=s.slice(s.indexOf("export async function listLeads"),s.indexOf("export async function leadDetail"));assert.doesNotMatch(list,/realBusinessLeadSql/);});

test("all order lists show customer country, including staff and missing countries",async()=>{
 const orders=[{...guests[0],status:"booked",service:"private_driver",country:"Italy"},{...guests[1],service:"private_tour",country:"USA"},{...guests[1],id:"missing-country",service:"private_driver",country:""}];
 for(const user of [{role:"admin",finance_access:true,export_access:true},{role:"staff",menu_permissions:["orders","tourOrders","driverOrders"],finance_access:false,export_access:false}]){
  const f=fixture(orders,user);
  try{
   await until(()=>!f.$("app").hidden);
   f.change("columnView","compact");
   for(const [tab,expected] of [["orders",["Italy","USA","—"]],["tourOrders",["USA"]],["driverOrders",["Italy","—"]]]){
    f.d.querySelector('[data-tab="'+tab+'"]').click();
    await until(()=>f.$("rows").children.length===expected.length);
    assert.equal(f.$("tableHead").children[1].textContent,"国家 / 地区");
    assert.deepEqual([...f.$("rows").querySelectorAll('td[data-label="国家 / 地区"]')].map(td=>td.textContent),expected);
    if(user.role==="staff")assert.doesNotMatch(f.$("tableHead").textContent,/地接价|总利润/);
   }
   f.change("columnView","full");
   assert.deepEqual([...f.$("rows").querySelectorAll('td[data-label="国家 / 地区"]')].map(td=>td.textContent),["Italy","—"]);
   assert.deepEqual(f.errors,[]);
  }finally{f.dom.window.close();}
 }
});

test("order detail confirms historical import review, removes only the pending flag after confirmation",async()=>{
 const f=fixture([{...guests[1],service:"private_driver",import_review:"Original import warning",tasks:["depart7","review"],details:{review:"Original import warning"},updated_at:"2026-12-14T01:00:00Z",editor:{can_assign:true,assignment_users:[],can_resolve_import_review:true}}]);
 try{
  await until(()=>!f.$("app").hidden);f.d.querySelector('[data-tab="orders"]').click();await until(()=>f.$("rows").children.length===1);
  assert.match(f.$("rows").textContent,/待核对/);
  f.$("rows").querySelector(".name").click();await until(()=>!f.$("detailPanel").hidden);
  assert.equal(f.$("importReviewPanel").hidden,false);assert.equal(f.$("importReviewReason").textContent,"Original import warning");assert.equal(f.$("importReviewActions").hidden,false);
  f.$("resolveImportReview").click();await pause();assert.equal(f.calls.some(c=>c.action==="resolve_import_review"),false);
  f.confirm(true);f.$("resolveImportReview").click();await until(()=>f.$("drawerMessage").textContent==="已确认核对完成");
  assert.equal(f.$("importReviewTitle").textContent,"历史数据已核对");assert.equal(f.$("importReviewActions").hidden,true);
  assert.doesNotMatch(f.$("rows").textContent,/待核对/);assert.match(f.$("rows").textContent,/7天内出发/);
  assert.equal(f.rows[0].details.import_review_resolutions[0].reason,"Original import warning");
  assert.deepEqual(f.errors,[]);
 }finally{f.dom.window.close();}
});

test("receivables display separately from original channel, by due date, and open scoped edit",async()=>{const order={...guests[1],status:"booked",quote_amount:1000,received_amount:200,balance_due:800,followup_channel:"whatsapp",departure_date:"2026-12-10",updated_at:"2026-12-11T01:00:00Z",tasks:["receivables"]};const f=fixture([order],undefined,d=>({...d,workbench:{...d.workbench,counts:{receivables:1},collection_groups:[{departure_date:order.departure_date,currency:"CNY",count:1,unknown_count:0,amount:800}],receivables:[order]}}));try{await until(()=>f.$("collectionRows").textContent.includes("800.00"));assert.match(f.$("collectionRows").textContent,/已逾期/);assert.match(f.$("collectionRows").textContent,/WhatsApp/);[...f.$("collectionRows").querySelectorAll("button")].find(b=>b.textContent==="登记收款").click();await until(()=>!f.$("detailPanel").hidden);const form=f.$("detailForm");assert.equal(form.querySelector('[name="received_amount"]').value,"200");assert.equal(form.querySelector('[name="followup_channel"]').value,"whatsapp");assert.equal(form.querySelector('[name="extra_cost"]'),null);form.querySelector('[name="received_amount"]').value="1000";form.querySelector('[name="followup_channel"]').value="wechat";f.submit("detailForm");await until(()=>f.calls.some(c=>c.action==="edit"));const edit=f.calls.find(c=>c.action==="edit");assert.equal(edit.patch.received_amount,"1000");assert.equal(edit.patch.followup_channel,"wechat");assert.equal(edit.updated_at,order.updated_at);await until(()=>f.$("detailPanel").hidden);f.d.querySelector('[data-tab="orders"]').click();await until(()=>f.$("rows").children.length===1);assert.match(f.$("tableHead").textContent,/待收款余额/);assert.match(f.$("rows").textContent,/微信/);assert.deepEqual(f.errors,[]);}finally{f.dom.window.close();}});

test("contact tracking admin filters, details, customer search and explicit manual association",async()=>{
 const f=fixture();try{
 await until(()=>!f.$("overview").hidden&&f.$("workCards").children.length>0);
 f.$("contactsNav").click();await until(()=>f.$("contactRows").textContent.includes("邮件点击"));
 assert.match(f.$("contactRows").textContent,/chatgpt/);
 f.$("contactChannel").value="email";f.submit("contactFilters");await until(()=>f.calls.filter(x=>x.action==="contact_list").at(-1).channel==="email");
 f.$("contactRows").querySelector("button").click();await until(()=>!f.$("contactDetail").hidden);
 assert.match(f.$("contactDetail").textContent,/HCT-20261218-AAAAAAAAAAAAAAAA/);
 const form=f.$("contactDetail").querySelector("form");form.querySelector("input").value="Guest";
 form.dispatchEvent(new f.dom.window.Event("submit",{bubbles:true,cancelable:true}));
 await until(()=>f.$("contactDetail").textContent.includes("关联此客户"));
 f.confirm(true);[...f.$("contactDetail").querySelectorAll("button")].find(b=>b.textContent==="关联此客户").click();
 await until(()=>f.calls.some(x=>x.action==="contact_attach"));assert.deepEqual(f.errors,[]);
 }finally{f.dom.window.close();}
});
test("contact tracking list is not visible to staff even with REF permission",async()=>{
 const f=fixture(guests,{role:"staff",menu_permissions:["ref","driverCustomers"],finance_access:false,export_access:false});
 try{await until(()=>!f.$("app").hidden);assert.equal(f.$("contactsNav").hidden,true);assert.equal(f.calls.some(c=>c.action==="contact_list"),false);}finally{f.dom.window.close();}
});


test("P1 media tab, preview, search, order attachment and staff visibility",async()=>{const f=fixture();try{await until(()=>!f.$("app").hidden);f.d.querySelector('[data-tab="media"]').click();await until(()=>f.$("mediaFiles").querySelector("img"));assert.equal(f.$("mediaFiles").querySelector("img").alt,"snowy mountains");f.$("mediaSearch").value="unmatched";f.$("mediaSearch").dispatchEvent(new f.dom.window.Event("input"));assert.match(f.$("mediaFiles").textContent,/暂无/);f.d.querySelector('[data-tab="orders"]').click();await until(()=>f.$("rows").children.length===1);f.$("rows").querySelector(".editBtn").click();await until(()=>!f.$("detailPanel").hidden);f.$("filesGroup").open=true;await until(()=>f.$("attachmentFiles").textContent.includes("quote.pdf"));assert.equal(f.calls.filter(x=>x.action==="files_list").at(-1).leadId,guests[1].id);assert.deepEqual(f.errors,[]);}finally{f.dom.window.close();}const staff=fixture(guests,{role:"staff",username:"test",menu_permissions:["driverCustomers"],finance_access:false,export_access:false});try{await until(()=>!staff.$("app").hidden);assert.equal(staff.$("mediaNav").hidden,true);await until(()=>staff.$("rows").children.length>=1);staff.$("rows").querySelector(".editBtn").click();await until(()=>!staff.$("detailPanel").hidden);assert.equal(staff.$("attachmentCategory").options[1].disabled,true);assert.deepEqual(staff.errors,[]);}finally{staff.dom.window.close();}});

test("P2 folder selection preserves nested paths and retries only failed images",async()=>{
 const f=fixture();try{
  await until(()=>!f.$("app").hidden);f.d.querySelector('[data-tab="media"]').click();
  await until(()=>Array.from(f.$("mediaFolderChoices").options).some(o=>o.value==="destinations"));
  f.change("mediaFolderChoices","destinations");
  await until(()=>Array.from(f.$("mediaFolderChoices").options).some(o=>o.value==="destinations/dali"));
  f.change("mediaFolderChoices","destinations/dali");
  const file=(name,relative,type="image/jpeg")=>({name,webkitRelativePath:relative,type,size:4,arrayBuffer:async()=>new Uint8Array([1,2,3,4]).buffer});
  Object.defineProperty(f.$("mediaFolderInput"),"files",{value:[file("ok.jpg","My Photos/village/ok.jpg"),file("retry.jpg","My Photos/mountains/retry.jpg"),file("notes.txt","My Photos/notes.txt","text/plain")],configurable:true});
  f.$("mediaFolderInput").dispatchEvent(new f.dom.window.Event("change"));
  assert.match(f.$("mediaSelection").textContent,/2 张图片/);assert.match(f.$("mediaSelection").textContent,/跳过 1/);
  f.$("mediaUpload").click();await until(()=>f.$("mediaSelection").textContent.includes("剩余 1"));
  const first=f.calls.filter(x=>x.action==="files_begin");assert.deepEqual(first.map(x=>x.folder),["destinations/dali/village","destinations/dali/mountains"]);assert.equal(first[0].mediaPreset,"standard");
  await until(()=>!f.$("mediaUpload").disabled);f.$("mediaUpload").click();
  await until(()=>f.$("mediaStatus").textContent.startsWith("成功 1/1"));
  assert.deepEqual(f.calls.filter(x=>x.action==="files_begin").map(x=>x.name),["ok.jpg","retry.jpg","retry.jpg"]);
  assert.deepEqual(f.errors,[]);
 }finally{f.dom.window.close();}
});
test("P2 original option applies to the whole selected batch",async()=>{
 const f=fixture();try{
  await until(()=>!f.$("app").hidden);f.d.querySelector('[data-tab="media"]').click();
  assert.equal(f.$("mediaPreset").value,"standard");f.change("mediaPreset","original");
  const file=(name,type)=>({name,type,size:4,arrayBuffer:async()=>new Uint8Array([1,2,3,4]).buffer});
  Object.defineProperty(f.$("mediaInput"),"files",{value:[file("a.jpg","image/jpeg"),file("b.webp","image/webp")],configurable:true});
  f.$("mediaInput").dispatchEvent(new f.dom.window.Event("change"));
  f.$("mediaUpload").click();await until(()=>f.$("mediaStatus").textContent.startsWith("成功 2/2"));
  const requests=f.calls.filter(x=>x.action==="files_begin");assert.deepEqual(requests.map(x=>[x.type,x.mediaPreset]),[["image/jpeg","original"],["image/webp","original"]]);assert.deepEqual(f.errors,[]);
 }finally{f.dom.window.close();}
});
