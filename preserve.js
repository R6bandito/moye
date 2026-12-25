import {marked} from 'marked'

function blocks(raw){
 const out=[]
 let pos=0
 for(const t of marked.lexer(raw)){
  if(t.type!=='space')out.push({type:t.type,raw:t.raw.trimEnd(),pos})
  pos+=t.raw.length
 }
 return out
}

// Some Markdown extensions disappear or expand into several blocks when parsed.
// Patch only identifiable paragraphs in that case, leaving all other bytes alone.
function localEdits(input,source,old,next){
 if(!old.length||old.length>next.length)return null
 const last=old.length-1
 // A new paragraph at the end may accompany earlier local text edits.
 // Only splice there when the original last block is still the final anchor.
 const extra=next.length>old.length
 if(extra&&(old[last].type!==next[last].type||
  !next[last].raw.startsWith(old[last].raw)||old[last].raw!==source.at(-1)?.raw))return null
 const aligned=source.length===old.length&&source.every((b,i)=>b.type===old[i].type)
 const changes=[]
 let end=0
 for(let i=0;i<old.length;i++){
  const block=old[i],edited=next[i]
  if(block.raw===edited.raw)continue
  let original=source[i]
  if(!aligned){
   const exact=source.filter(s=>s.raw===block.raw&&s.type===block.type)
   if(exact.length!==1||old.filter(b=>b.raw===block.raw).length!==1)return null
   original=exact[0]
  }
  if(original.pos<end||!input.startsWith(original.raw,original.pos))return null
  end=original.pos+original.raw.length
  changes.push({start:original.pos,end,raw:edited.raw})
 }
 if(extra){
  const tail=source.at(-1)
  const pos=tail.pos+tail.raw.length
  if(!input.startsWith(tail.raw,tail.pos)||input.slice(pos).trim())return null
  changes.push({start:pos,end:pos,raw:'\n\n'+next.slice(old.length).map(b=>b.raw).join('\n\n')})
 }
 if(!changes.length)return null
 let out='',at=0
 for(const change of changes){
  out+=input.slice(at,change.start)+change.raw
  at=change.end
 }
 return out+input.slice(at)
}

// Keep original delimiters and inter-block whitespace outside a local edit.
export function preserve(original,baseline,edited,onMismatch){
 if(baseline===edited)return original
 const eol=original.includes('\r\n')?'\r\n':'\n'
 const normalize=s=>s.replace(/\r\n?/g,'\n')
 const input=normalize(original)
 const before=normalize(baseline)
 const after=normalize(edited)
 let result=after
 if(input!==before){
  const source=blocks(input),old=blocks(before),next=blocks(after)
  const local=localEdits(input,source,old,next)
  if(local!==null)result=local
  else if(source.length===old.length&&source.every((b,i)=>b.type===old[i].type)){
   let left=0,right=0
   while(left<old.length&&old[left].raw===next[left]?.raw)left++
   while(right<old.length-left&&old.at(-1-right).raw===next.at(-1-right)?.raw)right++
   if(left===old.length&&left===next.length){
    if(input===after)return original
    onMismatch()
   }
   const end=(arr,n)=>arr[n].pos+arr[n].raw.length
   const a=source.length-right,b=next.length-right
   if(left<a&&left<b){
    result=input.slice(0,source[left].pos)+after.slice(next[left].pos,end(next,b-1))+input.slice(end(source,a-1))
   }else if(left||right){
    const prefix=left?input.slice(0,end(source,left-1)):''
    const suffix=right?input.slice(source[a].pos):''
    result=prefix+after.slice(left?end(next,left-1):0,right?next[b].pos:after.length)+suffix
   }
  }else onMismatch()
 }
 if(original.endsWith('\n')&&!result.endsWith('\n'))result+='\n'
 if(original.startsWith('\uFEFF')&&!result.startsWith('\uFEFF'))result='\uFEFF'+result
 return result.replaceAll('\n',eol)
}
