import {loadCorpus} from './runtime/rag.js';
import {loadNetwork,runNetwork} from './runtime/runtime.js';
import {makeSiteActions} from './site-actions.js';
const $=s=>document.querySelector(s);
const corpus=await loadCorpus();const actions=makeSiteActions(corpus);
const {manifest}=await loadNetwork();
$('#corpus').innerHTML=corpus.documents.map(d=>`<h3>${d.title}</h3>`+d.chunks.map(c=>`<div class="chunk" data-id="${c.id}"><small>${c.source} · ${c.id}</small><br>${c.text}</div>`).join('')).join('');
$('.samples').innerHTML=manifest.networks[0].sample_queries.map(q=>`<button type="button">${q}</button>`).join('');
document.querySelectorAll('.samples button').forEach(b=>b.onclick=()=>{$('#q').value=b.textContent;$('#ask').requestSubmit()});
$('#ask').onsubmit=async e=>{e.preventDefault();const question=$('#q').value.trim();if(!question)return;
  $('#answer').style.display='none';$('#trace').innerHTML='';
  const byok={baseUrl:$('#baseUrl').value,model:$('#model').value,key:$('#key').value};
  try{const {answer,citations}=await runNetwork({question,actions,byok:byok.key?byok:null,
    onTrace:t=>$('#trace').innerHTML=t.map(s=>`<div>🧩 <b>${s.agent}</b>: ${s.msg}</div>`).join('')});
    $('#answer').style.display='block';
    $('#answer').innerHTML=`<p>${answer.replace(/\[(\d+)\]/g,'<a href="#" data-cite="$1">[$1]</a>')}</p>`+
      (citations.length?`<small>Sources: ${citations.map((c,i)=>`[${i+1}] ${c.source}`).join(' · ')}</small>`:'');
    document.querySelectorAll('[data-cite]').forEach(a=>a.onclick=ev=>{ev.preventDefault();actions.highlight_source.handler({id:citations[+a.dataset.cite-1].id})});
  }catch(err){$('#answer').style.display='block';$('#answer').textContent='Error: '+err.message}};
