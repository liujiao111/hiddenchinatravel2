const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const {JSDOM}=require("jsdom");
const html=fs.readFileSync(path.join(__dirname,"../src/app/api/admin/crm/ui.ts"),"utf8").split("String.raw"+String.fromCharCode(96))[1].split(String.fromCharCode(96)+";")[0];
const guests=[{id:"11111111-1111-4111-8111-111111111111",name:"Synthetic Guest A",category:"travel",status:"following",channel:"email",country:"Italy",party:"3",trip_days:7,travel_timing:"2027-03-25",service:"private_driver",currency:"CNY",payment_status:"unknown",personal_profit_mode:"fixed",created_at:"2026-12-11T01:00:00Z",source:"Google Ads",requirements:"Full original consultation",refs:[],activities:[]},{id:"22222222-2222-4222-8222-222222222222",name:"Synthetic Guest B",booked_date:"2026-12-03",category:"travel",status:"booked",channel:"form",country:"USA",currency:"CNY",payment_status:"unknown",personal_profit_mode:"fixed",created_at:"2026-11-02T02:00:00Z",refs:[],activities:[]}];
const pause=()=>new Promise(r=>setTimeout(r,10));
async function until(predicate){for(let i=0;i<80;i++){if(predicate())return;await pause();}throw Error("UI condition timeout");}
function fixture(input=guests,user={role:"admin",display_name:"Admin",menu_permissions:[],finance_access:true,export_access:true}){
 const rows=structuredClone(input),calls=[],errors=[];let failEdit=false,confirmClose=false;
 const dom=new JSDOM(html,{url:"https://crm.example.test/api/admin/crm",runScripts:"dangerously",beforeParse(w){w.addEventListener("error",e=>errors.push(e.message));w.confirm=()=>confirmClose;w.fetch=async(url,init)=>{const body=JSON.parse(init.body);calls.push(body);let data,status=200;if(body.action==="identity")data={user};else if(body.action==="assignment_users")data={items:[{id:"admin",username:"admin",is_active:true},{id:"33333333-3333-4333-8333-333333333333",username:"lea",is_active:true}]};else if(body.action==="assign"){for(const row of rows.filter(r=>body.ids.includes(r.id))){row.assigned_to=body.target;row.assigned_name=body.target?"lea":null;}data={ok:true};}else if(body.action==="summary")data={travel:2,finance:[],workbench:{today:"2026-12-11",counts:{new:rows.filter(r=>(r.tasks||[]).includes("new")).length,depart7:rows.filter(r=>(r.tasks||[]).includes("depart7")).length},departures:rows.filter(r=>(r.tasks||[]).includes("depart7")),actions:rows.filter(r=>(r.tasks||[]).includes("new")),traveling:[]},cumulative:[{currency:"CNY",enquiry_count:51,booked_count:15,conversion_rate:29.41,review_count:15,quoted_amount:166178,booked_amount:166178,ground_cost:115780,extra_cost:0,estimated_profit:50398,personal_profit:26516.16,actual_profit:null,actual_personal_profit:null,booked_amount_count:15,ground_cost_count:15,profit_count:15,personal_profit_count:15,legacy_profit_count:0}]};else if(body.action==="list"){const list=rows.filter(r=>(!body.search||r.name.toLowerCase().includes(body.search.toLowerCase()))&&(!body.from||r.created_at.slice(0,10)>=body.from)&&(!body.to||r.created_at.slice(0,10)<=body.to)&&(body.view!=="orders"||r.status==="booked")&&(!body.ownerFilter||(body.ownerFilter==="unassigned"?!r.assigned_to:r.assigned_to===body.ownerFilter))&&(!body.task||(r.tasks||[]).includes(body.task))&&(!body.serviceFilter||(body.serviceFilter==="unknown"?!r.service:r.service===body.serviceFilter)));data={items:list.slice(body.page*50,(body.page+1)*50),total:list.length,hasMore:list.length>(body.page+1)*50};}else if(body.action==="detail")data=rows.find(r=>r.id===body.id);else if(body.action==="edit"){if(failEdit){status=500;data={error:"Synthetic save failure"};}else{const row=rows.find(r=>r.id===body.id);Object.assign(row,body.patch);if(Object.hasOwn(body.patch,"assigned_to"))row.assigned_name=body.patch.assigned_to==="admin"?"admin":body.patch.assigned_to?"lea":null;data={ok:true};}}else{data={ok:true};}return {ok:status===200,status,json:async()=>data};};}});
 const d=dom.window.document,$=id=>d.getElementById(id);
 const submit=id=>$(id).dispatchEvent(new dom.window.Event("submit",{bubbles:true,cancelable:true}));
 const change=(id,v)=>{$(id).value=v;$(id).dispatchEvent(new dom.window.Event("change",{bubbles:true}));};
 return {dom,d,$,rows,calls,errors,submit,change,fail:v=>failEdit=v,confirm:v=>confirmClose=v};
}
test("workspace keeps customer name first and edit last; switches full/compact and order views",async()=>{const f=fixture();try{await until(()=>!f.$("overview").hidden&&f.$("workCards").children.length>0);f.d.querySelector('[data-tab="leads"]').click();await until(()=>f.$("rows").children.length===2);assert.equal(f.$("tableHead").firstElementChild.textContent,"客户姓名");assert.equal(f.$("tableHead").lastElementChild.textContent,"操作");assert.equal(f.$("tableHead").children.length,11);assert.match(f.$("rows").textContent,/私人包车/);assert.match(f.$("rows").firstElementChild.firstElementChild.textContent,/Synthetic Guest A/);f.change("columnView","full");assert.equal(f.$("tableHead").children.length,20);assert.equal(f.dom.window.localStorage.getItem("hct-crm-view"),"full");f.change("columnView","compact");f.d.querySelector('[data-tab="orders"]').click();await until(()=>f.$("rows").children.length===1);assert.match(f.$("rows").textContent,/Synthetic Guest B/);assert.match(f.$("tableHead").textContent,/地接价/);assert.match(f.$("tableHead").textContent,/成交日期/);assert.match(f.$("rows").textContent,/2026-12-03/);assert.equal(f.calls.filter(c=>c.action==="list").at(-1).view,"orders");assert.deepEqual(f.errors,[]);}finally{f.dom.window.close();}});
test("drawer view and edit, unsaved cancel, failed save retention, successful save preserves filters and scroll",async()=>{const f=fixture();try{await until(()=>!f.$("overview").hidden&&f.$("workCards").children.length>0);f.d.querySelector('[data-tab="leads"]').click();await until(()=>f.$("rows").children.length===2);f.$("fromDate").value="2026-12-01";f.$("search").value="Guest A";f.submit("filter");await until(()=>f.$("rows").children.length===1);f.$("tableScroll").scrollLeft=90;f.$("rows").querySelector(".name").click();await until(()=>!f.$("detailPanel").hidden);assert.equal(f.$("listPanel").hidden,false);assert.equal(f.$("detailForm").querySelector('[name="name"]').readOnly,true);assert.equal(f.$("detailFields").querySelectorAll("details[open]").length,2);f.$("startEdit").click();const input=f.$("detailForm").querySelector('[name="name"]');assert.equal(input.readOnly,false);input.value="Changed Guest";f.$("cancelDetail").click();assert.equal(f.$("detailPanel").hidden,false);f.confirm(true);f.$("cancelDetail").click();assert.equal(f.$("detailPanel").hidden,true);assert.equal(f.rows[0].name,"Synthetic Guest A");f.$("rows").querySelector(".editBtn").click();await until(()=>!f.$("detailPanel").hidden);f.$("detailForm").querySelector('[name="country"]').value="France";f.fail(true);f.submit("detailForm");await until(()=>f.$("drawerMessage").textContent.includes("Synthetic save failure"));assert.equal(f.$("detailPanel").hidden,false);assert.equal(f.$("detailForm").querySelector('[name="country"]').value,"France");f.fail(false);f.submit("detailForm");await until(()=>f.$("message").textContent==="已保存修改");assert.equal(f.$("detailPanel").hidden,true);assert.equal(f.rows[0].country,"France");assert.equal(f.$("fromDate").value,"2026-12-01");assert.equal(f.$("search").value,"Guest A");assert.equal(f.$("tableScroll").scrollLeft,90);assert.equal(f.calls.filter(c=>c.action==="list").at(-1).from,"2026-12-01");assert.deepEqual(f.errors,[]);}finally{f.dom.window.close();}});
test("all fields use text nodes and fixed columns have independent sticky edges",()=>{assert.match(html,/\.table \.nameCell\{position:sticky;left:0/);assert.match(html,/\.table \.editCell\{position:sticky;right:0/);assert.match(html,/role="dialog" aria-modal="true"/);assert.match(html,/max-width:600px/);assert.match(html,/e\.textContent=String\(text\)/);});

test("page totals separate currencies, prefer computed profit over legacy, preserve zero and negative amounts, ignore unknowns, update after filtering and edit",async()=>{const f=fixture([{...guests[0],quote_amount:1000.25,total_profit:120.15,legacy_reported_profit:900,personal_profit:0},{...guests[1],quote_amount:500.75,total_profit:null,legacy_reported_profit:55.25,personal_profit:null},{...guests[0],id:"third",name:"USD guest",currency:"USD",quote_amount:100,total_profit:-10.35,personal_profit:4.05},{...guests[0],id:"fourth",name:"Unknown guest",currency:"EUR",total_profit:null,personal_profit:null}]);try{await until(()=>f.$("workCards").children.length>0);f.d.querySelector('[data-tab="leads"]').click();await until(()=>!f.$("pageTotals").hidden);const read=(currency,key)=>f.d.querySelector('[data-currency="'+currency+'"][data-metric="'+key+'"]')?.textContent;assert.equal(read("CNY","turnover"),"CNY 1,501.00");assert.equal(read("USD","turnover"),"USD 100.00");assert.equal(read("EUR","turnover"),"—");assert.equal(read("CNY","profit"),"CNY 175.40");assert.equal(read("CNY","own"),undefined);assert.equal(read("USD","profit"),"USD -10.35");assert.equal(read("EUR","profit"),"—");assert.match(f.$("pageTotals").textContent,/含 1 条历史登记利润/);f.$("search").value="Guest A";f.submit("filter");await until(()=>f.$("rows").children.length===1);assert.equal(read("CNY","turnover"),"CNY 1,000.25");assert.equal(read("CNY","profit"),"CNY 120.15");assert.equal(read("USD","profit"),undefined);f.$("rows").querySelector(".editBtn").click();await until(()=>!f.$("detailPanel").hidden);f.rows[0].total_profit=200;f.rows[0].quote_amount=1200;f.$("detailForm").querySelector('[name="country"]').value="France";f.submit("detailForm");await until(()=>f.$("message").textContent==="已保存修改");assert.equal(read("CNY","turnover"),"CNY 1,200.00");assert.equal(read("CNY","profit"),"CNY 200.00");f.$("search").value="No matching guest";f.submit("filter");await until(()=>!f.$("empty").hidden);assert.equal(f.$("pageTotals").hidden,true);assert.deepEqual(f.errors,[]);}finally{f.dom.window.close();}});
test("page totals cover current page only and refresh when paging and switching order view",async()=>{const rows=Array.from({length:51},(_,i)=>({...guests[0],id:String(i),name:"Guest "+i,status:i===50?"booked":"following",quote_amount:i===50?999:10,total_profit:i===50?99:1,personal_profit:i===50?9:0.1}));const f=fixture(rows);try{await until(()=>!f.$("overview").hidden&&f.$("workCards").children.length>0);f.d.querySelector('[data-tab="leads"]').click();await until(()=>f.$("rows").children.length===50);const profit=()=>f.d.querySelector('[data-metric="profit"]').textContent;const turnover=()=>f.d.querySelector('[data-metric="turnover"]').textContent;assert.equal(profit(),"CNY 50.00");assert.equal(turnover(),"CNY 500.00");f.$("next").click();await until(()=>f.$("rows").children.length===1);assert.equal(profit(),"CNY 99.00");assert.equal(turnover(),"CNY 999.00");f.$("prev").click();await until(()=>f.$("rows").children.length===50);assert.equal(profit(),"CNY 50.00");assert.equal(turnover(),"CNY 500.00");f.d.querySelector('[data-tab="orders"]').click();await until(()=>f.$("rows").children.length===1);assert.equal(profit(),"CNY 99.00");assert.equal(turnover(),"CNY 999.00");assert.deepEqual(f.errors,[]);}finally{f.dom.window.close();}});

test("cumulative overview displays current totals, conversion, unknown settlement and no import-only module",async()=>{const f=fixture();try{await until(()=>!f.$("overview").hidden&&f.$("workCards").children.length>0);f.d.querySelector('[data-tab="leads"]').click();await until(()=>f.$("rows").children.length===2);f.d.querySelector('[data-tab="overview"]').click();await until(()=>f.$("cumulative").querySelector("tbody"));const table=f.$("cumulative");assert.match(table.textContent,/29\.41%/);assert.match(table.textContent,/166,178\.00/);assert.match(table.textContent,/50,398\.00/);assert.doesNotMatch(table.textContent,/26,516\.16|个人利润/);assert.equal(table.querySelector("tbody tr").children[10].textContent,"—");assert.equal(f.$("historical"),null);assert.deepEqual(f.errors,[]);}finally{f.dom.window.close();}});

test("workbench is default, task cards drill down, quick follow-up edits refresh homepage",async()=>{const f=fixture([{...guests[0],status:"new",tasks:["new"],action_level:"urgent"},{...guests[1],tasks:["depart7"],action_level:"attention",days_to_departure:1,departure_date:"2026-12-12"}]);try{await until(()=>f.$("workCards").children.length===12);assert.equal(f.$("overview").hidden,false);assert.match(f.$("departures").textContent,/明日出发/);assert.match(f.$("workActions").textContent,/超24小时/);f.d.querySelector('[data-task="depart7"]').click();await until(()=>f.$("rows").children.length===1);assert.equal(f.calls.filter(c=>c.action==="list").at(-1).task,"depart7");assert.match(f.$("taskFilterLabel").textContent,/7天内出发/);assert.match(f.$("rows").textContent,/7天内出发/);f.$("clearTask").click();await until(()=>f.calls.filter(c=>c.action==="list").at(-1).task==="");f.d.querySelector('[data-tab="overview"]').click();await until(()=>!f.$("overview").hidden&&f.$("departures").querySelector(".miniActions"));f.$("departures").querySelectorAll(".miniActions button")[1].click();await until(()=>!f.$("detailPanel").hidden);const field=f.$("detailForm").querySelector('[name="followup_date"]');field.value="2026-12-12";f.submit("detailForm");await until(()=>f.$("message").textContent==="已保存修改");assert.equal(f.rows[1].followup_date,"2026-12-12");assert.equal(f.$("overview").hidden,false);assert.deepEqual(f.errors,[]);}finally{f.dom.window.close();}});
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

test("Sidebar groups collapse by default and expand selected authorized submenu",async()=>{
 const f=fixture();
 try{
  await until(()=>!f.$("overview").hidden&&f.$("workCards").children.length>0);
  const customers=f.$("customerNav"),orders=f.$("orderNav");
  assert.equal(customers.open,false);assert.equal(orders.open,false);
  customers.open=true;
  f.d.querySelector('[data-tab="driverCustomers"]').click();
  await until(()=>f.$("listTitle").textContent==="私人包车客户");
  assert.equal(customers.open,true);assert.ok(customers.classList.contains("current"));
  orders.open=true;
  f.d.querySelector('[data-tab="driverOrders"]').click();
  await until(()=>f.$("listTitle").textContent==="私人包车订单");
  assert.equal(orders.open,true);assert.equal(customers.open,false);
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
