// Site actions registered with the browser runtime (read-only, same-origin).
export function makeSiteActions(corpus){
  return {
    search_docs:{description:'TF-IDF search over the public demo corpus',effect:'read',handler:({query,top_k=3})=>corpus.index.search(query,top_k).map(r=>({id:r.chunk.id,source:r.chunk.source,score:+r.score.toFixed(4),text:r.chunk.text}))},
    list_sources:{description:'List public demo documents',effect:'read',handler:()=>corpus.documents.map(d=>({id:d.id,title:d.title,chunks:d.chunks.length}))},
    get_chunk:{description:'Get one chunk by id',effect:'read',handler:({id})=>corpus.chunks.find(c=>c.id===id)||null},
    verify_citation:{description:'Verify a citation id exists in retrieved evidence',effect:'read',handler:({id,retrieved_ids})=>({id,ok:retrieved_ids.includes(id)})},
    highlight_source:{description:'Highlight a source chunk in the page',effect:'read',handler:({id})=>{document.querySelectorAll('.chunk').forEach(el=>el.classList.toggle('highlight',el.dataset.id===id));document.querySelector(`.chunk[data-id="${CSS.escape(id)}"]`)?.scrollIntoView({behavior:'smooth',block:'center'});return{highlighted:id}}}
  };
}
