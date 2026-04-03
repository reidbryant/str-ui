import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { v4 as uuidv4 } from 'uuid'
import { Building2, Search, TrendingUp, DollarSign, MapPin, ArrowRight, Info } from 'lucide-react'
import { useChat } from '../contexts/ChatContext'

export function HomePage() {
  const navigate = useNavigate()
  const { createChat } = useChat()

  const [zipcode, setZipcode] = useState('')
  const [minPrice, setMinPrice] = useState('')
  const [maxPrice, setMaxPrice] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [isSubmitting, setIsSubmitting] = useState(false)

  const formatPrice = (value: string): string => {
    const digits = value.replace(/\D/g, '')
    if (!digits) return ''
    return parseInt(digits).toLocaleString()
  }

  const parsePrice = (value: string): number => {
    return parseInt(value.replace(/,/g, '')) || 0
  }

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {}

    if (!/^\d{5}$/.test(zipcode)) {
      newErrors.zipcode = 'Please enter a valid 5-digit US ZIP code'
    }

    const min = parsePrice(minPrice)
    const max = parsePrice(maxPrice)

    if (!min || min < 50000) {
      newErrors.minPrice = 'Minimum price must be at least $50,000'
    }
    if (!max || max < 50000) {
      newErrors.maxPrice = 'Maximum price must be at least $50,000'
    }
    if (min && max && min >= max) {
      newErrors.maxPrice = 'Maximum price must be greater than minimum price'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!validate()) return

    setIsSubmitting(true)

    const threadId = uuidv4()
    const min = parsePrice(minPrice)
    const max = parsePrice(maxPrice)

    const title = `ZIP ${zipcode} · $${(min / 1000).toFixed(0)}k–$${(max / 1000).toFixed(0)}k`
    createChat(threadId, title)

    const message = `Analyze short-term rental investment opportunities in ZIP code ${zipcode} for properties priced between $${min.toLocaleString()} and $${max.toLocaleString()}.`

    navigate(`/chat/${threadId}`, {
      state: { initialMessage: message, zipcode, minPrice: min, maxPrice: max },
    })
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-brand-900 to-slate-900 flex flex-col">
      {/* Header */}
      <header className="px-6 py-5 flex items-center gap-3">
        <div className="flex items-center justify-center w-10 h-10 bg-brand-500 rounded-xl shadow-lg">
          <Building2 className="w-5 h-5 text-white" />
        </div>
        <div>
          <h1 className="text-white font-bold text-lg leading-tight">STR Assistant</h1>
          <p className="text-brand-100/60 text-xs">Short-Term Rental Investment Analyzer</p>
        </div>
      </header>

      {/* Main */}
      <main className="flex-1 flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-lg">
          {/* Hero */}
          <div className="text-center mb-10">
            <div className="inline-flex items-center gap-2 bg-brand-500/20 border border-brand-500/30 rounded-full px-4 py-1.5 mb-6">
              <TrendingUp className="w-3.5 h-3.5 text-brand-400" />
              <span className="text-brand-300 text-xs font-medium">AI-Powered Cap Rate Analysis</span>
            </div>
            <h2 className="text-4xl font-bold text-white mb-4 leading-tight">
              Find Your Next<br />
              <span className="text-brand-400">STR Investment</span>
            </h2>
            <p className="text-slate-400 text-base leading-relaxed">
              Enter a ZIP code and price range. Our AI agent searches properties,
              researches rental revenue, and calculates cap rates — automatically.
            </p>
          </div>

          {/* Intake Form */}
          <form
            onSubmit={handleSubmit}
            className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-8 shadow-2xl"
          >
            {/* ZIP Code */}
            <div className="mb-5">
              <label className="flex items-center gap-2 text-slate-300 text-sm font-medium mb-2">
                <MapPin className="w-4 h-4 text-brand-400" />
                ZIP Code
              </label>
              <input
                type="text"
                value={zipcode}
                onChange={e => {
                  const val = e.target.value.replace(/\D/g, '').slice(0, 5)
                  setZipcode(val)
                  if (errors.zipcode) setErrors(prev => ({ ...prev, zipcode: '' }))
                }}
                placeholder="e.g. 78701"
                maxLength={5}
                className={`w-full bg-white/10 border ${
                  errors.zipcode ? 'border-red-400' : 'border-white/20'
                } rounded-xl px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent transition text-lg tracking-widest font-mono`}
              />
              {errors.zipcode && (
                <p className="text-red-400 text-xs mt-1.5 flex items-center gap-1">
                  <Info className="w-3 h-3" /> {errors.zipcode}
                </p>
              )}
            </div>

            {/* Price Range */}
            <div className="grid grid-cols-2 gap-4 mb-6">
              <div>
                <label className="flex items-center gap-2 text-slate-300 text-sm font-medium mb-2">
                  <DollarSign className="w-4 h-4 text-brand-400" />
                  Min Price
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-medium">$</span>
                  <input
                    type="text"
                    value={minPrice}
                    onChange={e => {
                      setMinPrice(formatPrice(e.target.value))
                      if (errors.minPrice) setErrors(prev => ({ ...prev, minPrice: '' }))
                    }}
                    placeholder="200,000"
                    className={`w-full bg-white/10 border ${
                      errors.minPrice ? 'border-red-400' : 'border-white/20'
                    } rounded-xl pl-7 pr-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent transition`}
                  />
                </div>
                {errors.minPrice && (
                  <p className="text-red-400 text-xs mt-1.5">{errors.minPrice}</p>
                )}
              </div>

              <div>
                <label className="flex items-center gap-2 text-slate-300 text-sm font-medium mb-2">
                  <DollarSign className="w-4 h-4 text-brand-400" />
                  Max Price
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-medium">$</span>
                  <input
                    type="text"
                    value={maxPrice}
                    onChange={e => {
                      setMaxPrice(formatPrice(e.target.value))
                      if (errors.maxPrice) setErrors(prev => ({ ...prev, maxPrice: '' }))
                    }}
                    placeholder="600,000"
                    className={`w-full bg-white/10 border ${
                      errors.maxPrice ? 'border-red-400' : 'border-white/20'
                    } rounded-xl pl-7 pr-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent transition`}
                  />
                </div>
                {errors.maxPrice && (
                  <p className="text-red-400 text-xs mt-1.5">{errors.maxPrice}</p>
                )}
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full flex items-center justify-center gap-2 bg-brand-500 hover:bg-brand-600 disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold py-3.5 rounded-xl transition-all duration-200 shadow-lg shadow-brand-500/25 hover:shadow-brand-500/40 active:scale-[0.98]"
            >
              {isSubmitting ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  Starting analysis...
                </>
              ) : (
                <>
                  <Search className="w-4 h-4" />
                  Analyze STR Opportunities
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* How it works */}
          <div className="mt-8 grid grid-cols-3 gap-3">
            {[
              { icon: Search, label: '① Search', desc: 'Find properties on Zillow & Redfin' },
              { icon: TrendingUp, label: '② Research', desc: 'Estimate nightly rate & occupancy' },
              { icon: DollarSign, label: '③ Calculate', desc: 'Cap Rate = NOI / Purchase Price' },
            ].map(({ icon: Icon, label, desc }) => (
              <div key={label} className="bg-white/5 border border-white/10 rounded-xl p-4 text-center">
                <Icon className="w-5 h-5 text-brand-400 mx-auto mb-2" />
                <p className="text-white text-xs font-semibold mb-1">{label}</p>
                <p className="text-slate-500 text-xs leading-snug">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </main>

      <footer className="text-center py-4 text-slate-600 text-xs">
        Powered by deepagents · OpenAI · Tavily
      </footer>
    </div>
  )
}
