import { Link, useNavigate } from 'react-router-dom';

import { signOut } from 'firebase/auth';
import { auth } from '../firebaseConfig';

export default function Navbar({ user, role }) {
  const navigate = useNavigate();

  const handleLogout = async () => {
    await signOut(auth);
    navigate('/');
  };

  return (
    <nav className="bg-white shadow-md sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          {/* Logo temporarily hidden
          <div className="flex-shrink-0">
            <Link to="/">
              <img
                className="h-16 w-auto cursor-pointer"
                src={logo}
                alt={tr('companyLogo')}
              />
            </Link>
          </div>
          */}
          
          <div className="hidden md:block">
            <div className="ml-10 flex items-baseline space-x-4">
              <Link to="/" className="text-gray-600 hover:bg-gray-100 hover:text-gray-900 px-3 py-2 rounded-md text-lg font-medium">Home</Link>
              <Link to="/track" className="text-gray-600 hover:bg-gray-100 hover:text-gray-900 px-3 py-2 rounded-md text-lg font-medium">Track Shipment</Link>
              
              {/* Dashboard - stays on main page */}
              {role === 'employee' && (
                <Link to="/dashboard" className="text-indigo-600 font-bold hover:bg-indigo-50 px-3 py-2 rounded-md text-lg">
                  Dashboard
                </Link>
              )}

            </div>
          </div>
          
          <div className="flex items-center space-x-4">
            
            
            {/* Logout/Login button */}
            {user ? (
              <button
                onClick={handleLogout}
                className="bg-red-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-red-700"
              >
                Logout
              </button>
            ) : (
              <Link to="/login" className="bg-indigo-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-indigo-700">
                Login
              </Link>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
