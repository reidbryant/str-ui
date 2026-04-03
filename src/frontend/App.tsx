import { Routes, Route } from 'react-router-dom'
import { ChatProvider } from './contexts/ChatContext'
import { HomePage } from './pages/HomePage'
import { ChatPage } from './pages/ChatPage'

export default function App() {
  return (
    <ChatProvider>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/chat/:threadId" element={<ChatPage />} />
      </Routes>
    </ChatProvider>
  )
}
