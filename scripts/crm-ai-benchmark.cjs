// Explicit opt-in benchmark on synthetic inputs only. No production DB, no real customer data.
// CRM_BENCH_URL is a complete OpenAI-compatible chat/completions URL.
// CRM_BENCH_MODEL and CRM_BENCH_KEY must be supplied by the operator.
// Run: node scripts/crm-ai-benchmark.cjs
const fs=require("node:fs"),ts=require("typescript");
require.extensions[".ts"]=(m,p)=>m._compile(ts.transpileModule(fs.readFileSync(p,"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,p);
const {extractionPrompt}=require("../src/lib/crm-ai.ts"),{normalizeExtraction}=require("../src/lib/crm-ai-extraction.ts"),cases=require("../tests/fixtures/crm-ai-quality.cjs");
const url=process.env.CRM_BENCH_URL,model=process.env.CRM_BENCH_MODEL,key=process.env.CRM_BENCH_KEY;
if(!url||!model||!key||new URL(url).protocol!=="https:"){console.error("Provide CRM_BENCH_URL, CRM_BENCH_MODEL, CRM_BENCH_KEY.");process.exit(2);}
(async()=>{let correct=0,total=0,errors=0,omissions=0,falseWrites=0,tokens=0;const results=[],start=Date.now();
for(const x of cases){const t=Date.now();try{const r=await fetch(url,{method:"POST",redirect:"error",headers:{"Content-Type":"application/json",Authorization:"Bearer "+key},body:JSON.stringify({model,messages:[{role:"system",content:extractionPrompt},{role:"user",content:JSON.stringify({body:x.source,form:{}})}],temperature:0.1,max_tokens:4500,response_format:{type:"json_object"}}),signal:AbortSignal.timeout(60000)});if(!r.ok)throw Error("HTTP "+r.status);const j=await r.json(),parsed=JSON.parse(j.choices[0].message.content),actual=normalizeExtraction(parsed,x.source).fields;tokens+=j.usage?.total_tokens||0;const diffs=[];for(const [field,expected] of Object.entries(x.expected)){total++;const v=actual[field]??null;if(v===expected)correct++;else{if(v==null&&expected!=null)omissions++;if(v!=null&&expected==null)falseWrites++;diffs.push({field,expected,actual:v});}}results.push({id:x.id,ms:Date.now()-t,diffs});}catch(e){errors++;total+=Object.keys(x.expected).length;results.push({id:x.id,error:String(e.message).slice(0,150)});}}
console.log(JSON.stringify({model,cases:cases.length,correct,total,exactAccuracy:total?correct/total:null,omissions,falseWrites,errors,tokens,elapsedMs:Date.now()-start,results},null,2));if(errors)process.exitCode=1;})();
