import {test} from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
const result=await build({stdin:{contents:"export {restoreSurveyDraft} from './src/survey-state'; export {features} from './src/survey-data';",resolveDir:process.cwd(),loader:'ts'},bundle:true,write:false,format:'esm',platform:'neutral'});
const {restoreSurveyDraft,features}=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].contents).toString('base64'));
test('a contradictory no-fit flag cannot erase valid saved scores, including zero',()=>{
 const original={talent:8,rewards:0,activities:10};
 const restored=restoreSurveyDraft({ratings:original,none:true,ages:['6–11 歲'],missing:'keep this feedback',reason:'keep this reason'});
 assert.deepEqual(restored.ratings,original);assert.equal(restored.none,false);assert.deepEqual(restored.ages,['6–11 歲']);assert.equal(restored.missing,'keep this feedback');assert.equal(restored.reason,'keep this reason');
 assert.equal(restoreSurveyDraft({ratings:{talent:0},none:true}).none,false);
});
test('no-fit answers remain available only when there are no valid scores',()=>{
 assert.equal(restoreSurveyDraft({ratings:{},none:true}).none,true);
 assert.equal(restoreSurveyDraft({ratings:{},none:false}).none,false);
});
test('existing positional drafts resume the same module after reordering',()=>{
 const before=['talent','tasks','video','courses','schools','school','contest','assistant','calendar','activities','travel','expo','baby','budget','health','rewards'];
 for(let i=0;i<before.length;i++)assert.equal(features[restoreSurveyDraft({index:i}).index].id,before[i]);
});
test('new drafts use a stable module ID rather than an old position',()=>{
 assert.equal(features[restoreSurveyDraft({moduleId:'schools',index:0}).index].id,'schools');
 assert.equal(restoreSurveyDraft({}).index,0);
 assert.equal(restoreSurveyDraft({moduleId:'bogus',index:999}).index,0);
});
test('activity, contest and school search lead without losing any module IDs',()=>{
 assert.deepEqual(features.slice(0,3).map(f=>f.id),['activities','contest','schools']);
 assert.equal(features.length,16);assert.equal(new Set(features.map(f=>f.id)).size,16);
});
test('draft normalization rejects invalid scores without discarding valid feedback',()=>{
 const d=restoreSurveyDraft({ratings:{activities:7,talent:11,school:-1,tasks:'8',video:2.5,unknown:10},ages:['6–11 歲','6–11 歲','invalid'],missing:'still here'});
 assert.deepEqual(d.ratings,{activities:7});assert.deepEqual(d.ages,['6–11 歲']);assert.equal(d.missing,'still here');
});

test('module comments survive draft recovery alongside old zero scores and cannot be cleared by a stale no-fit flag',()=>{
 const d=restoreSurveyDraft({ratings:{talent:0},moduleComments:{activities:'落雨想要室內選擇',contest:'報名提示'},none:true,moduleId:'contest'});
 assert.deepEqual(d.moduleComments,{activities:'落雨想要室內選擇',contest:'報名提示'});assert.deepEqual(d.ratings,{talent:0});assert.equal(d.none,false);assert.equal(features[d.index].id,'contest');
 assert.equal(restoreSurveyDraft({moduleComments:{activities:'留言'},none:true}).none,false);
});
test('draft comments are bounded text tied to known modules; old drafts default to an empty map',()=>{
 const d=restoreSurveyDraft({moduleComments:{activities:'媽'.repeat(600),contest:42,schools:'   ',unknown:'discard'}});
 assert.deepEqual(d.moduleComments,{activities:'媽'.repeat(500)});
 assert.deepEqual(restoreSurveyDraft({ratings:{talent:8}}).moduleComments,{});
 assert.deepEqual(restoreSurveyDraft({moduleComments:[]}).moduleComments,{});
});
