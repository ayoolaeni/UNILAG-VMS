import React from 'react';
import { NavLink } from 'react-router-dom';
import { 
  Home, 
  MapPin, 
  Users, 
  FileText, 
  Search, 
  Settings,
  PlusCircle,
  CreditCard,
  Clock
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

export const Sidebar: React.FC = () => {
  const { user } = useAuth();

  const adminNavItems = [
    { icon: Home, label: 'Dashboard', path: '/admin' },
    { icon: MapPin, label: 'Catchment Areas', path: '/admin/catchment-areas' },
    { icon: Users, label: 'Vendors', path: '/admin/vendors' },
    { icon: FileText, label: 'Applications', path: '/admin/applications' },
    { icon: Search, label: 'Search', path: '/admin/search' },
    { icon: Settings, label: 'Settings', path: '/admin/settings' },
  ];

  const vendorNavItems = [
    { icon: Home, label: 'Dashboard', path: '/vendor' },
    { icon: PlusCircle, label: 'Apply', path: '/vendor/apply' },
    { icon: FileText, label: 'Applications', path: '/vendor/applications' },
    { icon: CreditCard, label: 'Payments', path: '/vendor/payments' },
    { icon: Clock, label: 'Renewals', path: '/vendor/renewals' },
  ];

  const navItems = user?.user_type === 'admin' ? adminNavItems : vendorNavItems;

  return (
    <div className="bg-gray-50 w-64 min-h-screen border-r border-gray-200">
      <nav className="mt-8 px-4">
        <ul className="space-y-2">
          {navItems.map((item) => (
            <li key={item.path}>
              <NavLink
                to={item.path}
                className={({ isActive }) =>
                  `flex items-center px-4 py-3 text-sm font-medium rounded-lg transition-colors ${
                    isActive
                      ? 'bg-green-100 text-green-700 border-r-2 border-green-500'
                      : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                  }`
                }
              >
                <item.icon className="h-5 w-5 mr-3" />
                {item.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
};