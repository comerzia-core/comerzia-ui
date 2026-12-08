import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { ToastProvider } from '../../src/context/ToastContext';
import { PrintersPage } from '../../src/features/pos/pages/PrintersPage';
import { useAuthStore } from '../../src/stores/useAuthStore';
import api from '../../src/lib/axios';
import '../../src/index.css';
api.defaults.baseURL = `${window.location.origin}/api`;
useAuthStore.setState({ userProfile: { id: 'owner', username: 'owner', firstName: 'Owner', paternalLastName: 'Test', maternalFirstName: null,
 fullName: 'Owner Test', email: 'owner@example.test', imageUrl: null, roles: ['OWNER'],
 permissions: ['HW_AGENTS_READ','HW_AGENTS_MANAGE','HW_DEVICES_READ','HW_DEVICES_MANAGE','HW_PRINT_JOBS_READ','HW_PRINT_EXECUTE','POS_PRINTERS_VIEW'],companySettings:null } });
createRoot(document.getElementById('root')!).render(<StrictMode><ToastProvider><BrowserRouter><PrintersPage /></BrowserRouter></ToastProvider></StrictMode>);
