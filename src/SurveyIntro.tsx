import type {RefObject} from 'react';

export default function SurveyIntro({rated,total,ready,headingRef,onStart}:{rated:number,total:number,ready:boolean,headingRef:RefObject<HTMLHeadingElement|null>,onStart:()=>void}){
 return <section className="survey-intro brand-intro" id="intro" aria-labelledby="intro-title">
  <h1 id="intro-title" ref={headingRef} tabIndex={-1}><span>Aimeee</span>媽媽嘅 AI 生活助手</h1>
  <img className="intro-mascot" src="./brand/aimeee-cat-v2.webp" alt="Aimeee 立體貓咪吉祥物" width="200" height="200" decoding="async"/>
  <div className="intro-copy">
   <p>Aimeee 係為媽媽而設嘅 App，希望用 AI 同實用工具幫你分擔日常。</p>
   <p>我哋希望為媽媽度身訂造最貼心、最有用嘅功能，邀請你填寫問卷，分享你嘅需要。</p>
  </div>
  <button type="button" className="primary intro-start" disabled={!ready} onClick={onStart}>{rated?`繼續問卷（已評 ${rated} / ${total}）`:'開始問卷'}<span aria-hidden="true">→</span></button>
 </section>;
}
