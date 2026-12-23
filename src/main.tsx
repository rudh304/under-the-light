import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { BookletPage } from './pages/BookletPage'
import { Lobby } from './pages/Lobby'
import { SceneRoute } from './pages/ScenePage'
import { OpeningNight } from './pages/OpeningNight'
import { PrompterHub } from './pages/prompter/Hub'
import { ClozePage } from './pages/prompter/ClozePage'
import { WhosePage } from './pages/prompter/WhosePage'
import { RehearsalPage } from './pages/prompter/RehearsalPage'
import { MistakesPage } from './pages/prompter/MistakesPage'
import { DrillsPage } from './pages/prompter/DrillsPage'
import { ScrollTop } from './components/ScrollTop'
import { Canonical } from './components/PageMeta'
import { installKeyboard } from './components/keyboard'
import { SheetProvider } from './components/SectionSheet'
import { SiteFooter } from './components/SiteFooter'
import { SpectatorHint } from './components/Topbar'
import './styles.css'
import './prompter.css'
import './drills.css'
import './theater.css'
import './maps.css'

installKeyboard()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <ScrollTop />
      <Canonical />
      <SpectatorHint />
      <SheetProvider>
      <Routes>
        <Route path="/" element={<Lobby />} />
        <Route path="/scene/:id" element={<SceneRoute />} />
        <Route path="/opening" element={<OpeningNight />} />
        <Route path="/booklet" element={<BookletPage />} />
        <Route path="/prompter" element={<PrompterHub />} />
        <Route path="/prompter/cloze" element={<ClozePage />} />
        <Route path="/prompter/whose" element={<WhosePage />} />
        <Route path="/prompter/rehearsal" element={<RehearsalPage />} />
        <Route path="/prompter/mistakes" element={<MistakesPage />} />
        <Route path="/prompter/code" element={<DrillsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <SiteFooter />
      </SheetProvider>
    </BrowserRouter>
  </StrictMode>,
)
