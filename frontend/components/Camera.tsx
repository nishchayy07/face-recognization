import React, { useRef, useState, useCallback } from 'react';
import { Camera as CameraIcon, Scan, CheckCircle } from 'lucide-react';

interface CameraProps {
  onCapture: (blob: Blob) => void;
}

const Camera: React.FC<CameraProps> = ({ onCapture }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isActive, setIsActive] = useState(false);
  const [isCaptured, setIsCaptured] = useState(false);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setIsActive(true);
      }
    } catch (err) {
      console.error("Error accessing camera:", err);
    }
  };

  const capturePhoto = useCallback(() => {
    if (videoRef.current && canvasRef.current) {
      const context = canvasRef.current.getContext('2d');
      if (context) {
        canvasRef.current.width = videoRef.current.videoWidth;
        canvasRef.current.height = videoRef.current.videoHeight;
        context.drawImage(videoRef.current, 0, 0);
        
        canvasRef.current.toBlob((blob) => {
          if (blob) {
            onCapture(blob);
            setIsCaptured(true);
            setTimeout(() => setIsCaptured(false), 3000);
          }
        }, 'image/jpeg');
      }
    }
  }, [onCapture]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2rem' }}>
      {!isActive ? (
        <button className="premium-button" onClick={startCamera}>
          <CameraIcon size={20} />
          Initialize Secure Scan
        </button>
      ) : (
        <div style={{ position: 'relative', width: '100%', maxWidth: '500px' }}>
          <div className="camera-preview">
            <video ref={videoRef} autoPlay playsInline />
            <div className="scan-overlay" />
          </div>
          
          <div style={{ marginTop: '1.5rem', display: 'flex', justifyContent: 'center' }}>
            <button 
              className="premium-button" 
              onClick={capturePhoto}
              style={{ padding: '16px 40px', background: isCaptured ? '#10b981' : 'var(--accent)' }}
            >
              {isCaptured ? <CheckCircle size={20} /> : <Scan size={20} />}
              {isCaptured ? "Scanning Complete" : "Analyze My Face"}
            </button>
          </div>
          <canvas ref={canvasRef} style={{ display: 'none' }} />
        </div>
      )}
    </div>
  );
};

export default Camera;
