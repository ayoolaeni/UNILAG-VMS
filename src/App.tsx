import React from 'react';
import { AuthProvider } from './contexts/AuthContext';
import { SocketProvider } from './contexts/SocketContext';
import { Router } from './components/Router';

function App() {
 return (
  <AuthProvider>
    <SocketProvider>
      <Router />
    </SocketProvider>
  </AuthProvider>
);
}
export default App;