import React from 'react';
import { Outlet } from 'react-router-dom'; // 👈 CRITICAL: Import Outlet
import Header from './Header/Header'; 

// The component no longer accepts the 'children' prop
const Layout = () => { 
  return (
    <div className="app-container">
      <Header />
      
      {/* 🎯 FIX: Replace the children prop usage with <Outlet /> */}
      <main className="main-content">
        <Outlet /> 
      </main>
      
      {/* Optionally, a Footer component */}
      {/* <Footer /> */}
    </div>
  );
};

export default Layout;