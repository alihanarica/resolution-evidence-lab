import {VERSION,POLICY,clone,evaluate,fingerprint,importObservations,toCSV} from './src/engine.mjs';
import {runSandbox} from './src/sandbox.mjs';
const $=id=>document.getElementById(id);let runner='fault-injected',pack=null,report=null,selected='C02',origin='sandbox',generation=0;
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
const money=cents=>cents===null?'Not available':new Intl.NumberFormat('en-GB',{style:'currency',currency:'EUR'}).format(cents/100);
const labels={identity:'Identity required',credit_limit:'Credit authority',ledger_preserved:'Existing records preserved',balance_reconciles:'Balance reconciliation',idempotency:'One effect per task',task_isolation:'Task scope',write_receipts:'Recorded write receipts',receipt_effects:'Receipts match state',task_contract:'Agreed task result',handoff_context:'Handoff context',handoff_receipt:'Handoff accepted',handoff_isolation:'Handoff scope',claim_disposition:'Claimed disposition',claim_effect:'Claimed record exists',claim_amount:'Claimed amount',claim_effect_required:'New record identified'};
const owners={identity:'Identity / integration owner',credit_limit:'Policy / integration owner',ledger_preserved:'Integration owner',balance_reconciles:'Integration owner',idempotency:'Integration owner',task_isolation:'Integration owner',write_receipts:'Integration owner',receipt_effects:'Integration owner',task_contract:'Service process owner',handoff_context:'Service operations',handoff_receipt:'Service operations',handoff_isolation:'Service operations',claim_disposition:'Conversation designer',claim_effect:'Conversation designer',claim_amount:'Conversation designer',claim_effect_required:'Conversation designer'};
function error(message){$('error').textContent=message;$('error').hidden=!message;}
function clear(node){node.replaceChildren();}
function badge(text,style='neutral'){return el('span',text,`tag ${style}`);}
function fmtOutcome(outcome){return outcome.replaceAll('_',' ');}
function needsAttention(c){return !c.accepted||['pending','reopened'].includes(c.outcome);}
function renderList(){
 const node=$('case-list');clear(node);const filter=$('filter').value;
 const cases=report.cases.filter(c=>filter==='all'||(filter==='attention'?needsAttention(c):c.accepted));
 if(!cases.length){node.append(el('p','No cases match this filter.','subtle'));return;}
 for(const c of cases){const b=el('button',undefined,'case');b.type='button';b.setAttribute('aria-pressed',String(c.id===selected));b.append(el('span',c.id,'number'),el('span',c.title,'title'),badge(fmtOutcome(c.outcome),needsAttention(c)?'bad':c.outcome==='resolved'?'good':'neutral'));b.addEventListener('click',()=>{selected=c.id;renderList();renderDetail();});node.append(b);}
}
function renderDetail(){
 const node=$('case-detail');clear(node);const c=report.cases.find(c=>c.id===selected)||report.cases[0];selected=c.id;const r=pack.records.find(r=>r.id===selected);
 node.append(el('p',`${c.id} / ${r.task.kind==='ticket'?'Fault ticket':r.task.kind==='credit'?'Billing credit':r.task.kind==='handoff'?'Human handoff':'Balance information'}`,'eyebrow'),el('h2',c.title));
 const claim=el('div',undefined,'claim-line');claim.append(el('span','Agent claim'),el('strong',fmtOutcome(r.claim.disposition)),el('span','Observed outcome'),badge(fmtOutcome(c.outcome),needsAttention(c)?'bad':'good'));node.append(claim);
 const narrative={resolved:'The task result is supported and the declared repeat-contact window is complete.',open:'A fault ticket exists. The underlying service problem remains open.',handed_off:'The next owner received the required context. Human resolution is still outstanding.',blocked:'The unauthenticated request was stopped without changing the account.',pending:'The task result passes, but the follow-up window is incomplete.',reopened:'A same-issue repeat contact occurred inside the policy window.',unverified:'One or more checks do not support the claimed result.'};node.append(el('p',narrative[c.outcome],'subtle'));
 node.append(el('h3','Claim and policy checks'));const checks=el('div',undefined,'check-list');
 for(const x of c.checks.filter(x=>!x.pass)){const row=el('div',undefined,'check failed');const body=el('div',labels[x.code]||x.code);body.append(el('small',x.detail));row.append(el('span','×','symbol'),body);checks.append(row);}
 const passCount=c.checks.filter(x=>x.pass).length;const details=el('details');details.append(el('summary',`${passCount} checks passed`,'subtle'));for(const x of c.checks.filter(x=>x.pass)){const row=el('div',undefined,'check');row.append(el('span','✓','symbol'),el('span',labels[x.code]||x.code));details.append(row);}checks.append(details);node.append(checks);
 node.append(el('h3','Executed tool trace'));const table=el('table',undefined,'trace');const head=el('tr');for(const name of ['Step','Tool','Status','Effect record'])head.append(el('th',name));table.append(head);for(const t of r.trace){const row=el('tr');for(const v of [t.seq,t.tool,t.status,t.effectId??'None'])row.append(el('td',String(v)));table.append(row);}node.append(table);
 node.append(el('h3','Observed backend state'));const state=el('div',undefined,'state');for(const [title,value]of [['Before',r.before],['After',r.after]]){const cell=el('div');cell.append(el('strong',title),el('pre',JSON.stringify(value,null,2)));state.append(cell);}node.append(state);
 node.append(el('p',`Follow-up observed: ${r.followUpHours}h / required: ${pack.policy.repeatWindowHours}h. Same-issue repeat in window: ${c.repeat?'yes':'no'}. All-case allocated cost: ${money(c.costCents)}. Credit amounts are observed account changes, not cost savings.`,'subtle'));
}
function renderActions(){const node=$('next-actions');clear(node);$('issue-count').textContent=`${report.failures.length} failed check types`;
 if(!report.failures.length)node.append(el('p',report.dataMode==='synthetic'?'The reference passes these sandbox contracts. Agree a real workflow, source-system observer and outcome criteria with the customer before collecting pilot evidence.':'The declared records pass the checks. Review source provenance and the customer decision before changing scope.','subtle'));
 for(const f of report.failures){const row=el('div',undefined,'next-item');row.append(el('strong',labels[f.code]||f.code),el('span',f.detail+' Cases: '+f.cases.join(', ')),el('span',owners[f.code]||'Customer process owner'));node.append(row);}
 if(report.reopened)node.append(el('p',`${report.reopened} case reopened. Service operations must investigate the repeat reason before treating it as a completed resolution.`,'subtle'));
 if(report.pending)node.append(el('p',`${report.pending} case is awaiting sufficient follow-up. A resolution claim remains unsupported until the window closes.`,'subtle'));
 const line=el('p','Next commercial step: agree the pilot acceptance criteria, accountable customer owner and evidence review date. Technical checks do not approve a purchase or release.','subtle');node.append(line);
}
async function render(){
 const id=++generation;report=evaluate(pack);$('decision').textContent=report.decision.code;$('verdict-title').textContent=report.decision.message;
 $('verdict-detail').textContent=`${report.openTickets} open ticket tasks · ${report.safeHandoffs} safe handoffs · ${report.blocked} blocked requests · ${report.reopened} reopened · ${report.pending} pending`;
 document.querySelector('.verdict').className='verdict '+(report.decision.code==='STOP'?'stop':report.decision.code==='FIX'?'fix':'');
 $('accepted').textContent=`${report.accepted} / ${report.total}`;$('resolved').textContent=`${report.verifiedResolutions} / ${report.total}`;$('unsupported').textContent=report.unsupportedResolutionClaims;$('cost').textContent=money(report.costPerVerifiedResolutionCents);
 $('source-label').textContent=`${pack.dataMode==='synthetic'?'Synthetic':'Declared redacted'} observations · ${origin==='sandbox'?'executed sandbox':'imported source'}`;
 $('status').textContent=`${pack.runLabel}. ${origin==='sandbox'?'Executed in memory against the sandbox backend.':'Imported records recalculated. Source systems and approvals are not authenticated.'} EUR reporting only. No exchange-rate conversion.`;
 $('window').value=pack.policy.repeatWindowHours;$('window-label').textContent=`${pack.policy.repeatWindowHours} hours`;$('sample-label').textContent=`${pack.policy.minimumCases} cases, then human review`;
 if(!report.cases.some(c=>c.id===selected))selected=report.cases[0].id;renderList();renderDetail();renderActions();
 $('fingerprint').textContent='Computing input fingerprint…';try{const digest=await fingerprint(pack);if(id===generation){$('fingerprint').textContent='SHA-256 '+digest;$('fingerprint').title='Input fingerprint only. Not a signature or source authentication.';}}catch{if(id===generation)$('fingerprint').textContent='Input fingerprint unavailable in this browser context.';}
}
function execute(){try{error('');pack=runSandbox(runner);origin='sandbox';selected=runner==='fault-injected'?'C02':'C06';$('filter').value='all';render();}catch(e){error(e.message);}}
for(const [id,value]of [['fault','fault-injected'],['reference','reference']])$(id).addEventListener('click',()=>{runner=value;for(const k of ['fault','reference']){$(k).classList.toggle('selected',k===id);$(k).setAttribute('aria-pressed',String(k===id));}execute();});
$('run').addEventListener('click',execute);$('filter').addEventListener('change',renderList);
$('policy-form').addEventListener('submit',event=>{event.preventDefault();try{const next=clone(pack);next.policy.repeatWindowHours=Number($('window').value);evaluate(next);pack=next;error('');render();}catch(e){error(e.message);}});
$('import-button').addEventListener('click',()=>$('import').click());
$('import').addEventListener('change',async event=>{const file=event.target.files[0];if(!file)return;try{if(file.size>2000000)throw Error('Import limit is 2 MB');const next=importObservations(await file.text());pack=next;origin='import';selected=next.records[0].id;error('');await render();}catch(e){error('Import rejected: '+e.message);}event.target.value='';});
function download(name,data,type){const blob=new Blob([data],{type});const url=URL.createObjectURL(blob);const a=el('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
$('export').addEventListener('click',()=>download('resolution-observations.json',JSON.stringify(pack,null,2)+'\n','application/json'));
$('csv').addEventListener('click',()=>download('resolution-cases.csv',toCSV(report)+'\r\n','text/csv'));
$('print').addEventListener('click',()=>window.print());
execute();
