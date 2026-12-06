// client/src/pages/admin/FeedbackManagement.js
import React, { useState, useEffect } from 'react';
import { 
  MessageSquare, Star, User, Clock, 
  Reply, CheckCircle, XCircle, Flag,
  Search, Filter, Send
} from 'lucide-react';

const FeedbackManagement = () => {
  const [feedbacks, setFeedbacks] = useState([
    {
      id: 1,
      passenger: 'John Doe',
      rating: 4,
      message: 'Great service! The bus was on time and clean.',
      timestamp: '2024-01-15T10:30:00',
      status: 'pending',
      category: 'service',
      replies: []
    },
    {
      id: 2,
      passenger: 'Jane Smith',
      rating: 2,
      message: 'Bus was delayed by 20 minutes without notification.',
      timestamp: '2024-01-15T09:15:00',
      status: 'replied',
      category: 'delay',
      replies: [
        {
          admin: 'Admin',
          message: 'We apologize for the delay. We are investigating the issue.',
          timestamp: '2024-01-15T11:00:00'
        }
      ]
    },
    // More feedbacks...
  ]);

  const [selectedFeedback, setSelectedFeedback] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [filter, setFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  const getStatusBadge = (status) => {
    const badges = {
      pending: 'bg-yellow-100 text-yellow-800',
      replied: 'bg-green-100 text-green-800',
      resolved: 'bg-blue-100 text-blue-800',
      flagged: 'bg-red-100 text-red-800'
    };
    return badges[status] || 'bg-gray-100 text-gray-800';
  };

  const getRatingStars = (rating) => {
    return Array(5).fill(0).map((_, i) => (
      <Star
        key={i}
        className={`w-4 h-4 ${i < rating ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300'}`}
      />
    ));
  };

  const handleReply = (feedbackId) => {
    if (!replyText.trim()) return;
    
    setFeedbacks(feedbacks.map(f => {
      if (f.id === feedbackId) {
        return {
          ...f,
          status: 'replied',
          replies: [...f.replies, {
            admin: 'Admin',
            message: replyText,
            timestamp: new Date().toISOString()
          }]
        };
      }
      return f;
    }));
    setReplyText('');
    setSelectedFeedback(null);
  };

  const filteredFeedbacks = feedbacks.filter(f => {
    const matchesSearch = f.passenger.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         f.message.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = filter === 'all' || f.status === filter;
    return matchesSearch && matchesFilter;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Feedback & Support</h1>
          <p className="text-sm text-gray-500">Manage passenger feedback and support requests</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-600">
            {feedbacks.filter(f => f.status === 'pending').length} pending
          </span>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search feedback..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="all">All Status</option>
          <option value="pending">Pending</option>
          <option value="replied">Replied</option>
          <option value="resolved">Resolved</option>
          <option value="flagged">Flagged</option>
        </select>
      </div>

      {/* Feedback List */}
      <div className="grid grid-cols-1 gap-4">
        {filteredFeedbacks.map((feedback) => (
          <div
            key={feedback.id}
            className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow"
          >
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                    <User className="w-5 h-5 text-blue-600" />
                  </div>
                  <div>
                    <p className="font-medium text-gray-800">{feedback.passenger}</p>
                    <div className="flex items-center gap-2">
                      <div className="flex">{getRatingStars(feedback.rating)}</div>
                      <span className="text-xs text-gray-500">
                        {new Date(feedback.timestamp).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                </div>
                <p className="text-gray-600 mt-2">{feedback.message}</p>
                <div className="flex items-center gap-3 mt-3">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusBadge(feedback.status)}`}>
                    {feedback.status}
                  </span>
                  <span className="text-xs text-gray-400 capitalize">{feedback.category}</span>
                </div>
                {/* Replies */}
                {feedback.replies.length > 0 && (
                  <div className="mt-4 pl-4 border-l-2 border-blue-200 space-y-2">
                    {feedback.replies.map((reply, index) => (
                      <div key={index} className="bg-blue-50 p-3 rounded-lg">
                        <div className="flex items-center gap-2">
                          <Reply className="w-4 h-4 text-blue-600" />
                          <span className="text-sm font-medium text-blue-800">{reply.admin}</span>
                          <span className="text-xs text-gray-500">
                            {new Date(reply.timestamp).toLocaleString()}
                          </span>
                        </div>
                        <p className="text-sm text-gray-700 mt-1">{reply.message}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div className="flex items-start gap-2">
                <button
                  onClick={() => setSelectedFeedback(feedback)}
                  className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                >
                  <Reply className="w-4 h-4" />
                </button>
                <button className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors">
                  <Flag className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Reply Modal */}
      {selectedFeedback && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-lg w-full max-w-2xl mx-4 p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-gray-800">Reply to Feedback</h2>
              <button
                onClick={() => setSelectedFeedback(null)}
                className="p-1 hover:bg-gray-100 rounded"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="mb-4 p-4 bg-gray-50 rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <User className="w-4 h-4 text-gray-500" />
                <span className="font-medium">{selectedFeedback.passenger}</span>
                <div className="flex ml-2">{getRatingStars(selectedFeedback.rating)}</div>
              </div>
              <p className="text-gray-700">{selectedFeedback.message}</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Your Reply
              </label>
              <textarea
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="Type your reply here..."
                className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 h-32 resize-none"
              />
            </div>

            <div className="flex gap-3 pt-4">
              <button
                onClick={() => setSelectedFeedback(null)}
                className="flex-1 px-4 py-2 border border-gray-200 rounded-lg hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={() => handleReply(selectedFeedback.id)}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center justify-center gap-2"
              >
                <Send className="w-4 h-4" />
                Send Reply
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default FeedbackManagement;