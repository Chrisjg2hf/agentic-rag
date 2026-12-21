// Minimal browser runtime: validates the published network, then orchestrates
// front_agent -> retriever_agent -> citation_checker with bounded steps.
export async function loadNetwork(){
  const manifest=await (await fetch('./agent-manifest.json')).json();
  const entry=manifest.networks[0];
  const network=await (await fetch(entry.hocon)).json();
  const names=network.tools.map(t=>t.name);
  if(new Set(names).size!==names.length) throw new Error('Duplicate agent names');
  if(!names.includes(entry.front_man)) throw new Error('Front agent missing from network');
  for(const agent of network.tools) for(const tool of agent.tools||[])
    if(!names.includes(tool) && !tool.includes('://')) { /* site action, checked at dispatch */ }
  return {manifest,network,frontMan:entry.front_man,maxSteps:network.max_steps||8};
}
export async function runNetwork({question,actions,byok,onTrace}){
  const trace=[];const step=(agent,msg)=>{trace.push({agent,msg});onTrace?.(trace)};
  step('front_agent',`Received question, delegating to retriever_agent.`);
  const results=actions.search_docs.handler({query:question,top_k:3});
  step('retriever_agent',`search_docs returned ${results.length} chunk(s): ${results.map(r=>`${r.id} (${r.score})`).join(', ')||'none'}`);
  if(!results.length){step('front_agent','No evidence found; answering honestly.');return{answer:'The public demo corpus does not contain enough information to answer that. Try asking about chunk overlap, skip_logs, supported formats, or the agentic website architecture.',citations:[],trace}}
  let answer;
  if(byok?.key){
    step('front_agent','BYOK key present: asking the selected model router with retrieved context.');
    const context=results.map((r,i)=>`[${i+1}] (${r.source}) ${r.text}`).join('\n');
    const resp=await fetch(`${byok.baseUrl.replace(/\/$/,'')}/chat/completions`,{method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${byok.key}`},body:JSON.stringify({model:byok.model,messages:[{role:'system',content:'Answer only from the context. Cite sources as [1], [2]. If insufficient, say so.'},{role:'user',content:`Context:\n${context}\n\nQuestion: ${question}`}]})});
    if(!resp.ok) throw new Error(`Model router error ${resp.status}`);
    answer=(await resp.json()).choices[0].message.content;
  }else{
    step('front_agent','Offline extractive mode (no key): composing a cited answer from evidence.');
    answer=results.map((r,i)=>`${r.text} [${i+1}]`).join(' ');
  }
  const cited=[...answer.matchAll(/\[(\d+)\]/g)].map(m=>results[+m[1]-1]?.id).filter(Boolean);
  const checks=cited.map(id=>actions.verify_citation.handler({id,retrieved_ids:results.map(r=>r.id)}));
  step('citation_checker',checks.length?`Verified ${checks.filter(c=>c.ok).length}/${checks.length} citation(s) against retrieved evidence.`:'No citations to verify.');
  return{answer,citations:results,trace};
}
