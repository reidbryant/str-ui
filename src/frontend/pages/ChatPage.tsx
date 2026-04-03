import { useState, useRef, useEffect, useCallback } from 'react'
import { useParams, useLocation, useNavigate } from 'react-router-dom'
import type { Message } from '@langchain/langgraph-sdk'
import ReactMarkdown from 'react-markdown'
import { Building2, ArrowLeft, Send, Square, User, Bot, Loader2 } from 'lucide-react'
import { useChat } from '../contexts/ChatContext'
import { useStream } from '../hooks/useStream'

const API_URL = (window as Window & { APP_DATA?: { apiUrl: string } }).APP_DATA?.apiUrl || 'http://localhost:8081'

function MessageBubble({ message, isStreaming }: { message: Message; isStreaming: boolean }) {
  const isHuman = message.type === 'human'
  const content = typeof message.content === 'string' ? message.content : ''

  return (
    <div className={`flex gap-3 ${isHuman ? 'justify-end' : 'justify-start'}`}>
      {!isHuman && (
        <div className="flex-shrink-0 w-8 h-8 bg-brand-500 rounded-full flex items-center justify-center mt-0.5">
          <Bot className="w-4 h-4 text-white" />
        </div>
      )}

      <div
        className={`max-w-[80%] rounded-2xl px-4 py-3 ${
          isHuman
            ? 'bg-brand-500 text-white rounded-tr-sm'
            : 'bg-white border border-slate-200 text-slate-800 rounded-tl-sm shadow-sm'
        }`}
      >
        {isHuman ? (
          <p className="text-sm leading-relaxed whitespace-pre-wrap">{content}</p>
        ) : (
          <div className={`text-sm prose-str ${isStreaming && !content ? 'cursor-blink' : ''}`}>
            {content ? (
              <ReactMarkdown>{content}</ReactMarkdown>
            ) : isStreaming ? (
              <span className="text-slate-400 italic">Analyzing...</span>
            ) : null}
            {isStreaming && content && <span className="inline-block w-0.5 h-4 bg-brand-500 animate-pulse ml-0.5 align-middle" />}
          </div>
        )}
      </div>

      {isHuman && (
        <div className="flex-shrink-0 w-8 h-8 bg-slate-200 rounded-full flex items-center justify-center mt-0.5">
          <User className="w-4 h-4 text-slate-600" />
        </div>
      )}
    </div>
  )
}

function AgentActivityIndicator() {
  const steps = ['Searching properties...', 'Researching rental rates...', 'Calculating cap rates...']
  const [stepIdx, setStepIdx] = useState(0)

  useEffect(() => {
    const interval = setInterval(() => {
      setStepIdx(prev => (prev + 1) % steps.length)
    }, 3000)
    return () => clearInterval(interval)
  }, [])

  return (
    <div className="flex gap-3 justify-start">
      <div className="flex-shrink-0 w-8 h-8 bg-brand-500 rounded-full flex items-center justify-center">
        <Loader2 className="w-4 h-4 text-white animate-spin" />
      </div>
      <div className="bg-white border border-slate-200 rounded-2xl rounded-tl-sm px-4 py-3 shadow-sm">
        <div className="flex items-center gap-2">
          <div className="flex gap-1">
            <div className="w-2 h-2 bg-brand-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
            <div className="w-2 h-2 bg-brand-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
            <div className="w-2 h-2 bg-brand-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
          </div>
          <span className="text-slate-500 text-xs">{steps[stepIdx]}</span>
        </div>
      </div>
    </div>
  )
}

export function ChatPage() {
  const { threadId = '' } = useParams<{ threadId: string }>()
  const location = useLocation()
  const navigate = useNavigate()
  const { getChatById, updateChatMessages } = useChat()

  const [inputValue, setInputValue] = useState('')
  const [hasStarted, setHasStarted] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  const { messages, isLoading, submit, stop, setMessages } = useStream({
    apiUrl: API_URL,
    threadId,
    onError: (err) => console.error('Stream error:', err),
  })

  // Auto-scroll
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages])

  // Sync messages to context
  useEffect(() => {
    if (threadId && messages.length > 0) {
      updateChatMessages(threadId, messages)
    }
  }, [threadId, messages, updateChatMessages])

  // Auto-submit initial message from intake form
  useEffect(() => {
    if (hasStarted) return
    const state = location.state as { initialMessage?: string } | null
    if (state?.initialMessage && threadId) {
      setHasStarted(true)
      const userMsg: Message = {
        id: `msg-${Date.now()}`,
        type: 'human',
        content: state.initialMessage,
      }
      setMessages([userMsg])
      submit({ messages: [userMsg] })
    }
  }, [threadId, location.state, hasStarted, submit, setMessages])

  const handleSubmit = useCallback(
    async (e?: React.FormEvent) => {
      e?.preventDefault()
      const text = inputValue.trim()
      if (!text || isLoading) return

      setInputValue('')

      const userMsg: Message = {
        id: `msg-${Date.now()}`,
        type: 'human',
        content: text,
      }

      await submit({ messages: [...messages, userMsg] })
    },
    [inputValue, isLoading, messages, submit]
  )

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSubmit()
    }
  }

  const chat = getChatById(threadId)
  const lastMessageIsAI = messages.length > 0 && messages[messages.length - 1].type === 'ai'
  const isWaitingForResponse = isLoading && !lastMessageIsAI
  const isStreamingLastMessage = isLoading && lastMessageIsAI

  return (
    <div className="flex flex-col h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 px-4 py-3 flex items-center gap-3 shadow-sm flex-shrink-0">
        <button
          onClick={() => navigate('/')}
          className="p-2 hover:bg-slate-100 rounded-lg transition text-slate-500 hover:text-slate-700"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-2.5 flex-1 min-w-0">
          <div className="w-8 h-8 bg-brand-500 rounded-lg flex items-center justify-center flex-shrink-0">
            <Building2 className="w-4 h-4 text-white" />
          </div>
          <div className="min-w-0">
            <p className="font-semibold text-slate-800 text-sm truncate">
              {chat?.title || 'STR Analysis'}
            </p>
            <p className="text-slate-400 text-xs">STR Assistant</p>
          </div>
        </div>

        {isLoading && (
          <div className="flex items-center gap-1.5 text-xs text-brand-500 font-medium">
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            Analyzing
          </div>
        )}
      </header>

      {/* Messages */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto px-4 py-6 space-y-4"
      >
        {messages.length === 0 && !isLoading && (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <Building2 className="w-12 h-12 text-brand-300 mb-4" />
            <h3 className="text-slate-500 font-medium">Starting analysis...</h3>
          </div>
        )}

        {messages.map((message, i) => (
          <MessageBubble
            key={message.id || i}
            message={message}
            isStreaming={isStreamingLastMessage && i === messages.length - 1}
          />
        ))}

        {isWaitingForResponse && <AgentActivityIndicator />}
      </div>

      {/* Input */}
      <div className="bg-white border-t border-slate-200 px-4 py-3 flex-shrink-0">
        <form onSubmit={handleSubmit} className="flex items-end gap-2">
          <textarea
            ref={inputRef}
            value={inputValue}
            onChange={e => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask a follow-up question..."
            rows={1}
            className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent resize-none transition max-h-32 overflow-y-auto"
            style={{ minHeight: '42px' }}
          />
          {isLoading ? (
            <button
              type="button"
              onClick={stop}
              className="flex-shrink-0 p-2.5 bg-red-100 hover:bg-red-200 text-red-600 rounded-xl transition"
              title="Stop"
            >
              <Square className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={!inputValue.trim()}
              className="flex-shrink-0 p-2.5 bg-brand-500 hover:bg-brand-600 disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-xl transition"
              title="Send"
            >
              <Send className="w-4 h-4" />
            </button>
          )}
        </form>
        <p className="text-center text-slate-400 text-xs mt-2">
          Press Enter to send · Shift+Enter for new line
        </p>
      </div>
    </div>
  )
}
