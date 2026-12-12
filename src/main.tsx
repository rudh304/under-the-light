import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { BookletPage } from './pages/BookletPage'
import { PrompterHub } from './pages/prompter/Hub'
import { ClozePage } from './pages/prompter/ClozePage'
import { WhosePage } from './pages/prompter/WhosePage'
import { RehearsalPage } from './pages/prompter/RehearsalPage'
import { MistakesPage } from './pages/prompter/MistakesPage'
import { ScrollTop } from './components/ScrollTop'
import './styles.css'
import './prompter.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <ScrollTop />
      <Routes>
        <Route path="/booklet" element={<BookletPage />} />
        <Route path="/prompter" element={<PrompterHub />} />
        <Route path="/prompter/cloze" element={<ClozePage />} />
        <Route path="/prompter/whose" element={<WhosePage />} />
        <Route path="/prompter/rehearsal" element={<RehearsalPage />} />
        <Route path="/prompter/mistakes" element={<MistakesPage />} />
        {/* البهو في المرحلة 3؛ حتى ذلك الحين الكتيّب هو البداية */}
        <Route path="*" element={<Navigate to="/booklet" replace />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
)
