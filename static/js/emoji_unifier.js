/* ==========================================================================
   موحد الأيقونات المحلي (Offline Fluent Emoji Unifier)
   يضمن ظهور نفس أيقونات Fluent Emoji المرفقة محلياً في /static/assets/emojis/
   على جميع الأجهزة (Windows / Android / Tablet / iPhone / iPad) بدون إنترنت.
   ========================================================================== */
(function () {
  'use strict';

  const EMOJI_BASE_PATH = '/static/assets/emojis/';
  const AVAILABLE_CODES = new Set([
    '1f310','1f319','1f31f','1f331','1f338','1f33f','1f389','1f393','1f399','1f3a4',
    '1f3a5','1f3a8','1f3af','1f3c6','1f3d6','1f3db','1f3f7','1f411','1f441','1f448',
    '1f451','1f464','1f465','1f468','1f469','1f473','1f48e','1f4a1','1f4ac','1f4bb',
    '1f4be','1f4c1','1f4c4','1f4c5','1f4ca','1f4cb','1f4cc','1f4cd','1f4d0','1f4d1',
    '1f4d6','1f4d8','1f4da','1f4dc','1f4dd','1f4de','1f4e1','1f4e4','1f4e5','1f4ec',
    '1f4ed','1f4f1','1f4f9','1f501','1f504','1f50d','1f510','1f512','1f513','1f514',
    '1f517','1f520','1f522','1f524','1f52c','1f534','1f537','1f538','1f539','1f53c',
    '1f54c','1f552','1f570','1f5a8','1f5bc','1f5c2','1f5d1','1f5d3','1f5d7','1f648',
    '1f680','1f6d1','1f6e1','1f7e1','1f7e2','1f914','1f91d','1f9d2','1f9d5','1f9e0',
    '1fa7a','1fa9f','2611','2696','2699','269c','26a0','26a1','26d4','2705',
    '2708','2709','270d','270f','2728','274c','2795','279c'
  ]);

  const IGNORED_TAGS = new Set([
    'SCRIPT', 'STYLE', 'TEXTAREA', 'INPUT', 'SELECT', 'OPTION', 'OPTGROUP', 'NOSCRIPT', 'CODE', 'PRE'
  ]);

  // مطابقة رمز إيموجي مع اللواحق المركبة الاختيارية (مثل FE0F أو ZWJ + جنس/لون)
  const EMOJI_SEQ_REGEX = /([\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}])(?:\uFE0F|\u200D[\u2640\u2642\u{1F300}-\u{1FAFF}]\uFE0F?|\u{1F3FB}-\u{1F3FF})*/gu;

  function shouldSkipNode(node) {
    let cur = node.parentNode;
    while (cur && cur.nodeType === 1) {
      if (IGNORED_TAGS.has(cur.tagName)) return true;
      if (cur.isContentEditable) return true;
      if (cur.classList && (cur.classList.contains('quran-text') || cur.classList.contains('no-emoji-replace'))) {
        return true;
      }
      cur = cur.parentNode;
    }
    return false;
  }

  function replaceEmojisInTextNode(textNode) {
    const text = textNode.nodeValue;
    if (!text || shouldSkipNode(textNode)) return;

    EMOJI_SEQ_REGEX.lastIndex = 0;
    let match;
    let lastIndex = 0;
    let frag = null;

    while ((match = EMOJI_SEQ_REGEX.exec(text)) !== null) {
      const baseChar = match[1];
      const hex = baseChar.codePointAt(0).toString(16);
      if (!AVAILABLE_CODES.has(hex)) continue;

      if (!frag) frag = document.createDocumentFragment();
      if (match.index > lastIndex) {
        frag.appendChild(document.createTextNode(text.slice(lastIndex, match.index)));
      }

      const img = document.createElement('img');
      img.className = 'tibyan-emoji';
      img.src = EMOJI_BASE_PATH + hex + '.png';
      img.alt = match[0];
      img.draggable = false;
      img.setAttribute('aria-hidden', 'true');
      frag.appendChild(img);

      lastIndex = EMOJI_SEQ_REGEX.lastIndex;
    }

    if (frag) {
      if (lastIndex < text.length) {
        frag.appendChild(document.createTextNode(text.slice(lastIndex)));
      }
      if (textNode.parentNode) {
        textNode.parentNode.replaceChild(frag, textNode);
      }
    }
  }

  function scanElementForEmojis(root) {
    if (!root) return;
    if (root.nodeType === 3) {
      replaceEmojisInTextNode(root);
      return;
    }
    if (root.nodeType !== 1 || IGNORED_TAGS.has(root.tagName)) return;
    if (root.classList && (root.classList.contains('quran-text') || root.classList.contains('no-emoji-replace'))) return;

    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    const nodes = [];
    let n;
    while ((n = walker.nextNode()) !== null) {
      nodes.push(n);
    }
    for (let i = 0; i < nodes.length; i++) {
      replaceEmojisInTextNode(nodes[i]);
    }
  }

  const pendingRoots = new Set();
  let scheduled = false;

  function flushPending() {
    scheduled = false;
    const roots = Array.from(pendingRoots);
    pendingRoots.clear();
    for (let i = 0; i < roots.length; i++) {
      if (document.body && document.body.contains(roots[i])) {
        scanElementForEmojis(roots[i]);
      }
    }
  }

  function scheduleScan(el) {
    pendingRoots.add(el);
    if (!scheduled) {
      scheduled = true;
      requestAnimationFrame(flushPending);
    }
  }

  function initEmojiUnifier() {
    if (!document.body) return;
    scanElementForEmojis(document.body);

    const observer = new MutationObserver((mutations) => {
      for (let i = 0; i < mutations.length; i++) {
        const m = mutations[i];
        if (m.type === 'characterData' && m.target) {
          scheduleScan(m.target);
        } else if (m.addedNodes && m.addedNodes.length) {
          for (let j = 0; j < m.addedNodes.length; j++) {
            const added = m.addedNodes[j];
            if (added.nodeType === 1 && added.classList && added.classList.contains('tibyan-emoji')) continue;
            if (added.nodeType === 1 || added.nodeType === 3) {
              scheduleScan(added);
            }
          }
        }
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initEmojiUnifier);
  } else {
    initEmojiUnifier();
  }

  window.scanTibyanEmojis = scanElementForEmojis;
})();
