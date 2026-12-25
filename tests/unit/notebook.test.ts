import {test,expect} from 'vitest';
import { indexNotes } from '../../src/lib/notebook';
import type { ContentItem } from '../../src/lib/content-repository';

function entry(slug:string, day:number, isDirectory=false) {
  return {data:{slug:'notes/'+slug,title:slug},dates:{publishedAt:new Date(2026,0,day)},isDirectory} as ContentItem;
}
test('归档按发布日期排序，专题覆盖下级目录，章节保持仓库顺序',()=>{
  const a=entry('cs/unit/one',1), b=entry('cs/unit/two',3), c=entry('other',2);
  const index=indexNotes([entry('cs',5,true),entry('cs/unit',4,true),a,b,c]);
  expect(index.recent).toEqual([b,c,a]);
  expect(index.topics.map(t=>t.data.title)).toEqual(['cs']);
  expect(index.under('notes/cs')).toEqual([a,b]);
  expect(index.under('notes/c')).toEqual([]);
  expect(index.chapters('notes/cs/unit')).toEqual([a,b]);
  expect(index.chapters('notes')).toEqual([c]);
});
test('空站点不产生假文章',()=>expect(indexNotes([]).recent).toEqual([]));
