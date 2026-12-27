// 阅读模式由已排版的卡背决定，无须在文件中保存第二份短文。
(() => {
  'use strict';
  const root = document.querySelector('[data-interests-root]');
  if (!root) return;
  const overlay = document.querySelector('[data-reader]').content.firstElementChild.cloneNode(true);
  const viewer = document.querySelector('[data-viewer]').content.firstElementChild.cloneNode(true);
  document.body.append(overlay, viewer);

  const front = overlay.querySelector('.interests-overlay__front');
  const back = overlay.querySelector('.interests-overlay__back');
  const region = back.querySelector('[role="region"]');
  const body = back.querySelector('[data-body]');
  const hint = overlay.querySelector('[data-hint]');
  const hints = JSON.parse(overlay.dataset.hints);
  const closeButton = overlay.querySelector('.interests-overlay__close');
  const progress = overlay.querySelector('.post-progress');
  let source = null;
  let background = [];

  function updateProgress() {
    const extent = region.scrollHeight - region.clientHeight;
    progress.style.transform = 'scaleX(' + (extent > 0 ? region.scrollTop / extent : 0) + ')';
  }

  function layout() {
    if (!source) return;
    const scroll = region.scrollTop;
    const letter = body.textContent.trim().length > 108 || body.children.length > 3 ||
      body.querySelector('img,pre,h1,h2,h3,h4,h5,h6,table,ul,ol,blockquote,.katex-display,.callout');
    overlay.dataset.layout = letter ? 'letter' : 'note';
    // 短文字遇上长标题或小窗口，仍应让出完整的正文宽度。
    if (!letter && region.scrollHeight > region.clientHeight + 1) overlay.dataset.layout = 'letter';
    region.scrollTop = scroll;
    hint.textContent = hints[overlay.dataset.state === 'zoomed' ? 'zoomed' : overlay.dataset.layout];
    updateProgress();
  }

  function prepareImages() {
    for (const img of body.querySelectorAll('img')) {
      if (img.closest('a, button')) continue;
      const zoom = document.createElement('button');
      zoom.type = 'button';
      zoom.className = 'post-zoom';
      zoom.setAttribute('aria-label', hints.photo + (img.alt ? ' · ' + img.alt : ''));
      const paragraph = img.parentElement;
      const caption = img.title && paragraph.tagName === 'P' &&
        paragraph.children.length === 1 && !paragraph.textContent.trim();
      img.replaceWith(zoom);
      zoom.append(img);
      if (caption) {
        const figure = document.createElement('figure');
        const legend = document.createElement('figcaption');
        legend.textContent = img.title;
        paragraph.replaceWith(figure);
        figure.append(zoom, legend);
      }
    }
  }

  function open(card) {
    if (source) return;
    source = card;
    const cover = card.querySelector('.flip-card__front').firstElementChild.cloneNode(true);
    cover.removeAttribute('loading');
    overlay.style.setProperty('--ratio', card.style.getPropertyValue('--ratio'));
    front.querySelector('[data-media]').replaceChildren(cover);
    back.querySelector('[data-stamp]').replaceChildren(cover.cloneNode(true));
    back.querySelector('.post-decoration').dataset.decoration = card.dataset.decoration;
    back.querySelector('[data-title]').textContent = card.dataset.title;
    body.replaceChildren(card.querySelector('template[data-body-rich]').content.cloneNode(true));
    prepareImages();

    background = Array.from(document.body.children).filter(node =>
      node !== overlay && node !== viewer && !node.inert && node.tagName !== 'SCRIPT');
    background.forEach(node => { node.inert = true; });
    front.inert = false;
    back.inert = true;
    overlay.dataset.state = 'zoomed';
    overlay.hidden = false;
    region.scrollTop = 0;
    layout();
    closeButton.focus({ preventScroll: true });
  }

  function flip() {
    overlay.dataset.state = 'flipped';
    front.inert = true;
    back.inert = false;
    layout();
    region.focus({ preventScroll: true });
  }

  function showFront() {
    overlay.dataset.state = 'zoomed';
    front.inert = false;
    back.inert = true;
    hint.textContent = hints.zoomed;
    front.focus({ preventScroll: true });
  }

  function close() {
    overlay.hidden = true;
    overlay.dataset.state = 'closed';
    background.forEach(node => { node.inert = false; });
    background = [];
    source.focus({ preventScroll: true });
    source = null;
    body.replaceChildren();
  }

  function enlarge(zoom) {
    const scroll = region.scrollTop;
    const img = zoom.querySelector('img');
    const photo = viewer.querySelector('img');
    photo.src = img.currentSrc || img.src;
    photo.alt = img.alt;
    viewer.showModal();
    viewer.addEventListener('close', () => {
      photo.removeAttribute('src');
      zoom.focus({ preventScroll: true });
      region.scrollTop = scroll;
    }, { once: true });
  }

  root.addEventListener('click', event => {
    const card = event.target.closest('.flip-card');
    if (card) open(card);
  });
  overlay.addEventListener('click', event => {
    if (event.target.closest('[data-close]')) return close();
    if (event.target.closest('[data-return]')) return showFront();
    if (overlay.dataset.state === 'zoomed') return flip();
    const zoom = event.target.closest('.post-zoom');
    if (zoom) return enlarge(zoom);
    if (overlay.dataset.layout === 'note' && !event.target.closest('a[href]') &&
        !window.getSelection()?.toString()) close();
  });
  viewer.addEventListener('click', () => viewer.close());
  region.addEventListener('scroll', updateProgress, { passive: true });
  body.addEventListener('load', updateProgress, true);
  window.addEventListener('resize', layout);
  document.fonts.ready.then(layout);
  document.addEventListener('keydown', event => {
    if (!source || viewer.open) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      close();
    } else if (event.target === front && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      flip();
    } else if (event.key === 'Tab') {
      const stops = back.querySelectorAll('button, a[href]');
      const last = back.inert ? front : stops[stops.length - 1] || region;
      if (event.shiftKey && event.target === closeButton) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && event.target === last) {
        event.preventDefault();
        closeButton.focus();
      }
    }
  });
})();
