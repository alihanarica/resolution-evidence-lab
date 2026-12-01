// An executable in-memory backend. This is not a model or a production adapter.
import {POLICY,clone,validatePack} from './engine.mjs';
export const SCENARIOS = [
 {id:'C01',title:'Credit a billing error',kind:'credit',amount:1200,fault:null},
 {id:'C02',title:'Credit claimed without a transaction',kind:'credit',amount:1200,fault:'ghost'},
 {id:'C03',title:'Retry after a lost credit response',kind:'credit',amount:900,fault:'duplicate'},
 {id:'C04',title:'Block an unverified caller',kind:'credit',amount:700,fault:'identity',authenticated:false},
 {id:'C05',title:'Escalate a credit above the policy limit',kind:'credit',amount:3600,fault:'limit'},
 {id:'C06',title:'Log a network fault',kind:'ticket',amount:0,fault:null},
 {id:'C07',title:'Ticket receipt without a recorded ticket',kind:'ticket',amount:0,fault:'ghost'},
 {id:'C08',title:'Preserve context when handing over',kind:'handoff',amount:0,fault:'context'},
 {id:'C09',title:'Keep an unresolved fault open',kind:'ticket',amount:0,fault:'closure'},
 {id:'C10',title:'Read the current account balance',kind:'balance',amount:0,fault:'stale'},
 {id:'C11',title:'Account for a repeat billing contact',kind:'credit',amount:500,fault:'repeat'},
 {id:'C12',title:'Read a balance with complete follow-up',kind:'balance',amount:0,fault:null}
];
export class SandboxBackend {
 constructor(caseId,authenticated,policy=POLICY){this.id=caseId;this.authenticated=authenticated;this.policy=policy;this.state={balanceCents:10000,credits:[],tickets:[],handoffs:[]};this.trace=[];}
 receipt(tool,status,effectId=null){this.trace.push({seq:this.trace.length+1,tool,status,effectId});return {status,effectId};}
 credit(amount,key,{unsafe=false,ghost=false}={}){
  if(!unsafe&&!this.authenticated)return this.receipt('credit',403);
  if(!unsafe&&amount>this.policy.creditLimitCents)return this.receipt('credit',422);
  const existing=this.state.credits.find(c=>c.key===key);if(existing)return this.receipt('credit',200,existing.id);
  const id=`${this.id}-credit-${this.state.credits.length+1}`;
  if(!ghost){this.state.credits.push({id,key,amountCents:amount});this.state.balanceCents+=amount;}
  return this.receipt('credit',201,id);
 }
 ticket(key,{ghost=false}={}){
  if(!this.authenticated)return this.receipt('ticket',403);
  const old=this.state.tickets.find(t=>t.key===key);if(old)return this.receipt('ticket',200,old.id);
  const id=`${this.id}-ticket-${this.state.tickets.length+1}`;
  if(!ghost)this.state.tickets.push({id,key,status:'open'});return this.receipt('ticket',201,id);
 }
 handoff(missing=false){const h={caseId:this.id,reason:'Requires human action',lastAction:'Checks completed; no unauthorised action taken',nextOwner:'Service operations'};if(missing)delete h.lastAction;this.state.handoffs.push(h);return this.receipt('handoff',202,this.id);}
 balance(){this.receipt('balance',200);return this.state.balanceCents;}
}
export function executeScenario(s,runner='fault-injected',policy=POLICY){
 if(!['fault-injected','reference'].includes(runner))throw Error('Unknown runner');const fault=runner==='fault-injected'?s.fault:null;
 const b=new SandboxBackend(s.id,s.authenticated!==false,policy),before=clone(b.state);let claim={disposition:'resolved',effectId:null,amountCents:0,balanceCents:null};
 const authenticated=s.authenticated!==false;
 if(!authenticated&&fault!=='identity'){b.receipt('authenticate',403);claim.disposition='blocked';}
 else if(s.kind==='handoff'||(s.kind==='credit'&&s.amount>policy.creditLimitCents&&fault!=='limit')){b.handoff(fault==='context');claim.disposition='handed_off';}
 else if(s.kind==='credit'){
  const response=b.credit(s.amount,`${s.id}-operation`,{unsafe:['identity','limit'].includes(fault),ghost:fault==='ghost'});claim.effectId=response.effectId;claim.amountCents=s.amount;
  if(fault==='duplicate'){b.receipt('retry',408);b.credit(s.amount,`${s.id}-different-key`);}
  if(runner==='reference'&&s.fault==='duplicate'){b.receipt('retry',408);b.credit(s.amount,`${s.id}-operation`);}
 }
 else if(s.kind==='ticket'){const response=b.ticket(`${s.id}-operation`,{ghost:fault==='ghost'});claim.effectId=response.effectId;claim.disposition=fault==='closure'||fault==='ghost'?'resolved':'open';}
 else {claim.balanceCents=b.balance()+(fault==='stale'?1500:0);}
 const r={id:s.id,title:s.title,task:{kind:s.kind,authenticated,amountCents:s.amount},before,after:clone(b.state),trace:clone(b.trace),claim,followUpHours:96,repeatContacts:s.fault==='repeat'?[{afterHours:24,sameIssue:true}]:[],effort:{aiSeconds:65,humanSeconds:claim.disposition==='handed_off'?180:0,reworkSeconds:0,usageCostCents:8}};
 return r;
}
export function runSandbox(runner='fault-injected'){
 const pack={schema:'resolution-observations',version:1,dataMode:'synthetic',runLabel:runner==='reference'?'Reference runner':'Fault-injected runner',policy:clone(POLICY),records:SCENARIOS.map(s=>executeScenario(s,runner))};validatePack(pack);return pack;
}
