// Rewritten, synthetic fixtures informed by actual inquiry patterns; no customer PII.
// Expected values are manually labeled. Null means the field must be omitted.
const cases=[];
function add(id,source,parsed,expected){cases.push({id,source,parsed,expected});}
for(const [n,word] of [[1,"one"],[2,"two"],[3,"three"],[4,"four"],[5,"five"],[6,"six"],[7,"seven"],[8,"eight"]]){
 const quote=word+" adults";add("en-party-"+n,"We are "+quote+" planning a private tour.",{party:n+" adults",evidence:{party:quote}},{party:n+" adults"});
}
for(const [n,word] of [[1,"一"],[2,"两"],[3,"三"],[4,"四"],[5,"五"],[6,"六"],[7,"七"],[8,"八"]]){
 const quote=word+"位持外国护照的成人";add("cn-party-"+n,"我们"+quote+"计划来云南。",{party:n+"位成人",evidence:{party:quote}},{party:n+"位成人",country:null});
}
for(const [id,quote,value] of [["couple","We are a Portuguese couple","2人"],["solo","I am travelling solo","1人"],["family","family of four (two adults and two children)","4人（2成人＋2儿童）"],["family14","6 adults and 8 children","14人（6成人＋8儿童）"]])add("party-"+id,quote+" planning a private trip.",{party:value,evidence:{party:quote}},{party:value});
for(const [id,phrase,start,end] of [
 ["cn-arrive","2027年1月2日到景迈山，3日离开","2027-01-02","2027-01-03"],
 ["cn-range","2027年3月12日至21日","2027-03-12","2027-03-21"],
 ["en-range","March 25 to March 31, 2027","2027-03-25","2027-03-31"],
 ["en-day-first","12 to 21 March 2027","2027-03-12","2027-03-21"],
 ["en-cross-month","19 July to 16 August 2027","2027-07-19","2027-08-16"],
 ["en-cross-year","29 December 2026 to 8 January 2027","2026-12-29","2027-01-08"],
 ["iso","2027-03-25 to 2027-03-31","2027-03-25","2027-03-31"],
 ["en-short-month","Mar 12–21 2027","2027-03-12","2027-03-21"],
 ["en-december","December 17 to December 31, 2026","2026-12-17","2026-12-31"],
 ["en-family","April 3–11, 2027","2027-04-03","2027-04-11"]
])add("date-"+id,"Our trip is planned for "+phrase+".",{departure_date:start,return_date:end,evidence:{travel_dates:phrase}},{departure_date:start,return_date:end});
for(const [id,source,proof] of [
 ["no-year","Our trip is March 2–5.","March 2–5"],
 ["holiday","We want to avoid the holiday April 3–11, 2027.","April 3–11, 2027"],
 ["deadline","The booking deadline is April 3–11, 2027.","April 3–11, 2027"],
 ["flight","Our flight is April 3–11, 2027.","April 3–11, 2027"],
 ["unrelated","April 3–11, 2027.","April 3–11, 2027"]
])add("reject-date-"+id,source,{departure_date:"2027-04-03",return_date:"2027-04-11",evidence:{travel_dates:proof}},{departure_date:null,return_date:null});
for(const [id,phrase,value] of [
 ["private-tour","a private tour","private_tour"],["tailored","a tailor-made journey","private_tour"],["driver","a private driver","private_driver"],["vehicle","a private vehicle","private_driver"],["airport","an airport transfer","private_driver"],["cn-driver","机场接送","private_driver"],["cn-tour","私人定制旅游","private_tour"]
])add("service-"+id,"We would like "+phrase+".",{service:value,evidence:{service:phrase}},{service:value});
add("mixed-independent","请报价机场接送及村间接送。我们不需要整套行程。",{service:"",evidence:{}},{service:"private_driver"});
add("wrong-service","We need a private tour.",{service:"private_driver",evidence:{service:"private tour"}},{service:null});
add("range-party","We are around 3–4 travelers.",{party:"4人",evidence:{party:"around 3–4 travelers"}},{party:null});
add("wrong-party","We are two adults.",{party:"4 adults",evidence:{party:"two adults"}},{party:null});
add("wrong-country","We are a Portuguese couple.",{country:"俄罗斯",evidence:{country:"Portuguese couple"}},{country:null});
add("foreign-passport","我们两位持外国护照的成人。",{country:"俄罗斯",evidence:{country:"外国护照"}},{country:null});
add("partial-duration","We want a two-day mountain trek.",{service_days:9,evidence:{service_days:"two-day mountain trek"}},{trip_days:null});
add("no-invented-proof","We want a private tour.",{party:"2人",evidence:{party:"two adults"}},{party:null});
module.exports=cases;
