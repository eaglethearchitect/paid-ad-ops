import test from 'node:test';
import assert from 'node:assert/strict';
import { readChoice, saveChoice, preferenceKey } from '../app/attribution.ts';

function storage(){
  const map = new Map();
  return {getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
}
const visit = () => [new URL('https://example.invalid/?utm_source=search&utm_campaign=pilot&gclid=test123&email=alex@example.invalid#secret'), 'https://ref.invalid/path?q=secret'];

test('no attribution is captured before consent or on denial',()=>{
  const s=storage();
  assert.equal(readChoice(s),'');
  assert.equal(s.getItem(preferenceKey),undefined);
  saveChoice(s,'denied',()=>assert.fail('read URL'));
  assert.equal(readChoice(s),'denied');
  assert.equal(JSON.parse(s.getItem(preferenceKey)).first_touch,undefined);
});
test('first consented visit survives reload and repeat acceptance',()=>{
  const s=storage();
  saveChoice(s,'granted',visit);
  assert.equal(readChoice(s),'granted');
  saveChoice(s,'granted',()=>assert.fail('replaced first touch'));
  const raw=s.getItem(preferenceKey);
  const t=JSON.parse(raw).first_touch;
  assert.equal(t.utm_source,'search');
  assert.equal(t.gclid,'test123');
  assert.equal(t.referrer,'https://ref.invalid');
  assert.doesNotMatch(raw,/secret|alex|email/);
  saveChoice(s,'denied',visit);
  assert.doesNotMatch(s.getItem(preferenceKey),/first_touch|test123/);
});
test('expiry and malformed preferences require new consent',()=>{
  const s=storage();
  saveChoice(s,'granted',visit,0);
  assert.equal(readChoice(s,30*86400000),'');
  assert.equal(s.getItem(preferenceKey),undefined);
  s.setItem(preferenceKey,'bad');
  assert.equal(readChoice(s),'');
});
test('all campaign fields supported, unrelated query keys dropped',()=>{
  const s=storage();
  const keys='utm_source utm_medium utm_campaign utm_content utm_term gclid gbraid wbraid fbclid li_fat_id'.split(' ');
  const u=new URL('https://example.invalid/?name=private');
  for(const k of keys) u.searchParams.set(k,'test-123');
  saveChoice(s,'granted',()=>[u,'']);
  const t=JSON.parse(s.getItem(preferenceKey)).first_touch;
  for(const k of keys) assert.equal(t[k],'test-123');
  assert.equal(t.name,undefined);
});
