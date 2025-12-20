import { useEffect, useState } from 'react'

interface Highlight {
  text: string;
}

function App() {
  const [highlights, setHighlights] = useState<Highlight[]>([]);
  const [search, setSearch] = useState("");

  useEffect(() => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const url = tabs[0]?.url;
      if (url) {
        // Tell TS that the result is an object with any keys
        chrome.storage.local.get(url, (data: { [key: string]: any }) => {
          // Explicitly cast the data to your Highlight array
          const savedHighlights = data[url] as Highlight[] | undefined;
          setHighlights(savedHighlights || []);
        });
      }
    });
  }, []);
  const filteredHighlights = highlights.filter(h => 
    h.text.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div style={{ width: '300px', padding: '1rem', fontFamily: 'sans-serif' }}>
      <h2 style={{ fontSize: '1.2rem', marginBottom: '10px' }}>My Highlights</h2>
      
      {/* Search Bar Requirement */}
      <input 
        type="text" 
        placeholder="Search notes..." 
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        style={{ width: '100%', marginBottom: '10px', padding: '5px' }}
      />

      <ul style={{ listStyle: 'none', padding: 0 }}>
        {filteredHighlights.map((h, i) => (
          <li key={i} style={{ 
            padding: '8px', 
            background: '#f4f4f4', 
            marginBottom: '5px', 
            borderRadius: '4px',
            fontSize: '0.9rem' 
          }}>
            "{h.text}"
          </li>
        ))}
      </ul>
      {filteredHighlights.length === 0 && <p>No highlights found.</p>}
    </div>
  )
}

export default App