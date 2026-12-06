import React, { useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import API from '../services/api';
import './Contact.css';

const Contact = () => {
  const { t } = useLanguage();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: ''
  });
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess(false);

    try {
      await API.post('/contact', formData);
      setSuccess(true);
      setFormData({ name: '', email: '', subject: '', message: '' });
    } catch (error) {
      setError(error.response?.data?.message || 'Failed to send message. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="contact-page">
      <div className="contact-container">
        <h1>📞 {t('contactUs')}</h1>
        <p className="contact-subtitle">Have questions or feedback? We'd love to hear from you!</p>

        {success && (
          <div className="contact-success">
            ✅ {t('messageSent')}
          </div>
        )}

        {error && (
          <div className="contact-error">
            ❌ {error}
          </div>
        )}

        <form className="contact-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label>{t('name')} *</label>
            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              required
              placeholder="Enter your full name"
            />
          </div>

          <div className="form-group">
            <label>{t('email')} *</label>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              required
              placeholder="Enter your email"
            />
          </div>

          <div className="form-group">
            <label>{t('subject')} *</label>
            <input
              type="text"
              name="subject"
              value={formData.subject}
              onChange={handleChange}
              required
              placeholder="What is this about?"
            />
          </div>

          <div className="form-group">
            <label>{t('message')} *</label>
            <textarea
              name="message"
              value={formData.message}
              onChange={handleChange}
              required
              rows="5"
              placeholder="Write your message here..."
            />
          </div>

          <button type="submit" className="contact-btn" disabled={loading}>
            {loading ? 'Sending...' : t('sendMessage')}
          </button>
        </form>

        <div className="contact-info">
          <div className="info-item">
            <span className="info-icon">📍</span>
            <span>Colombo, Sri Lanka</span>
          </div>
          <div className="info-item">
            <span className="info-icon">📧</span>
            <span>support@bustracker.lk</span>
          </div>
          <div className="info-item">
            <span className="info-icon">📞</span>
            <span>+94 11 234 5678</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Contact;