import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { Provider } from 'react-redux';
import store from './redux/store';
import AppRoutes from './routes/AppRoutes';
import BottomNav from './components/BottomNav';
import { SidebarProvider } from './contexts/SidebarContext';
import './App.css';

function App() {
  return (
    <Provider store={store}>
      <BrowserRouter>
        <SidebarProvider>
          <div className="App">
            <AppRoutes />
            <BottomNav />
          </div>
        </SidebarProvider>
      </BrowserRouter>
    </Provider>
  );
}

export default App;
