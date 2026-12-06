import React, { useState } from 'react';
import './ShareButton.css';

const ShareButton = ({ busNumber, location, route }) => {
  const [showShareOptions, setShowShareOptions] = useState(false);

  const shareData = {
    title: `Bus ${busNumber} - Live Tracking`,
    text: `🚌 Bus ${busNumber} is currently on route ${route}. Track it live at:`,
    url: window.location.href
  };

  const shareViaWhatsApp = () => {
    const message = `🚌 Bus ${busNumber} is on route ${route}.\n📍 Location: ${location.lat}, ${location.lng}\n🔗 Track live: ${window.location.href}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, '_blank');
  };

  const shareViaSMS = () => {
    const message = `🚌 Bus ${busNumber} is on route ${route}. Track live: ${window.location.href}`;
    window.open(`sms:?body=${encodeURIComponent(message)}`, '_blank');
  };

  const shareViaEmail = () => {
    const subject = `Bus ${busNumber} Live Tracking`;
    const body = `🚌 Bus ${busNumber} is currently on route ${route}.\n\nTrack it live: ${window.location.href}`;
    window.location.href = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  const shareNative = async () => {
    if (navigator.share) {
      try {
        await navigator.share(shareData);
      } catch (error) {
        console.log('Share cancelled');
      }
    } else {
      setShowShareOptions(!showShareOptions);
    }
  };

  return (
    <div className="share-container">
      <button className="share-btn" onClick={shareNative}>
        📤 Share
      </button>

      {showShareOptions && (
        <div className="share-options">
          <button className="share-option whatsapp" onClick={shareViaWhatsApp}>
            💬 WhatsApp
          </button>
          <button className="share-option sms" onClick={shareViaSMS}>
            📱 SMS
          </button>
          <button className="share-option email" onClick={shareViaEmail}>
            📧 Email
          </button>
          <button className="share-option copy" onClick={() => {
            navigator.clipboard.writeText(window.location.href);
            alert('Link copied to clipboard!');
            setShowShareOptions(false);
          }}>
            📋 Copy Link
          </button>
        </div>
      )}
    </div>
  );
};

export default ShareButton;