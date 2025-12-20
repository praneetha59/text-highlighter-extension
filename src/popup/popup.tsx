import React, { useEffect, useState } from 'react';
import type { Highlight } from './types';

const Popup: React.FC = () => {
  const [url, setUrl] = useState('');
  const [highlights, setHighlights] = useState<Highlight[]>([]);
  const [query, setQuery] = useState('');

  useEffect(() => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const tab = tabs[0];
      if (!tab?.url) return;

      const currentUrl = tab.url;
      setUrl(currentUrl);

      chrome.storage.sync.get(currentUrl, (data) => {
        const stored = data[currentUrl];
        setHighlights(Array.isArray(stored) ? (stored as Highlight[]) : []);
      });
    });
  }, []);

  const filtered = highlights.filter((h) =>
    h.text.toLowerCase().includes(query.toLowerCase())
  );

 const handleClickHighlight = (h: Highlight) => {
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    const tab = tabs[0];
    if (!tab?.id) return;

    chrome.tabs.sendMessage(tab.id, {
      action: 'scrollToHighlight',
      id: h.id,
      text: h.text,
    });
    window.close();
  });
};


return (
  <div className="w-[420px] max-h-[540px] bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-slate-100 flex flex-col p-4">

    {/* HEADER */}
    <div className="mb-4">
      <h1 className="text-2xl font-bold text-yellow-400 tracking-wide">
        Web Highlighter
      </h1>
      <p className="mt-1 text-[11px] text-slate-300 break-all">
        {url || 'Loading page…'}
      </p>
    </div>

    {/* STATS */}
    <div className="flex items-center justify-between mb-4 text-xs">
      <span className="text-slate-300">
        <span className="text-yellow-400 font-semibold">{filtered.length}</span>{' '}
        highlights
      </span>
      <span className="text-slate-400">
        {highlights.length} total on this page
      </span>
    </div>

    {/* SEARCH – CENTERED */}
    <div className="mb-4 flex justify-center">
      <input
        type="text"
        placeholder="Search highlights…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className="w-[90%] rounded-lg bg-slate-800 border border-slate-600 px-3 py-2 text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-yellow-400"
      />
    </div>

    {/* LIST */}
    <div className="flex-1 overflow-y-auto space-y-3 px-1">
      {filtered.length === 0 ? (
        <div className="text-center text-sm text-slate-400 mt-10">
          <div className="text-2xl mb-2">✏️</div>
          No highlights yet
        </div>
      ) : (
        filtered.map((h, idx) => (
          <button
            key={h.id}
            onClick={() => handleClickHighlight(h)}
            className="w-full text-left rounded-xl bg-slate-800/70 hover:bg-slate-700 transition p-3 border border-slate-700"
          >
            <div className="flex items-start gap-3">
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-yellow-400 text-slate-900 font-bold text-xs">
                {idx + 1}
              </div>

              <div className="flex-1">
                <p className="text-sm text-slate-100 leading-snug">
                  <span className="bg-yellow-300 text-slate-900 rounded px-1">
                    {h.text}
                  </span>
                </p>

                <p className="mt-1 text-[10px] text-slate-400">
                  {new Date(h.timestamp).toLocaleString()}
                </p>
              </div>
            </div>
          </button>
        ))
      )}
    </div>
  </div>
);
}

export default Popup;
