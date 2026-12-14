import { StrictMode } from 'react';

import { createRoot } from 'react-dom/client';

import {
  BrowserRouter,
} from 'react-router-dom';

import {
  QueryClientProvider,
} from '@tanstack/react-query';

import { Toaster } from 'sonner';

import {
  AuthProvider,
} from './contexts/auth-provider';

import {
  queryClient,
} from './lib/query-client';

import App from './App';

import './index.css';

createRoot(
  document.getElementById('root')!,
).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthProvider>
          <App />

          <Toaster
            position="top-right"
            richColors
            closeButton
            duration={4000}
            toastOptions={{
              style: {
                background: '#19251F',
                color: '#FFFFFF',
                border: '1px solid #2C3B32',
                borderRadius: '16px',
                fontFamily: 'Manrope, sans-serif',
              },
            }}
          />
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
);