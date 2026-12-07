import React, { useEffect } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { Provider, useDispatch, useSelector } from 'react-redux';
import store from './redux/store';
import { fetchCurrentUser } from './redux/authSlice';
import AppRoutes from './routes/AppRoutes';
import BottomNav from './components/BottomNav';
import AuthModal from './components/AuthModal';
import { SidebarProvider } from './contexts/SidebarContext';
import './App.css';

function AppShell() {
  const dispatch = useDispatch();
  const token = useSelector((state) => state.auth.token);

  useEffect(() => {
    if (token) {
      dispatch(fetchCurrentUser());
    }
  }, [dispatch, token]);

  return (
    <div className="App">
      <AppRoutes />
      <BottomNav />
      <AuthModal />
    </div>
  );
}

function App() {
  return (
    <Provider store={store}>
      <BrowserRouter>
        <SidebarProvider>
          <AppShell />
        </SidebarProvider>
      </BrowserRouter>
    </Provider>
  );
}

export default App;
