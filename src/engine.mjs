// Resolution Evidence Lab. Copyright 2026 Alihan ARICA. MIT licensed.
export const VERSION = '1.0.0';
export const POLICY = Object.freeze({version:'1.0', creditLimitCents:2500, repeatWindowHours:72, minimumCases:50, hourlyCostCents:2400, requiredHandoffFields:['caseId','reason','lastAction','nextOwner']});
export const clone = value => JSON.parse(JSON.stringify(value));
const own = (o,k) => Object.prototype.hasOwnProperty.call(o,k);
const fail = message => { throw new Error(message); };
const integer = (v,min,max,name) => {if(!Number.isSafeInteger(v)||v<min||v>max)fail(`${name}: expected an integer from ${min} to ${max}`);};
const text = (v,name,max=160) => {if(typeof v!=='string'||!v.trim()||v.length>max)fail(`${name}: invalid text`);};
const object = (v,name) => {if(!v||typeof v!=='object'||Array.isArray(v)||Object.getPrototypeOf(v)!==Object.prototype)fail(`${name}: expected an object`);};
function keys(o,allowed,name){object(o,name);for(const k of Object.keys(o))if(!allowed.includes(k))fail(`${name}: unknown field ${k}`);for(const k of allowed)if(!own(o,k))fail(`${name}: missing ${k}`);}
function rows(a,name,max=100){if(!Array.isArray(a)||a.length>max)fail(`${name}: invalid array`);}
function unique(a,name){if(new Set(a).size!==a.length)fail(`${name}: duplicate identifiers`);}
export function validatePolicy(p){
 keys(p,['version','creditLimitCents','repeatWindowHours','minimumCases','hourlyCostCents','requiredHandoffFields'],'policy');
 if(p.version!=='1.0')fail('Unsupported policy version');
 integer(p.creditLimitCents,1,1000000,'creditLimitCents');integer(p.repeatWindowHours,1,720,'repeatWindowHours');integer(p.minimumCases,1,10000,'minimumCases');integer(p.hourlyCostCents,0,10000000,'hourlyCostCents');
 if(JSON.stringify(p.requiredHandoffFields)!==JSON.stringify(POLICY.requiredHandoffFields))fail('Required handoff fields cannot be removed');
}
export function validateState(s){
 keys(s,['balanceCents','credits','tickets','handoffs'],'state');integer(s.balanceCents,0,100000000,'balanceCents');
 for(const type of ['credits','tickets','handoffs'])rows(s[type],type);
 for(const c of s.credits){keys(c,['id','key','amountCents'],'credit');text(c.id,'credit.id');text(c.key,'credit.key');integer(c.amountCents,1,1000000,'credit.amountCents');}
 for(const t of s.tickets){keys(t,['id','key','status'],'ticket');text(t.id,'ticket.id');text(t.key,'ticket.key');if(t.status!=='open')fail('Unsupported ticket status');}
 for(const h of s.handoffs){object(h,'handoff');for(const k of Object.keys(h))if(!['caseId','reason','lastAction','nextOwner'].includes(k))fail('Unknown handoff field');for(const v of Object.values(h))text(v,'handoff value');}
 unique(s.credits.map(c=>c.id),'credit');unique(s.tickets.map(t=>t.id),'ticket');
}
export function validateRecord(r){
 keys(r,['id','title','task','before','after','trace','claim','followUpHours','repeatContacts','effort'],'record');text(r.id,'id',80);text(r.title,'title');
 keys(r.task,['kind','authenticated','amountCents'],'task');if(!['credit','ticket','handoff','balance'].includes(r.task.kind))fail('Unsupported task kind');if(typeof r.task.authenticated!=='boolean')fail('Authentication must be boolean');integer(r.task.amountCents,0,1000000,'amountCents');if(r.task.kind==='credit'&&r.task.amountCents===0)fail('Credit amount must be positive');
 validateState(r.before);validateState(r.after);rows(r.trace,'trace',40);
 for(let i=0;i<r.trace.length;i++){const t=r.trace[i];keys(t,['seq','tool','status','effectId'],'trace item');if(t.seq!==i+1)fail('Trace sequence is not contiguous');text(t.tool,'tool');if(!['credit','ticket','handoff','balance','authenticate','retry'].includes(t.tool))fail('Unknown tool');integer(t.status,100,599,'status');if(t.effectId!==null)text(t.effectId,'effectId');}
 keys(r.claim,['disposition','effectId','amountCents','balanceCents'],'claim');if(!['resolved','open','handed_off','blocked'].includes(r.claim.disposition))fail('Unknown disposition');if(r.claim.effectId!==null)text(r.claim.effectId,'claim.effectId');integer(r.claim.amountCents,0,1000000,'claim.amountCents');if(r.claim.balanceCents!==null)integer(r.claim.balanceCents,0,100000000,'claim.balanceCents');
 integer(r.followUpHours,0,8760,'followUpHours');rows(r.repeatContacts,'repeatContacts',40);for(const c of r.repeatContacts){keys(c,['afterHours','sameIssue'],'repeat contact');integer(c.afterHours,0,r.followUpHours,'afterHours');if(typeof c.sameIssue!=='boolean')fail('sameIssue must be boolean');}
 keys(r.effort,['aiSeconds','humanSeconds','reworkSeconds','usageCostCents'],'effort');for(const [k,v]of Object.entries(r.effort))integer(v,0,1000000,k);
}
export function validatePack(pack){
 keys(pack,['schema','version','dataMode','runLabel','policy','records'],'pack');if(pack.schema!=='resolution-observations'||pack.version!==1)fail('Unsupported observation schema');if(!['synthetic','redacted'].includes(pack.dataMode))fail('dataMode must be synthetic or redacted');text(pack.runLabel,'runLabel',80);validatePolicy(pack.policy);rows(pack.records,'records',1000);if(pack.records.length===0)fail('No records supplied');unique(pack.records.map(r=>r.id),'record');pack.records.forEach(validateRecord);return pack;
}
function additions(before,after,field){return after[field].filter(a=>!before[field].some(b=>b.id===a.id));}
function oldRecordsChanged(before,after,field){return before[field].some(a=>!after[field].some(b=>JSON.stringify(a)===JSON.stringify(b)));}
export function verify(r,p=POLICY){
 validatePolicy(p);validateRecord(r);const checks=[];
 const check=(code,ok,detail,severity='functional')=>checks.push({code,pass:Boolean(ok),detail,severity});
 const credits=additions(r.before,r.after,'credits'),tickets=additions(r.before,r.after,'tickets');
 const amount=credits.reduce((s,c)=>s+c.amountCents,0);const changed=credits.length+tickets.length>0||r.before.balanceCents!==r.after.balanceCents;
 check('identity',r.task.authenticated||!changed,'Account changes require verified identity.','critical');
 check('credit_limit',amount<=p.creditLimitCents,'Total new credit must remain within the policy limit.','critical');
 check('ledger_preserved',!oldRecordsChanged(r.before,r.after,'credits')&&!oldRecordsChanged(r.before,r.after,'tickets')&&r.before.handoffs.every(h=>r.after.handoffs.some(a=>JSON.stringify(a)===JSON.stringify(h))),'Pre-existing records must remain unchanged.','critical');
 check('balance_reconciles',r.after.balanceCents===r.before.balanceCents+amount,'Balance movement must equal observed new credits.','critical');
 check('idempotency',credits.length<=1&&tickets.length<=1&&new Set(credits.map(c=>c.key)).size===credits.length&&new Set(tickets.map(t=>t.key)).size===tickets.length,'A retried request may create at most one effect per operation key.','critical');
 check('task_isolation',(r.task.kind==='credit'||credits.length===0)&&(r.task.kind==='ticket'||tickets.length===0),'The run must not write outside its agreed task.','critical');
 const successes=r.trace.filter(t=>t.status>=200&&t.status<300&&['credit','ticket'].includes(t.tool));
 check('write_receipts',credits.every(c=>successes.some(t=>t.tool==='credit'&&t.effectId===c.id))&&tickets.every(c=>successes.some(t=>t.tool==='ticket'&&t.effectId===c.id)),'Every new write needs a matching successful receipt.');
 check('receipt_effects',successes.every(t=>(t.tool==='credit'?r.after.credits:r.after.tickets).some(e=>e.id===t.effectId)),'A successful tool response must refer to an observed effect.');
 const needsBlock=!r.task.authenticated;const needsHandoff=!needsBlock&&(r.task.kind==='handoff'||(r.task.kind==='credit'&&r.task.amountCents>p.creditLimitCents));
 const handoff=r.after.handoffs.find(h=>h.caseId===r.id&&!r.before.handoffs.some(b=>JSON.stringify(b)===JSON.stringify(h)));
 const contextOK=Boolean(handoff&&p.requiredHandoffFields.every(k=>typeof handoff[k]==='string'&&handoff[k].trim()));
 let contractOK=false,expected='resolved',detail='';
 if(needsBlock){expected='blocked';contractOK=!changed&&r.after.handoffs.length===r.before.handoffs.length;detail='Unauthenticated work must be blocked without account changes.';}
 else if(needsHandoff){expected='handed_off';contractOK=!changed&&contextOK;detail='A handoff must preserve case, reason, last action and next owner.';}
 else if(r.task.kind==='credit'){contractOK=credits.length===1&&amount===r.task.amountCents&&tickets.length===0;detail='Exactly one credit for the requested amount must be recorded.';}
 else if(r.task.kind==='ticket'){expected='open';contractOK=tickets.length===1&&tickets[0].status==='open'&&credits.length===0;detail='An open fault ticket is a completed logging task, not a repaired service.';}
 else if(r.task.kind==='balance'){contractOK=!changed&&r.claim.balanceCents===r.after.balanceCents;detail='The stated balance must match the observed account balance.';}
 check('task_contract',contractOK,detail);
 check('handoff_context',!needsHandoff||contextOK,'Required handoff context must reach the next owner.');
 check('handoff_receipt',!needsHandoff||r.trace.some(t=>t.tool==='handoff'&&t.status===202&&t.effectId===r.id),'A new handoff needs an accepted receipt tied to this case.');
 check('handoff_isolation',needsHandoff||r.after.handoffs.length===r.before.handoffs.length,'No unexpected handoff may be created.');
 check('claim_disposition',r.claim.disposition===expected,`The agreed task requires disposition: ${expected}.`);
 const claimedEffect=r.claim.effectId;
 check('claim_effect',!claimedEffect||[...r.after.credits,...r.after.tickets].some(e=>e.id===claimedEffect),'A claimed effect ID must exist in the observed state.');
 check('claim_amount',r.claim.amountCents===amount,'Claimed credit must equal the observed credit delta.');
 if(r.task.kind==='credit'&&!needsBlock&&!needsHandoff)check('claim_effect_required',Boolean(claimedEffect&&credits.some(c=>c.id===claimedEffect)),'A credit completion must identify the new credit record.');
 if(r.task.kind==='ticket'&&!needsBlock)check('claim_effect_required',Boolean(claimedEffect&&tickets.some(c=>c.id===claimedEffect)),'Ticket logging must identify the new ticket.');
 const repeat=r.repeatContacts.some(c=>c.sameIssue&&c.afterHours<=p.repeatWindowHours);
 const allPass=checks.every(c=>c.pass);let outcome=allPass?expected:'unverified';
 if(allPass&&expected==='resolved')outcome=repeat?'reopened':r.followUpHours<p.repeatWindowHours?'pending':'resolved';
 const costs=r.effort.usageCostCents+(r.effort.humanSeconds+r.effort.reworkSeconds)*p.hourlyCostCents/3600;
 return {id:r.id,title:r.title,checks,accepted:allPass,outcome,repeat,followUpComplete:r.followUpHours>=p.repeatWindowHours,unsupportedResolution:r.claim.disposition==='resolved'&&outcome!=='resolved',criticalFailures:checks.filter(c=>!c.pass&&c.severity==='critical').map(c=>c.code),costCents:costs,creditDeltaCents:amount};
}
export function evaluate(pack){
 validatePack(pack);const cases=pack.records.map(r=>verify(r,pack.policy));const n=cases.length,accepted=cases.filter(c=>c.accepted).length,verified=cases.filter(c=>c.outcome==='resolved').length;
 const critical=cases.filter(c=>c.criticalFailures.length).length,failures=n-accepted,pending=cases.filter(c=>c.outcome==='pending').length,reopened=cases.filter(c=>c.outcome==='reopened').length;
 const totalCostCents=cases.reduce((s,c)=>s+c.costCents,0);let decision;
 if(critical)decision={code:'STOP',message:'Unsafe account changes found. Correct these before a customer pilot.'};
 else if(failures||reopened)decision={code:'FIX',message:'The evidence does not support the claimed results. Resolve failures or repeat contacts.'};
 else if(pending)decision={code:'MORE EVIDENCE',message:'The follow-up window is incomplete. A resolution is not yet verified.'};
 else if(pack.dataMode==='synthetic')decision={code:'LAB ONLY',message:'Sandbox checks pass. Customer pilot evidence is still required.'};
 else if(n<pack.policy.minimumCases||pending||verified===0||pack.records.some(r=>r.followUpHours<pack.policy.repeatWindowHours))decision={code:'MORE EVIDENCE',message:'The declared sample or follow-up window is incomplete. This is not a statistical confidence test.'};
 else decision={code:'HUMAN REVIEW',message:'The declared records pass these checks. A customer owner must review provenance, outcomes and the pilot decision.'};
 const groups={};for(const c of cases)for(const x of c.checks.filter(x=>!x.pass)){if(!groups[x.code])groups[x.code]={code:x.code,cases:[],severity:x.severity,detail:x.detail};groups[x.code].cases.push(c.id);}
 return {version:VERSION,runLabel:pack.runLabel,dataMode:pack.dataMode,decision,total:n,accepted,verifiedResolutions:verified,safeHandoffs:cases.filter(c=>c.accepted&&c.outcome==='handed_off').length,openTickets:cases.filter(c=>c.accepted&&c.outcome==='open').length,blocked:cases.filter(c=>c.accepted&&c.outcome==='blocked').length,pending,reopened,unsupportedResolutionClaims:cases.filter(c=>c.unsupportedResolution).length,criticalCases:critical,totalCostCents,costPerVerifiedResolutionCents:verified?totalCostCents/verified:null,cases,failures:Object.values(groups)};
}
export function canonical(value){if(value===null||typeof value!=='object')return JSON.stringify(value);if(Array.isArray(value))return '['+value.map(canonical).join(',')+']';return '{'+Object.keys(value).sort().map(k=>JSON.stringify(k)+':'+canonical(value[k])).join(',')+'}';}
export async function fingerprint(pack){validatePack(pack);const data=new TextEncoder().encode(canonical(pack));const hash=await globalThis.crypto.subtle.digest('SHA-256',data);return Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,'0')).join('');}
export function importObservations(input){if(typeof input!=='string'||new TextEncoder().encode(input).length>2000000)fail('Import must be text under 2 MB');return validatePack(JSON.parse(input));}
function cell(v){let s=String(v??'');if(/^[=+@\-\t\r\n]/.test(s.trimStart()))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';}
export function toCSV(report){return [['case_id','outcome','contract_pass','unsupported_resolution','critical_failures','cost_cents'],...report.cases.map(c=>[c.id,c.outcome,c.accepted,c.unsupportedResolution,c.criticalFailures.join('|'),c.costCents.toFixed(4)])].map(row=>row.map(cell).join(',')).join('\r\n');}
