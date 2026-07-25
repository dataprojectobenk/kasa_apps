import React from 'react'
import createRoot from 'react-dom'
import Home from './pages/home'


createRoot(document.getElementById("root")).render(
    <React.StrictMode>
        <Home />
    </React.StrictMode>
)