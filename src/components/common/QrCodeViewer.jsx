import React, { useEffect, useRef } from 'react';
import QRCode from 'qrcode';

export default function QrCodeViewer({ text, size = 180, className = '' }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    if (canvasRef.current && text) {
      QRCode.toCanvas(
        canvasRef.current,
        text,
        {
          width: size,
          margin: 1,
          color: {
            dark: '#5B1C2E',
            light: '#FFFFFF',
          },
        },
        (error) => {
          if (error) console.error('QR code generation failed:', error);
        }
      );
    }
  }, [text, size]);

  return (
    <div className={`inline-flex p-2 bg-white rounded-2xl shadow-sm border border-stone-200/80 ${className}`}>
      <canvas ref={canvasRef} className="rounded-xl" />
    </div>
  );
}
