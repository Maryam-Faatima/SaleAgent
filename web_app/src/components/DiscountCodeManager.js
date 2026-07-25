import { useState, useEffect } from "react";
import { api } from "../services/api";

export default function DiscountCodeManager() {
  const [codes, setCodes] = useState([]);
  const [brand, setBrand] = useState("");
  const [code, setCode] = useState("");
  const [description, setDescription] = useState("");
  const [copiedId, setCopiedId] = useState(null);

  const copyToClipboard = async (value, id) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedId(id);
      setTimeout(() => setCopiedId((current) => (current === id ? null : current)), 1500);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadCodes();
  }, []);

  const loadCodes = async () => {
    try {
      const data = await api.fetchCodes();
      setCodes(data);
    } catch (e) {
      console.error(e);
    }
  };

  const handleAddCode = async (e) => {
    e.preventDefault();
    if (!brand || !code) return;
    try {
      await api.saveCode({ brand, code, description });
      setBrand("");
      setCode("");
      setDescription("");
      loadCodes();
    } catch (e) {
      console.error(e);
    }
  };

  const deleteCode = async (id) => {
    try {
      await api.deleteCode(id);
      loadCodes();
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div>
      <div className="glass-panel" style={{ marginBottom: "2rem" }}>
        <h2>Save Discount Code</h2>
        <form onSubmit={handleAddCode}>
          <div className="input-group">
            <input 
              type="text" 
              placeholder="Brand (e.g. Nike)" 
              value={brand} 
              onChange={(e) => setBrand(e.target.value)} 
              required 
            />
          </div>
          <div className="input-group">
            <input 
              type="text" 
              placeholder="Code (e.g. SUMMER20)" 
              value={code} 
              onChange={(e) => setCode(e.target.value)} 
              required 
            />
          </div>
          <div className="input-group">
            <input 
              type="text" 
              placeholder="Description (Optional)" 
              value={description} 
              onChange={(e) => setDescription(e.target.value)} 
            />
          </div>
          <button type="submit">Save Code</button>
        </form>
      </div>

      <div className="glass-panel">
        <h2>Your Saved Codes</h2>
        {codes.length === 0 ? (
          <p className="empty-state">No codes saved yet.</p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            {codes.map((c) => {
              const isCopied = copiedId === c.id;
              return (
                <div className="item-card" key={c.id}>
                  <div className="item-details">
                    <h3>{c.brand}</h3>
                    {c.description && <p style={{ marginBottom: "0.75rem" }}>{c.description}</p>}
                    <button
                      type="button"
                      className={`code-pill${isCopied ? " copied" : ""}`}
                      onClick={() => copyToClipboard(c.code, c.id)}
                      aria-label={isCopied ? "Code copied" : `Copy code ${c.code}`}
                    >
                      <span>{c.code}</span>
                      <span className="copy-icon" aria-hidden="true">
                        {isCopied ? (
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                            <polyline points="20 6 9 17 4 12" />
                          </svg>
                        ) : (
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                          </svg>
                        )}
                      </span>
                    </button>
                  </div>
                  <button className="danger" onClick={() => deleteCode(c.id)}>Delete</button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
