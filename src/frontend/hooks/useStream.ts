import { useState, useRef, useCallback } from 'react'
import type { Message } from '@langchain/langgraph-sdk'

interface StreamEvent {
  type: 'message' | 'token' | 'error'
  content: Record<string, unknown>
}

interface UseStreamOptions {
  apiUrl: string
  threadId: string
  onError?: (error: Error) => void
}

export function useStream({ apiUrl, threadId, onError }: UseStreamOptions) {
  const [messages, setMessages] = useState<Message[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const abortControllerRef = useRef<AbortController | null>(null)

  const submit = useCallback(
    async (payload: { messages: Message[] }) => {
      if (!threadId) return

      setIsLoading(true)
      abortControllerRef.current = new AbortController()

      const lastMessage = payload.messages[payload.messages.length - 1]

      try {
        const response = await fetch(`${apiUrl}/v1/stream`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: typeof lastMessage.content === 'string' ? lastMessage.content : '',
            thread_id: threadId,
            user_id: 'local-user',
            stream_tokens: true,
          }),
          signal: abortControllerRef.current.signal,
        })

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`)
        }

        const reader = response.body?.getReader()
        if (!reader) throw new Error('No response body')

        const decoder = new TextDecoder()
        let buffer = ''
        let streamingContent = ''
        let streamingMessageId = `streaming-${Date.now()}`

        setMessages(prev => [
          ...payload.messages,
          { id: streamingMessageId, type: 'ai', content: '' } as Message,
        ])

        while (true) {
          const { done, value } = await reader.read()
          if (done) break

          buffer += decoder.decode(value, { stream: true })
          const lines = buffer.split('\n\n')
          buffer = lines.pop() || ''

          for (const line of lines) {
            const trimmed = line.trim()
            if (!trimmed || trimmed === '[DONE]') continue

            try {
              const event: StreamEvent = JSON.parse(trimmed)

              if (event.type === 'token') {
                streamingContent += event.content as unknown as string
                setMessages(prev =>
                  prev.map(m =>
                    m.id === streamingMessageId
                      ? { ...m, content: streamingContent }
                      : m
                  )
                )
              } else if (event.type === 'message') {
                const msgContent = event.content as Record<string, unknown>
                if (msgContent.type === 'ai' && msgContent.content) {
                  streamingContent = msgContent.content as string
                  setMessages(prev =>
                    prev.map(m =>
                      m.id === streamingMessageId
                        ? {
                            ...m,
                            content: streamingContent,
                            id: (msgContent.run_id as string) || streamingMessageId,
                          }
                        : m
                    )
                  )
                }
              } else if (event.type === 'error') {
                const errMsg = (event.content as Record<string, unknown>).message as string
                onError?.(new Error(errMsg))
              }
            } catch {
              // Non-JSON line — skip
            }
          }
        }
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          onError?.(err as Error)
        }
      } finally {
        setIsLoading(false)
      }
    },
    [apiUrl, threadId, onError]
  )

  const stop = useCallback(() => {
    abortControllerRef.current?.abort()
    setIsLoading(false)
  }, [])

  const setInitialMessages = useCallback((msgs: Message[]) => {
    setMessages(msgs)
  }, [])

  return { messages, isLoading, submit, stop, setMessages: setInitialMessages }
}
