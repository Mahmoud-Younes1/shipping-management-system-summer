import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { 
  Package, 
  Truck, 
  Users, 
  Building, 
  Route, 
  Calendar,
  ClipboardList,
  DollarSign,
  UserCog,
  ChevronDown,
  ChevronRight,
  Home,
  BarChart3,
  ArrowRightLeft
} from 'lucide-react';

export default function Sidebar({ isOpen, onToggle, role }) {
  const location = useLocation();
  const [expandedSections, setExpandedSections] = useState({
    shipping: true, // Only one section open by default
    trips: false,
    vehicles: false,
    drivers: false,
    accounting: false,
  });

  const toggleSection = (section) => {
    setExpandedSections(prev => {
      // Close all other sections and toggle the clicked one
      const newState = {};
      Object.keys(prev).forEach(key => {
        newState[key] = key === section ? !prev[key] : false;
      });
      return newState;
    });
  };

  const menuItems = [
    {
      id: 'home',
      label: 'Home',
      icon: Home,
      path: '/',
      color: 'text-blue-600'
    },
    {
      id: 'dashboard',
      label: 'Dashboard',
      icon: BarChart3,
      path: '/dashboard',
      color: 'text-blue-600'
    },
    {
      id: 'shipping',
      label: 'Shipment Operations',
      icon: Package,
      color: 'text-indigo-600',
      children: [
        { label: 'New Shipment', path: '/add-shipment', icon: Package },
        { label: 'Manage Shipments', path: '/shipments', icon: ClipboardList }
      ]
    },
    {
      id: 'trips',
      label: 'Trip Operations',
      icon: Route,
      color: 'text-green-600',
      children: [
        { label: 'Create Trip', path: '/manifests', icon: Route },
        { label: 'Manage Trips', path: '/trips', icon: Calendar }
      ]
    },
    {
      id: 'vehicles',
      label: 'Vehicle Management',
      icon: Truck,
      color: 'text-blue-600',
      children: [
        { label: 'Manage Vehicles', path: '/vehicles', icon: Truck }
      ]
    },
    {
      id: 'drivers',
      label: 'Drivers Management',
      icon: Users,
      color: 'text-orange-600',
      children: [
        { label: 'Manage Drivers', path: '/drivers', icon: Users },
        { label: 'Drivers Wages', path: '/driver-commissions', icon: DollarSign }
      ]
    },
    // User management shows only for managers
  ];

  const isActive = (path) => {
    return location.pathname === path;
  };

  const isSectionActive = (section) => {
    return section.children?.some(child => isActive(child.path)) || false;
  };


  return (
    <div className={`fixed top-0 h-full bg-white shadow-xl transition-all duration-300 z-50 ${
      isOpen ? 'w-64' : 'w-16'
    } left-0`}>
      
      {/* Header */}
      <div className="h-16 bg-gradient-to-r from-indigo-600 to-purple-600 flex items-center justify-between px-4">
        {isOpen && (
          <h1 className="text-white font-bold text-lg">
            Shipping Management System
          </h1>
        )}
        <button
          onClick={onToggle}
          className="text-white hover:text-gray-200 transition-colors"
        >
          {isOpen ? (
            <ChevronRight className="w-6 h-6" />
          ) : (
            <ChevronDown className="w-6 h-6" />
          )}
        </button>
      </div>

      {/* Navigation Menu - Scrollable */}
      <nav className="flex-1 overflow-y-auto overflow-x-hidden mt-4 px-2 pb-20">
        <ul className="space-y-2">
          {menuItems.map((item) => (
            <li key={item.id}>
              {item.children ? (
                // Section with children
                <div>
                  <button
                    onClick={() => toggleSection(item.id)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-lg transition-all duration-200 hover:bg-gray-100 ${
                      isSectionActive(item.id) ? 'bg-indigo-50 text-indigo-700' : 'text-gray-700 hover:text-gray-900'
                    }`}
                  >
                    <div className="flex items-center">
                      <item.icon className={`w-5 h-5 ${item.color} mr-3`} />
                      {isOpen && <span className="font-medium">{item.label}</span>}
                    </div>
                    {isOpen && (
                      expandedSections[item.id] ? (
                        <ChevronDown className="w-4 h-4" />
                      ) : (
                        <ChevronRight className="w-4 h-4" />
                      )
                    )}
                  </button>
                  
                  {/* Children */}
                  {expandedSections[item.id] && (
                    <ul className={`mt-2 space-y-1 ${isOpen ? 'ml-6' : 'ml-0'}`}>
                      {item.children.map((child, index) => (
                        <li key={index}>
                          <Link
                            to={child.path}
                            className={`flex items-center px-3 py-2 rounded-lg transition-all duration-200 hover:bg-gray-100 ${
                              isActive(child.path) 
                                ? `bg-indigo-100 text-indigo-700 border-r-2 border-indigo-500` 
                                : 'text-gray-600 hover:text-gray-900'
                            }`}
                          >
                            <child.icon className={`w-4 h-4 mr-3`} />
                            {isOpen && <span className="text-sm">{child.label}</span>}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ) : (
                // Single item
                <Link
                  to={item.path}
                  className={`flex items-center px-3 py-2 rounded-lg transition-all duration-200 hover:bg-gray-100 ${
                    isActive(item.path) 
                      ? `bg-indigo-100 text-indigo-700 border-r-2 border-indigo-500` 
                      : 'text-gray-700 hover:text-gray-900'
                  }`}
                >
                  <item.icon className={`w-5 h-5 ${item.color}`} />
                  {isOpen && <span className={`ml-3 font-medium`}>{item.label}</span>}
                </Link>
              )}
            </li>
          ))}
        </ul>
      </nav>

      {/* Footer - Fixed at bottom */}
      <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-gray-200 bg-white">
        {/* Footer content can be added here if needed */}
      </div>
    </div>
  );
}

