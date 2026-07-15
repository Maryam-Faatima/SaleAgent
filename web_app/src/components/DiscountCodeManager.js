import { useState, useEffect } from "react";
import { api } from "../services/api";

export default function DiscountCodeManager() {
  const [codes, setCodes] = useState([]);
  const [brand, setBrand] = useState("");
  const [code, setCode] = useState("");
  const [description, setDescription] = useState("");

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
          codes.map((c) => (
            <div className="item-card" key={c.id}>
              <div className="item-details">
                <h3>{c.brand}</h3>
                <p>{c.description}</p>
                <code style={{background: "rgba(0,0,0,0.3)", padding: "0.2rem 0.5rem", borderRadius: "4px", color: "#e2e8f0"}}>{c.code}</code>
              </div>
              <button className="danger" onClick={() => deleteCode(c.id)}>Delete</button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
