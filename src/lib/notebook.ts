import type { ContentItem } from './content-repository';

export const parentOf = (slug: string) => slug.slice(0,slug.lastIndexOf('/'));

export function indexNotes(items: ContentItem[]) {
  const articles=items.filter(item=>!item.isDirectory);
  const recent=[...articles].sort((a,b)=>b.dates!.publishedAt.getTime()-a.dates!.publishedAt.getTime());
  const under=(slug:string)=>articles.filter(item=>item.data.slug.startsWith(slug+'/'));
  const chapters=(slug:string)=>articles.filter(item=>parentOf(item.data.slug)===slug);
  const topics=items.filter(item=>item.isDirectory && parentOf(item.data.slug)==='notes');
  return {recent,topics,under,chapters};
}

export function noteDate(item:ContentItem) {
  return new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai'}).format(item.dates!.publishedAt);
}
