// In-browser TF-IDF retrieval, ported from the Python rag_retriever.py logic.
export function tokenize(text){return text.toLowerCase().match(/[a-z0-9]+/g)||[]}
export class TfidfIndex{
  constructor(chunks){this.chunks=chunks;this.df=new Map();this.docs=chunks.map(c=>{const tf=new Map();for(const t of tokenize(c.text))tf.set(t,(tf.get(t)||0)+1);for(const t of tf.keys())this.df.set(t,(this.df.get(t)||0)+1);return tf});
    this.vectors=this.docs.map(tf=>this.vectorize(tf));}
  idf(t){return Math.log((1+this.chunks.length)/(1+(this.df.get(t)||0)))+1}
  vectorize(tf){const v=new Map();let norm=0;for(const[t,c]of tf){const w=c*this.idf(t);v.set(t,w);norm+=w*w}norm=Math.sqrt(norm)||1;for(const[t,w]of v)v.set(t,w/norm);return v}
  search(query,topK=3){const tf=new Map();for(const t of tokenize(query))tf.set(t,(tf.get(t)||0)+1);const q=this.vectorize(tf);
    return this.chunks.map((chunk,i)=>{let score=0;for(const[t,w]of q)score+=w*(this.vectors[i].get(t)||0);return{chunk,score}})
      .filter(r=>r.score>0).sort((a,b)=>b.score-a.score).slice(0,topK)}
}
export async function loadCorpus(){const r=await fetch('./corpus.json');const data=await r.json();const chunks=data.documents.flatMap(d=>d.chunks.map(c=>({...c,title:d.title})));return{documents:data.documents,chunks,index:new TfidfIndex(chunks)}}
