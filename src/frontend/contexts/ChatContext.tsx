import React, { createContext, useContext, useState, useCallback } from 'react'
import type { Message } from '@langchain/langgraph-sdk'

export interface Chat {
  threadId: string
  title: string
  messages: Message[]
  createdAt: Date
}

interface ChatContextType {
  chats: Chat[]
  activeThreadId: string | null
  createChat: (threadId: string, title: string) => void
  updateChatMessages: (threadId: string, messages: Message[]) => void
  setActiveThread: (threadId: string | null) => void
  getChatById: (threadId: string) => Chat | undefined
}

const ChatContext = createContext<ChatContextType | null>(null)

export function ChatProvider({ children }: { children: React.ReactNode }) {
  const [chats, setChats] = useState<Chat[]>([])
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null)

  const createChat = useCallback((threadId: string, title: string) => {
    const chat: Chat = {
      threadId,
      title,
      messages: [],
      createdAt: new Date(),
    }
    setChats(prev => [chat, ...prev])
    setActiveThreadId(threadId)
  }, [])

  const updateChatMessages = useCallback((threadId: string, messages: Message[]) => {
    setChats(prev =>
      prev.map(chat =>
        chat.threadId === threadId ? { ...chat, messages } : chat
      )
    )
  }, [])

  const setActiveThread = useCallback((threadId: string | null) => {
    setActiveThreadId(threadId)
  }, [])

  const getChatById = useCallback(
    (threadId: string) => chats.find(c => c.threadId === threadId),
    [chats]
  )

  return (
    <ChatContext.Provider
      value={{ chats, activeThreadId, createChat, updateChatMessages, setActiveThread, getChatById }}
    >
      {children}
    </ChatContext.Provider>
  )
}

export function useChat() {
  const ctx = useContext(ChatContext)
  if (!ctx) throw new Error('useChat must be used within ChatProvider')
  return ctx
}
