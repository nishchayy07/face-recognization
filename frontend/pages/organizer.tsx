import React, { useState } from 'react';
import axios from 'axios';
import { PlusCircle, Upload, CheckCircle2, Calendar, FilePlus, Settings } from 'lucide-react';

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:3001';

export default function OrganizerPage() {
  const [eventName, setEventName] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [eventId, setEventId] = useState<number | null>(null);
  const [selectedFiles, setSelectedFiles] = useState<FileList | null>(null);
  const [uploadStatus, setUploadStatus] = useState('');
  const [isUploading, setIsUploading] = useState(false);

  const createEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const response = await axios.post(`${BACKEND_URL}/api/events`, { name: eventName, date: eventDate });
      setEventId(response.data.id);
      setUploadStatus(`Event "${eventName}" initialized.`);
    } catch (err) {
      setUploadStatus("Initialization failed.");
    }
  };

  const handleUpload = async () => {
    if (!eventId || !selectedFiles) return;
    
    setIsUploading(true);
    setUploadStatus("Analyzing and indexing faces...");
    
    const formData = new FormData();
    for (let i = 0; i < selectedFiles.length; i++) {
      formData.append('photos', selectedFiles[i]);
    }
    
    try {
      const response = await axios.post(`${BACKEND_URL}/api/events/${eventId}/upload`, formData);
      setUploadStatus(`Successfully processed ${response.data.results.length} memories.`);
    } catch (err) {
      setUploadStatus("Upload failed.");
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="premium-container">
      <header style={{ marginBottom: '4rem' }}>
        <h1 style={{ fontSize: '3rem' }}>Organizer Portal</h1>
        <p className="subtitle">Curate events and manage your AI-indexed photo vault.</p>
      </header>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr', gap: '2rem' }}>
        <aside className="glass-card" style={{ alignSelf: 'start' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '2rem' }}>
            <FilePlus size={20} color="var(--accent)" />
            <h2 style={{ fontSize: '1.25rem' }}>Create Event</h2>
          </div>
          
          <form onSubmit={createEvent} style={{ display: 'flex', flexData: 'column', flexDirection: 'column', gap: '1.5rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '8px' }}>Event Name</label>
              <input 
                className="premium-input"
                type="text" 
                placeholder="Summer Gala 2024" 
                value={eventName} 
                onChange={(e) => setEventName(e.target.value)} 
                required 
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '8px' }}>Event Date</label>
              <div style={{ position: 'relative' }}>
                <Calendar size={18} style={{ position: 'absolute', right: '14px', top: '12px', color: 'var(--text-secondary)', pointerEvents: 'none' }} />
                <input 
                  className="premium-input"
                  type="date" 
                  value={eventDate} 
                  onChange={(e) => setEventDate(e.target.value)} 
                  required 
                />
              </div>
            </div>
            <button className="premium-button" type="submit" disabled={!!eventId}>
              <PlusCircle size={18} />
              {eventId ? "Event Ready" : "Create Event"}
            </button>
          </form>
        </aside>

        <main>
          {eventId ? (
            <div className="glass-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <Upload size={20} color="var(--accent)" />
                  <h2 style={{ fontSize: '1.25rem' }}>Bulk Upload & Index</h2>
                </div>
                <div style={{ padding: '4px 12px', borderRadius: '8px', background: 'rgba(255,255,255,0.05)', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  ID: <span style={{ color: 'white', fontWeight: '600' }}>{eventId}</span>
                </div>
              </div>

              <div style={{ border: '2px dashed var(--card-border)', borderRadius: '16px', padding: '3rem', textAlign: 'center', marginBottom: '2rem', transition: 'all 0.3s ease' }}>
                <input 
                  type="file" 
                  multiple 
                  id="file-upload"
                  onChange={(e) => setSelectedFiles(e.target.files)} 
                  style={{ display: 'none' }}
                />
                <label htmlFor="file-upload" style={{ cursor: 'pointer' }}>
                  <div style={{ width: '64px', height: '64px', borderRadius: '50%', background: 'rgba(255,255,255,0.05)', display: 'inline-flex', alignItems: 'center', justifyItems: 'center', justifyContent: 'center', marginBottom: '1rem' }}>
                    <Upload size={24} />
                  </div>
                  <p style={{ fontWeight: '600', marginBottom: '4px' }}>Choose your images</p>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>PNG, JPG up to 10MB each</p>
                </label>
                
                {selectedFiles && (
                  <div style={{ marginTop: '1.5rem', padding: '10px', background: 'rgba(0,112,243,0.1)', borderRadius: '8px', fontSize: '0.9rem', color: 'var(--accent)' }}>
                    {selectedFiles.length} files selected
                  </div>
                )}
              </div>

              <button 
                className="premium-button" 
                onClick={handleUpload} 
                disabled={isUploading || !selectedFiles}
                style={{ width: '100%' }}
              >
                {isUploading ? (
                  <>
                    <span className="loader" style={{ width: '18px', height: '18px', borderThickness: '2px' }}></span>
                    Processing Memories...
                  </>
                ) : (
                  <>
                    <Settings size={18} />
                    Start AI Indexing
                  </>
                )}
              </button>

              {uploadStatus && (
                <div style={{ marginTop: '2rem', display: 'flex', alignItems: 'center', gap: '10px', color: '#10b981', background: 'rgba(16, 185, 129, 0.1)', padding: '12px 20px', borderRadius: '12px', fontSize: '0.9rem' }}>
                  <CheckCircle2 size={18} />
                  {uploadStatus}
                </div>
              )}
            </div>
          ) : (
            <div className="glass-card" style={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)', borderStyle: 'dashed' }}>
              <p>Initialize an event on the left to start uploading.</p>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
