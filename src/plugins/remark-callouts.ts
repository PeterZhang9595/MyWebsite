type Node = {
  type: string;
  value?: string;
  children?: Node[];
  data?: { hName?: string; hProperties?: Record<string, string> };
};

const kinds = {
  NOTE: ['笔记', 'm4 15 12-12a2 2 0 0 1 3 0l2 2a2 2 0 0 1 0 3L9 20l-6 1zM14 5l5 5M4 15l5 5m5 1h7'],
  IMPORTANT: ['重点', 'm12 2 3 6.6 7.1.9-5.3 5 1.4 7L12 18l-6.2 3.5 1.4-7-5.3-5 7.1-.9Z'],
  TIP: ['技巧', 'M9 16c0-3-4-4-4-8a7 7 0 0 1 14 0c0 4-4 5-4 8Zm0 3h6m-5 3h4M12 16V9m-2-1 2 2 2-2'],
  WARNING: ['注意', 'M10.3 4a2 2 0 0 1 3.4 0L22 18a2 2 0 0 1-1.7 3H3.7A2 2 0 0 1 2 18ZM12 9v5m0 3v.3'],
};

function element(hName: string, hProperties: Record<string, string>, children: Node[]): Node {
  return { type: 'calloutElement', data: { hName, hProperties }, children };
}

function title(kind: keyof typeof kinds) {
  const [label, d] = kinds[kind];
  // 卡片背面也使用同一处理器，语言由实际阅读页面的 :lang() 决定。
  return element('span', { className: 'callout-title', 'data-pagefind-ignore': '' }, [
    element('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' }, [element('path', { d }, [])]),
    element('span', { lang: 'zh' }, [{ type: 'text', value: label }]),
    element('span', { lang: 'en' }, [{ type: 'text', value: kind }]),
  ]);
}

export default function remarkCallouts() {
  return (tree: Node) => visit(tree);
}

function visit(node: Node) {
  if (node.type === 'blockquote') transform(node);
  node.children?.forEach(visit);
}

function transform(node: Node) {
  const first = node.children?.[0];
  const text = first?.children?.[0];
  if (text?.type !== 'text' || !text.value) return;
  const match = text.value.match(/^\[!(\w+)\](?:\r?\n)?/);
  if (!match || !Object.hasOwn(kinds, match[1])) return;
  const marker = match[1] as keyof typeof kinds;
  const kind = marker.toLowerCase();
  text.value = text.value.slice(match[0].length);
  // 标记后直接接列表或公式时移除只含标记的空段落。
  if (!text.value && first?.children?.length === 1) node.children?.shift();
  node.children?.unshift(title(marker));
  node.data = { hName: 'aside', hProperties: { 'data-callout': kind, className: 'callout callout--' + kind } };
}
