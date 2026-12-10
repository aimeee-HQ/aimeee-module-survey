import {useEffect,useRef,useState} from 'react';

export default function ModuleDescription({id,text}:{id:string,text:string}){
 const paragraph=useRef<HTMLParagraphElement>(null);
 const [expanded,setExpanded]=useState(false);
 const [overflowing,setOverflowing]=useState(false);
 useEffect(()=>{
  const element=paragraph.current;
  if(!element)return;
  const measure=()=>setOverflowing(element.scrollHeight>parseFloat(getComputedStyle(element).lineHeight)*3+1);
  const observer=new ResizeObserver(measure);
  observer.observe(element);
  measure();
  return()=>observer.disconnect();
 },[text]);
 return <div className="module-description"><p id={'description-'+id} ref={paragraph} className={expanded?'':'description-clamped'}>{text}</p>{overflowing&&<button type="button" aria-expanded={expanded} aria-controls={'description-'+id} onClick={()=>setExpanded(value=>!value)}>{expanded?'收起介紹':'展開介紹'}</button>}</div>;
}
