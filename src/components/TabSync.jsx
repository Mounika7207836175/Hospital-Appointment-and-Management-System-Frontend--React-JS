// TabSync.js
import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

const TabSync = () => {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    localStorage.setItem('currentPath', location.pathname);
  }, [location]);

  // Listen for path changes from other tabs
  useEffect(() => {
    const handleStorageChange = (event) => {
      if (event.key === 'currentPath') {
        const newPath = event.newValue;
        if (newPath && newPath !== location.pathname) {
          navigate(newPath);
        }
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [location, navigate]);

  return null; // This component doesn't render anything
};

export default TabSync;