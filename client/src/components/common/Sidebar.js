// client/src/components/common/Sidebar.js
import React, { useState } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  LayoutDashboard,
  Bus,
  Users,
  LineChart,
  CreditCard,
  MessageSquare,
  Settings,
  HelpCircle,
  LogOut,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Clock,
  Award,
  TrendingUp,
  UserCircle,
  Bell,
  Shield,
  BookOpen,
  BarChart3,
  Calendar,
  AlertTriangle,
  CheckCircle
} from 'lucide-react';

const Sidebar = ({ isOpen, mobileOpen, onToggle, onMobileClose }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [expandedItems, setExpandedItems] = useState({});

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const toggleExpand = (path) => {
    setExpandedItems(prev => ({
      ...prev,
      [path]: !prev[path]
    }));
  };

  const navItems = [
    {
      path: '/admin',
      icon: LayoutDashboard,
      label: 'Dashboard',
      exact: true
    },
    {
      path: '/admin/overview',
      icon: BarChart3,
      label: 'Reports & Export',
      exact: true
    },
    {
      path: '/admin/buses',
      icon: Bus,
      label: 'Bus Management',
      subItems: [
        { path: '/admin/buses', label: 'All Buses' },
        { path: '/admin/buses/add', label: 'Add Bus' },
        { path: '/admin/buses/routes', label: 'Routes' },
        { path: '/admin/buses/schedule', label: 'Schedule' },
      ]
    },
    {
      path: '/admin/passengers',
      icon: Users,
      label: 'Passengers',
      subItems: [
        { path: '/admin/passengers', label: 'All Passengers' },
        { path: '/admin/passengers/analytics', label: 'Analytics' },
        { path: '/admin/passengers/feedback', label: 'Feedback' },
      ]
    },
    {
      path: '/admin/monitoring',
      icon: LineChart,
      label: 'Monitoring',
      subItems: [
        { path: '/admin/monitoring', label: 'Live Tracking' },
        { path: '/admin/monitoring/performance', label: 'Performance' },
        { path: '/admin/monitoring/alerts', label: 'Alerts' },
        { path: '/admin/monitoring/reports', label: 'Reports' },
      ]
    },
    {
      path: '/admin/payments',
      icon: CreditCard,
      label: 'Payments',
      subItems: [
        { path: '/admin/payments', label: 'Transactions' },
        { path: '/admin/payments/revenue', label: 'Revenue' },
        { path: '/admin/payments/refunds', label: 'Refunds' },
      ]
    },
    {
      path: '/admin/feedback',
      icon: MessageSquare,
      label: 'Feedback & Support',
      subItems: [
        { path: '/admin/feedback', label: 'All Feedback' },
        { path: '/admin/feedback/pending', label: 'Pending Replies' },
        { path: '/admin/feedback/resolved', label: 'Resolved' },
      ]
    }
  ];

  const bottomItems = [
    { path: '/admin/settings', icon: Settings, label: 'Settings' },
    { path: '/admin/help', icon: HelpCircle, label: 'Help & Support' },
  ];

  const getInitials = (name) => {
    return name
      ?.split(' ')
      .map(word => word[0])
      .join('')
      .toUpperCase()
      .slice(0, 2) || 'A';
  };

  // Determine if sidebar is visible
  const isVisible = isOpen || mobileOpen;

  return (
    <>
      {/* Mobile Overlay */}
      {mobileOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-30 lg:hidden"
          onClick={onMobileClose}
        />
      )}

      <aside
        className={`fixed lg:sticky top-0 left-0 z-40 h-screen bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 transition-all duration-300 flex flex-col ${
          isVisible ? 'w-72 translate-x-0' : 'w-20 -translate-x-full lg:translate-x-0'
        } ${!isOpen && !mobileOpen ? 'lg:w-20' : ''}`}
      >
        {/* Logo Section */}
        <div className="flex items-center justify-between h-16 px-4 border-b border-gray-200 dark:border-gray-700 flex-shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-r from-blue-500 to-purple-600 flex items-center justify-center flex-shrink-0">
              <Bus className="w-6 h-6 text-white" />
            </div>
            {(isOpen || mobileOpen) && (
              <span className="text-xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent whitespace-nowrap">
                TransitPro
              </span>
            )}
          </div>
          <button
            onClick={onToggle}
            className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors hidden lg:block flex-shrink-0"
            aria-label={isOpen ? 'Collapse sidebar' : 'Expand sidebar'}
          >
            {isOpen ? (
              <ChevronLeft className="w-5 h-5 text-gray-500 dark:text-gray-400" />
            ) : (
              <ChevronRight className="w-5 h-5 text-gray-500 dark:text-gray-400" />
            )}
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 scrollbar-thin scrollbar-thumb-gray-300 dark:scrollbar-thumb-gray-600 scrollbar-track-transparent">
          <div className="space-y-1">
            {navItems.map((item) => {
              const hasSubItems = item.subItems && item.subItems.length > 0;
              const isExpanded = expandedItems[item.path];
              const isActive = location.pathname === item.path || 
                (item.subItems && item.subItems.some(sub => location.pathname === sub.path));

              return (
                <div key={item.path} className="space-y-0.5">
                  <NavLink
                    to={item.path}
                    end={item.exact}
                    className={({ isActive: isLinkActive }) =>
                      `flex items-center gap-3 px-4 py-2.5 rounded-lg transition-all duration-200 ${
                        isLinkActive || isActive
                          ? 'bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20 text-blue-700 dark:text-blue-300 font-medium'
                          : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                      }`
                    }
                    onClick={(e) => {
                      if (hasSubItems && !item.exact && (isOpen || mobileOpen)) {
                        e.preventDefault();
                        toggleExpand(item.path);
                      } else if (!(isOpen || mobileOpen)) {
                        // If sidebar is collapsed, expand it
                        onToggle();
                      }
                    }}
                  >
                    <item.icon className={`w-5 h-5 flex-shrink-0 ${
                      isActive ? 'text-blue-600 dark:text-blue-400' : 'text-gray-500 dark:text-gray-400'
                    }`} />
                    {(isOpen || mobileOpen) && (
                      <>
                        <span className="text-sm flex-1">{item.label}</span>
                        {hasSubItems && (
                          <ChevronRight 
                            className={`w-4 h-4 transition-transform duration-200 ${
                              isExpanded ? 'rotate-90' : ''
                            }`} 
                          />
                        )}
                      </>
                    )}
                  </NavLink>

                  {/* Sub-items */}
                  {(isOpen || mobileOpen) && hasSubItems && isExpanded && (
                    <div className="ml-8 space-y-0.5">
                      {item.subItems.map((subItem) => (
                        <NavLink
                          key={subItem.path}
                          to={subItem.path}
                          className={({ isActive }) =>
                            `block px-4 py-2 text-sm rounded-lg transition-all duration-200 ${
                              isActive
                                ? 'text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-900/20 font-medium'
                                : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'
                            }`
                          }
                        >
                          {subItem.label}
                        </NavLink>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Bottom Section */}
          <div className="mt-6 pt-4 border-t border-gray-200 dark:border-gray-700">
            {bottomItems.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-4 py-2.5 rounded-lg transition-all duration-200 ${
                    isActive
                      ? 'bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20 text-blue-700 dark:text-blue-300 font-medium'
                      : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                  }`
                }
              >
                <item.icon className={`w-5 h-5 flex-shrink-0 ${
                  location.pathname === item.path ? 'text-blue-600 dark:text-blue-400' : 'text-gray-500 dark:text-gray-400'
                }`} />
                {(isOpen || mobileOpen) && <span className="text-sm">{item.label}</span>}
              </NavLink>
            ))}
          </div>
        </nav>

        {/* User Profile Section */}
        <div className="border-t border-gray-200 dark:border-gray-700 p-4 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-gradient-to-r from-blue-500 to-purple-600 flex items-center justify-center text-white font-semibold flex-shrink-0">
              {getInitials(user?.name)}
            </div>
            {(isOpen || mobileOpen) && (
              <>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-800 dark:text-white truncate">
                    {user?.name}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400 capitalize">
                    {user?.role}
                  </p>
                </div>
                <button
                  onClick={handleLogout}
                  className="p-2 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 hover:text-red-600 dark:hover:text-red-400 transition-colors text-gray-500 dark:text-gray-400"
                  aria-label="Logout"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </>
            )}
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;