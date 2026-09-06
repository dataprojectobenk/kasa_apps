// src/main.jsx
import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';

import './app.css'; // Pastikan file CSS Tailwind kamu di-import di sini
import Main from './Main';
const routerBase = import.meta.env.VITE_ROUTER_BASE || '/';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter basename={routerBase} >
      <Main />
    </BrowserRouter>
  </React.StrictMode>
);