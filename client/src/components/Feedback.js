import React, { useState } from 'react';
import API from '../services/api';
import './Feedback.css';

const Feedback = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async () => {
    if (rating === 0) {
      alert('Please select a rating');
      return;
    }

    setLoading(true);
    try {
      await API.post('/feedback', { rating, comment });
      setSubmitted(true);
      setTimeout(() => {
        setIsOpen(false);
        setSubmitted(false);
        setRating(0);
        setComment('');
      }, 2000);
    } catch (error) {
      alert('Failed to submit feedback. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button className="feedback-button" onClick={() => setIsOpen(true)}>
        💬 Feedback
      </button>

      {isOpen && (
        <div className="feedback-modal">
          <div className="feedback-modal-content">
            <div className="feedback-header">
              <h3>💬 Send Feedback</h3>
              <button className="feedback-close" onClick={() => setIsOpen(false)}>
                ✕
              </button>
            </div>

            {submitted ? (
              <div className="feedback-success">
                ✅ Thank you for your feedback!
              </div>
            ) : (
              <>
                <p className="feedback-subtitle">Rate your experience with the Bus Tracking System</p>

                <div className="feedback-rating">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <span
                      key={star}
                      className={`star ${star <= (hoverRating || rating) ? 'active' : ''}`}
                      onClick={() => setRating(star)}
                      onMouseEnter={() => setHoverRating(star)}
                      onMouseLeave={() => setHoverRating(0)}
                    >
                      ★
                    </span>
                  ))}
                </div>

                <div className="feedback-comment">
                  <textarea
                    placeholder="Tell us what you think... (optional)"
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    rows="3"
                  />
                </div>

                <button 
                  className="feedback-submit"
                  onClick={handleSubmit}
                  disabled={loading}
                >
                  {loading ? 'Submitting...' : 'Submit Feedback'}
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
};

export default Feedback;