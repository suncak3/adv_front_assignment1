import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from '@/app/App';
import { bootstrapApp } from '@/app/bootstrap';
import { AppProviders } from '@/app/providers/AppProviders';
import '@/styles/global.css';

const { store, services } = bootstrapApp();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppProviders store={store} services={services}>
      <App />
    </AppProviders>
  </StrictMode>,
);
