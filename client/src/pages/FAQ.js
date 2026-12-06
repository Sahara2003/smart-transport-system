import React, { useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import './FAQ.css';

const FAQ = () => {
  const { t } = useLanguage();
  const [openIndex, setOpenIndex] = useState(null);

  const faqs = [
    {
      question: 'How do I track a bus in real-time?',
      answer: 'Simply log in to your account and go to the Dashboard. You\'ll see all active buses on the Sri Lanka map with their current locations and status. Buses are updated every few seconds for real-time tracking.'
    },
    {
      question: 'How accurate is the bus arrival time?',
      answer: 'The ETA (Estimated Time of Arrival) is calculated based on real-time GPS data and traffic conditions. It\'s updated every few seconds for accuracy. However, actual arrival times may vary due to traffic, weather, and other factors.'
    },
    {
      question: 'Can I plan a route between two stops?',
      answer: 'Yes! Use the Route Planner feature. Select your starting point and destination from the dropdown menus, and we\'ll show you all available routes with estimated time, distance, and fare information.'
    },
    {
      question: 'How do I get a digital ticket?',
      answer: 'After finding your route, click "Select This Route" and you\'ll be able to generate a digital ticket with a QR code for validation. You can view all your tickets in the Dashboard.'
    },
    {
      question: 'Is my personal information secure?',
      answer: 'Yes, we use industry-standard encryption and security practices. Your data is protected and never shared with third parties. All passwords are hashed and stored securely.'
    },
    {
      question: 'How can I report an issue with a bus?',
      answer: 'You can contact us through the Contact page or use the Feedback button available in the app. We take all reports seriously and address them promptly.'
    },
    {
      question: 'Does the app work offline?',
      answer: 'Yes, our PWA (Progressive Web App) supports offline mode for basic features like viewing saved routes and tickets. However, real-time tracking requires an internet connection.'
    },
    {
      question: 'What languages does the app support?',
      answer: 'Currently we support English, Sinhala, and Tamil. You can switch languages using the language selector in the navigation bar. More languages will be added soon!'
    }
  ];

  const toggleFAQ = (index) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  return (
    <div className="faq-page">
      <div className="faq-container">
        <h1>❓ {t('faq')}</h1>
        <p className="faq-subtitle">Find answers to common questions about the Bus Tracking System</p>

        <div className="faq-list">
          {faqs.map((faq, index) => (
            <div 
              key={index} 
              className={`faq-item ${openIndex === index ? 'open' : ''}`}
              onClick={() => toggleFAQ(index)}
            >
              <div className="faq-question">
                <span className="faq-icon">{openIndex === index ? '−' : '+'}</span>
                <span className="faq-question-text">{faq.question}</span>
              </div>
              {openIndex === index && (
                <div className="faq-answer">
                  {faq.answer}
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="faq-footer">
          <p>{t('stillQuestions')} <a href="/contact">{t('contactUsLink')}</a></p>
        </div>
      </div>
    </div>
  );
};

export default FAQ;