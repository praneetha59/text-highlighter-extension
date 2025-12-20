// ================== STYLE ==================
const style = document.createElement('style');
style.textContent = `
  .my-custom-highlight {
    background-color: #ffeb3b;
    border-radius: 2px;
  }

  /* extra outline when jumped to from popup */
  .my-custom-highlight-focus {
    box-shadow: 0 0 0 2px #f97316;
    outline: 2px solid #f97316;
  }
`;
document.head.appendChild(style);

// ================== INTERFACE ==================
interface Highlight {
  id: string;
  text: string;
  timestamp: string;
}

// ================== SAVE (uses chrome.storage.sync) ==================
const saveHighlight = async (text: string) => {
  const url = location.href;

  // get existing highlights for this URL from sync storage
  const { [url]: existing } = await chrome.storage.sync.get(url);
  const highlights: Highlight[] = Array.isArray(existing) ? existing : [];

  const newHighlight: Highlight = {
    id: Date.now().toString(),
    text: text.trim(),
    timestamp: new Date().toISOString(),
  };

  highlights.push(newHighlight);

  await chrome.storage.sync.set({ [url]: highlights });

  console.log('✅ Highlight saved:', newHighlight);

  // tell background to update badge count on this tab
  chrome.runtime.sendMessage({
    type: 'UPDATE_BADGE',
    count: highlights.length,
  });
};

// ================== USER HIGHLIGHT ==================
const highlightText = () => {
  const sel = window.getSelection();
  if (!sel || sel.isCollapsed || sel.toString().trim().length === 0) return;

  const range = sel.getRangeAt(0);
  const span = document.createElement('span');
  span.className = 'my-custom-highlight';

  try {
    range.surroundContents(span);
    saveHighlight(sel.toString());
    sel.removeAllRanges();
  } catch {
    console.warn('⚠️ Selection too complex');
  }
};

document.addEventListener('mouseup', highlightText);

// ================== FIXED RESTORE ==================
const restoreHighlights = async () => {
  const url = location.href;
  const { [url]: stored } = await chrome.storage.sync.get(url);
  const highlights = (Array.isArray(stored) ? stored : []) as Highlight[];

  if (!highlights.length) {
    // no highlights → clear badge
    chrome.runtime.sendMessage({
      type: 'UPDATE_BADGE',
      count: 0,
    });
    return;
  }

  const walker = document.createTreeWalker(
    document.body,
    NodeFilter.SHOW_TEXT,
    {
      acceptNode: (node: Node) => {
        const parent = (node as Text).parentElement;
        if (!parent || parent.classList.contains('my-custom-highlight')) {
          return NodeFilter.FILTER_REJECT;
        }
        if (!node.textContent?.trim()) {
          return NodeFilter.FILTER_SKIP;
        }
        return NodeFilter.FILTER_ACCEPT;
      },
    }
  );

  const textNodes: Text[] = [];
  let node: Text | null;
  while ((node = walker.nextNode() as Text | null)) {
    textNodes.push(node);
  }

  const sortedHighlights = [...highlights]
    .filter((h) => h.text.trim().length > 0)
    .sort((a, b) => b.text.length - a.text.length); // Longest first

  textNodes.forEach((textNode) => {
    const currentText = textNode.nodeValue || '';
    if (currentText.length < 3) return;

    const spansToInsert: { start: number; end: number }[] = [];

    sortedHighlights.forEach((highlight) => {
      if (spansToInsert.length > 50) return; // Safety limit
      let offset = 0;
      let matchCount = 0;

      while (matchCount < 5 && offset < currentText.length) {
        const idx = currentText.indexOf(highlight.text, offset);
        if (idx === -1) break;

        spansToInsert.push({
          start: idx,
          end: idx + highlight.text.length,
        });
        offset = idx + 1;
        matchCount++;
      }
    });

    if (!spansToInsert.length) return;

    // Apply outside-in
    spansToInsert.sort((a, b) => b.start - a.start);

    spansToInsert.forEach(({ start, end }) => {
      if (start >= currentText.length || end > currentText.length) return;

      const before = currentText.slice(0, start);
      const match = currentText.slice(start, end);
      const after = currentText.slice(end);

      const span = document.createElement('span');
      span.className = 'my-custom-highlight';
      span.textContent = match;

      const frag = document.createDocumentFragment();
      if (before) frag.append(before);
      frag.append(span);
      if (after) frag.append(after);

      textNode.parentNode?.replaceChild(frag, textNode);
    });
  });

  console.log('🔁 Highlights restored:', highlights.length);

  // after restoring, ask background to set badge to correct count
  chrome.runtime.sendMessage({
    type: 'UPDATE_BADGE',
    count: highlights.length,
  });
};

// ================== INIT ==================
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    setTimeout(restoreHighlights, 2000);
  });
} else {
  setTimeout(restoreHighlights, 2000);
}

// ================== SCROLL TO HIGHLIGHT FROM POPUP ==================
chrome.runtime.onMessage.addListener((request) => {
  if (request.action === 'scrollToHighlight') {
    const text: string = request.text;

    const spans = Array.from(
      document.querySelectorAll<HTMLSpanElement>('span.my-custom-highlight')
    );

    // first span whose text exactly matches what popup sent
    const target = spans.find((span) => span.textContent === text);

    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });

      target.classList.add('my-custom-highlight-focus');
      setTimeout(() => {
        target.classList.remove('my-custom-highlight-focus');
      }, 1500);
    }
  }
});
