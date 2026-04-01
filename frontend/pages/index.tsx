import React, { useState } from 'react';
import Camera from '../components/Camera';
import axios from 'axios';
import { Search, Image as ImageIcon, Sparkles, AlertCircle } from 'lucide-react';

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:3001';

export default function GuestPage() {
  const [eventId, setEventId] = useState('');
  const [matches, setMatches] = useState<{ photo_id: number; url: string }[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleCapture = async (blob: Blob) => {
    if (!eventId) {
      setError('Please provide your private Event ID.');
      return;
    }
    
    setLoading(true);
    setError('');
    
    const formData = new FormData();
    formData.append('face', blob, 'scan.jpg');
    formData.append('eventId', eventId);
    
    try {
      const response = await axios.post(`${BACKEND_URL}/api/match-face`, formData);
      setMatches(response.data.matches);
      if (response.data.matches.length === 0) {
        setError("We couldn't find any matches. Try scanning from a different angle or lighting.");
      }
    } catch (err: any) {
      setError(err.response?.data?.error || "A connection error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="premium-container">
      <header style={{ textAlign: 'center', marginBottom: '4rem' }}>
        <div style={{ display: 'inline-flex', padding: '12px 20px', borderRadius: '40px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: 'var(--accent)', marginBottom: '1.5rem', alignItems: 'center', gap: '8px', fontSize: '0.9rem', fontWeight: '500' }}>
          <Sparkles size={16} />
          AI-Powered Face Discovery
        </div>
        <h1>Your Moments, Rediscovered.</h1>
        <p className="subtitle">Instant access to all your event photos with just a glance.</p>
      </header>

      <div className="glass-card" style={{ maxWidth: '600px', margin: '0 auto' }}>
        <div style={{ marginBottom: '2.5rem' }}>
          <label style={{ display: 'block', fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '0.75rem', fontWeight: '500' }}>Event Identification</label>
          <div style={{ position: 'relative' }}>
            <Search size={18} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
            <input 
              className="premium-input"
              type="text" 
              value={eventId} 
              onChange={(e) => setEventId(e.target.value)} 
              placeholder="Enter your 4-digit Event ID"
              style={{ paddingLeft: '44px' }}
            />
          </div>
        </div>

        <div className="scan-section" style={{ textAlign: 'center' }}>
          <Camera onCapture={handleCapture} />
          
          {loading && (
            <div style={{ marginTop: '2rem', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
              <span className="loader"></span>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Searching through our memory vault...</p>
            </div>
          )}
          
          {error && (
            <div style={{ marginTop: '2rem', display: 'flex', alignItems: 'center', gap: '10px', color: '#ff4d4d', background: 'rgba(255, 77, 77, 0.1)', padding: '12px 20px', borderRadius: '12px', fontSize: '0.9rem' }}>
              <AlertCircle size={18} />
              {error}
            </div>
          )}
        </div>
      </div>

      {matches.length > 0 && (
        <section style={{ marginTop: '6rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
            <h2 style={{ fontSize: '2rem', fontWeight: '700' }}>Your Gallery</h2>
            <span style={{ background: 'var(--accent)', padding: '4px 12px', borderRadius: '20px', fontSize: '0.85rem', fontWeight: '600' }}>{matches.length} Photos Found</span>
          </div>
          <div className="photo-grid">
            {matches.map((m) => (
              <div key={m.photo_id} className="photo-item">
                <img 
                  src={`${BACKEND_URL}${m.url}`} 
                  alt="Matched moment" 
                  loading="lazy"
                />
              </div>
            ))}
          </div>
        </section>
      )}

      {matches.length === 0 && !loading && (
        <div style={{ marginTop: '6rem', textAlign: 'center', opacity: 0.3 }}>
          <ImageIcon size={64} style={{ marginBottom: '1rem' }} />
          <p>Scanned photos will appear here.</p>
        </div>
      )}
    </div>
  );
}
