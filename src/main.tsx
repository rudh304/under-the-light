import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { BookletPage } from './pages/BookletPage'
import './styles.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/booklet" element={<BookletPage />} />
        {/* البهو في المرحلة 3؛ حتى ذلك الحين الكتيّب هو البداية */}
        <Route path="*" element={<Navigate to="/booklet" replace />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
)
