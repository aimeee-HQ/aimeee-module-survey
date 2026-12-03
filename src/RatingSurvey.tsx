import {useEffect, useRef, useState} from 'react';
import type {FormEvent} from 'react';
import {ageOptions, features} from './survey-data';
import ModulePreview from './ModulePreview';
import './rating.css';

declare const SURVEY_API: string;
const groups = [...new Set(features.map(feature => feature.group))];
const draftKey = 'aimeee-feature-ratings-v3';
const labels = ['完全唔需要', '用處唔大', '可能有用', '幾有用', '非常有用'];

function readDraft() {
  try {
    const draft = JSON.parse(localStorage.getItem(draftKey) || 'null');
    if (draft) return draft as {ratings: Record<string, number>; ages: string[]; missing: string; responseId: string};
  } catch {}
  return {ratings: {}, ages: [], missing: '', responseId: crypto.randomUUID()};
}

export default function RatingSurvey() {
  const [draft, setDraft] = useState(readDraft);
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const heading = useRef<HTMLHeadingElement>(null);
  const {ratings, ages, missing, responseId} = draft;
  const current = features.filter(feature => feature.group === groups[step]);

  useEffect(() => {
    if (sent) return;
    try { localStorage.setItem(draftKey, JSON.stringify(draft)); } catch {}
  }, [draft, sent]);

  function go(next: number) {
    setStep(next);
    setError('');
    requestAnimationFrame(() => {
      heading.current?.focus();
      heading.current?.scrollIntoView({block: 'start'});
    });
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy || features.some(feature => !ratings[feature.id])) return;
    setBusy(true);
    setError('');
    try {
      const response = await fetch(new URL('/api/responses', SURVEY_API), {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({version: 3, responseId, ratings, ages, missing}),
      });
      if (!response.ok) throw new Error('Submission failed');
      try { localStorage.removeItem(draftKey); } catch {}
      setSent(true);
      window.scrollTo(0, 0);
    } catch {
      setError('暫時未能提交。你嘅評分已保留，請稍後再試。');
    } finally {
      setBusy(false);
    }
  }

  return <main className="rating-survey">
    <a href="https://aimeee.ai/" className="brand"><img src="./brand/aimeee-logo.svg" alt="Aimeee"/></a>
    {sent ? <h1>多謝你！我哋已收到你嘅評分。</h1> : <>
      <h1>媽媽功能心願單</h1>
      <p>睇吓每個功能點用，按你屋企嘅需要畀 1 至 5 粒星。</p>
      <progress value={features.filter(feature => ratings[feature.id]).length} max={features.length} aria-label="評分進度"/>
      <p>已評 {features.filter(feature => ratings[feature.id]).length} / {features.length} 項</p>
      <form onSubmit={submit}>
        <h2 tabIndex={-1} ref={heading}>{groups[step] ?? '送出評分'}</h2>
        {step < groups.length ? <>
          <p>第 {step + 1} / {groups.length} 個類別</p>
          <div className="rating-cards">{current.map(feature => <article className={'rating-card ' + feature.tone} key={feature.id}>
            <h3>{feature.title}</h3>
            <p>{feature.description}</p>
            <ModulePreview type={feature.id}/>
            <fieldset>
              <legend>呢個功能對你有幾有用？</legend>
              <div className="rating-stars">{labels.map((label, index) => <label key={label}>
                <input type="radio" name={feature.id} value={index + 1}
                  checked={ratings[feature.id] === index + 1}
                  onChange={() => setDraft(previous => ({...previous, ratings: {...previous.ratings, [feature.id]: index + 1}}))}/>
                <span aria-hidden="true">{ratings[feature.id] >= index + 1 ? '★' : '☆'}</span>
                <span className="rating-sr">{index + 1} 粒星，{label}</span>
              </label>)}</div>
              <p className="rating-scale">{labels[ratings[feature.id] - 1] ?? '1 星 完全唔需要 · 5 星 非常有用'}</p>
            </fieldset>
          </article>)}</div>
        </> : <>
          <fieldset><legend>孩子年齡（選填）</legend>
            <div className="rating-ages">{ageOptions.map(age => <label key={age}><input type="checkbox" checked={ages.includes(age)}
              onChange={event => {
                const checked = event.target.checked;
                setDraft(previous => ({...previous, ages: checked ? [...previous.ages, age] : previous.ages.filter(value => value !== age)}));
              }}/>{age}</label>)}</div>
          </fieldset>
          <label className="rating-feedback">仲有咩想 Aimeee 幫到你？（選填）
            <textarea maxLength={2000} value={missing} onChange={event => {
              const value = event.target.value;
              setDraft(previous => ({...previous, missing: value}));
            }}/>
          </label>
          <p>請避免填寫姓名、聯絡資料或其他個人資料。 <a href="https://aimeee.ai/legal/privacy.html">私隱政策</a></p>
        </>}
        {error && <p role="alert">{error}</p>}
        <div className="rating-actions">
          {step > 0 && <button type="button" onClick={() => go(step - 1)} disabled={busy}>上一步</button>}
          {step < groups.length ? <button type="button" onClick={() => {
            const unanswered = current.find(feature => !ratings[feature.id]);
            if (unanswered) {
              setError('請先為呢個類別嘅每個功能畀星。');
              document.querySelector<HTMLInputElement>('input[name="' + unanswered.id + '"]')?.focus();
            } else go(step + 1);
          }}>下一步</button> : <button type="submit" disabled={busy}>{busy ? '提交緊…' : '送出評分'}</button>}
        </div>
      </form>
    </>}
    <footer className="rating-related">
      <a href="https://aimeee-survey.agnes-iff.workers.dev/">Aimeee 媽媽答覆盲測</a>
      <p>想比較四個 AI 嘅答覆？請用 Aimeee 發畀你嘅個人邀請連結參加。</p>
    </footer>
  </main>;
}
