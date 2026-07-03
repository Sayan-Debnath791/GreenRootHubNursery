import React from 'react';
import ClientApp from './GreenRootHub';
import AdminApp from './GreenRootHubAdmin';

// Route to admin if path starts with /admin
function App() {
  const isAdmin = window.location.pathname.startsWith('/admin');
  return isAdmin ? <AdminApp /> : <ClientApp />;
}

export default App;
