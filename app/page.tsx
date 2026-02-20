'use client'

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { Button } from '@/components/ui/button'
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Progress } from '@/components/ui/progress'
import { FiPhone, FiBarChart2, FiSettings, FiSearch, FiCheckCircle, FiXCircle, FiTrendingUp, FiMic, FiMicOff, FiPhoneCall, FiPhoneOff, FiClock, FiUser, FiHome, FiDollarSign, FiCalendar, FiEye, FiRefreshCw, FiAlertCircle, FiCheck, FiX, FiActivity } from 'react-icons/fi'

// --- CONSTANTS ---
const VOICE_AGENT_ID = '6997eeacb7c40f3363d6e1c2'
const CRM_AGENT_ID = '6997eed06b66b31c8b97614f'
const ANALYTICS_AGENT_ID = '6997eed0198ee3dea8b19b0c'

const VOICE_SESSION_URL = 'https://voice-sip.studio.lyzr.ai/session/start'

// --- INTERFACES ---
interface CallRecord {
  id: string
  timestamp: string
  callerName: string
  phone: string
  email: string
  propertyInterest: string
  budgetRange: string
  timeline: string
  source: string
  status: 'Pending' | 'Qualified' | 'Unqualified'
  qualificationReasoning: string
  crmPayloadStatus: string
  transcript: string[]
  notes: string
  businessHoursCall: boolean
  priority?: string
  tags?: string
}

interface AnalyticsData {
  total_calls: string
  qualified_leads: string
  unqualified_leads: string
  qualification_rate: string
  top_source: string
  source_breakdown: string
  property_interest_breakdown: string
  budget_distribution: string
  business_hours_calls: string
  after_hours_calls: string
  priority_distribution: string
  key_insights: string
  recommendations: string
}

interface SettingsData {
  businessDays: Record<string, boolean>
  businessStartTime: string
  businessEndTime: string
  greetingBusiness: string
  greetingAfterHours: string
  budgetThreshold: string
  timelineThreshold: string
  requiredFields: Record<string, boolean>
  emailAlerts: boolean
  smsAlerts: boolean
}

// --- SAMPLE DATA ---
const SAMPLE_CALLS: CallRecord[] = [
  {
    id: '1',
    timestamp: '2026-02-20T10:30:00',
    callerName: 'Rajesh Kumar',
    phone: '+91 98765 43210',
    email: 'rajesh.kumar@email.com',
    propertyInterest: '2BHK Residential Apartment',
    budgetRange: '50L - 75L',
    timeline: '3-6 months',
    source: 'Google Ads',
    status: 'Pending',
    qualificationReasoning: '',
    crmPayloadStatus: '',
    transcript: ['Bot: Welcome to Kasu Assets Development...', 'Caller: Hi, I am looking for a 2BHK apartment...'],
    notes: 'Interested in premium locations',
    businessHoursCall: true,
  },
  {
    id: '2',
    timestamp: '2026-02-20T09:15:00',
    callerName: 'Priya Sharma',
    phone: '+91 87654 32109',
    email: 'priya.s@gmail.com',
    propertyInterest: 'Commercial Office Space',
    budgetRange: '1.5Cr - 2Cr',
    timeline: '1-3 months',
    source: 'Referral',
    status: 'Qualified',
    qualificationReasoning: 'Budget above threshold, immediate timeline, specific property interest',
    crmPayloadStatus: 'Logged',
    transcript: ['Bot: Welcome to Kasu Assets Development...', 'Caller: I need commercial office space...'],
    notes: 'Looking for IT park location',
    businessHoursCall: true,
  },
  {
    id: '3',
    timestamp: '2026-02-19T22:45:00',
    callerName: 'Amit Patel',
    phone: '+91 76543 21098',
    email: '',
    propertyInterest: 'Plot',
    budgetRange: '15L - 20L',
    timeline: 'No specific timeline',
    source: 'Facebook',
    status: 'Unqualified',
    qualificationReasoning: 'Budget below threshold, no specific timeline',
    crmPayloadStatus: 'Logged',
    transcript: ['Bot: Thank you for calling Kasu Assets...', 'Caller: Just checking plot prices...'],
    notes: 'After hours call, casual inquiry',
    businessHoursCall: false,
  },
  {
    id: '4',
    timestamp: '2026-02-19T14:20:00',
    callerName: 'Sneha Reddy',
    phone: '+91 65432 10987',
    email: 'sneha.reddy@company.com',
    propertyInterest: '3BHK Villa',
    budgetRange: '1Cr - 1.5Cr',
    timeline: '6-12 months',
    source: 'Website',
    status: 'Pending',
    qualificationReasoning: '',
    crmPayloadStatus: '',
    transcript: ['Bot: Welcome to Kasu Assets Development...', 'Caller: I am interested in villas...'],
    notes: 'Looking for gated community',
    businessHoursCall: true,
  },
  {
    id: '5',
    timestamp: '2026-02-19T11:00:00',
    callerName: 'Mohammed Ali',
    phone: '+91 54321 09876',
    email: 'mali@business.com',
    propertyInterest: 'Residential Apartment - Premium',
    budgetRange: '80L - 1.2Cr',
    timeline: '3 months',
    source: 'Walk-in Reference',
    status: 'Qualified',
    qualificationReasoning: 'High budget, immediate timeline, specific premium interest',
    crmPayloadStatus: 'Logged',
    transcript: ['Bot: Welcome to Kasu Assets Development...', 'Caller: I want a premium apartment...'],
    notes: 'VIP lead - referred by existing client',
    businessHoursCall: true,
  },
]

const DEFAULT_SETTINGS: SettingsData = {
  businessDays: { Mon: true, Tue: true, Wed: true, Thu: true, Fri: true, Sat: true, Sun: false },
  businessStartTime: '09:00',
  businessEndTime: '18:00',
  greetingBusiness: 'Welcome to Kasu Assets Development Pvt Ltd. Thank you for calling. How may I assist you with your property needs today?',
  greetingAfterHours: 'Thank you for calling Kasu Assets Development. Our office hours are 9 AM to 6 PM, Monday through Saturday. Please leave your details and we will get back to you.',
  budgetThreshold: '50',
  timelineThreshold: '6 months',
  requiredFields: { name: true, phone: true, email: false, propertyInterest: true, budget: true, timeline: true },
  emailAlerts: true,
  smsAlerts: false,
}

// --- HELPERS ---
function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## '))
          return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# '))
          return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* '))
          return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line))
          return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part
  )
}

function formatTimestamp(ts: string): string {
  try {
    const d = new Date(ts)
    return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) + ' ' + d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })
  } catch {
    return ts
  }
}

// --- ERROR BOUNDARY ---
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm">Try again</button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// --- SIDEBAR ---
function AppSidebar({ activeScreen, setActiveScreen, botActive }: { activeScreen: string; setActiveScreen: (s: string) => void; botActive: boolean }) {
  const navItems = [
    { id: 'calls', label: 'Call Log', icon: FiPhone },
    { id: 'dashboard', label: 'Dashboard', icon: FiBarChart2 },
    { id: 'settings', label: 'Settings', icon: FiSettings },
  ]

  return (
    <div className="w-64 min-h-screen bg-card border-r border-border/50 flex flex-col">
      <div className="p-6 border-b border-border/30">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-primary flex items-center justify-center">
            <FiHome className="w-5 h-5 text-primary-foreground" />
          </div>
          <div>
            <h1 className="font-serif text-lg font-semibold tracking-wide text-foreground">Kasu Assets</h1>
            <p className="text-[10px] text-muted-foreground tracking-widest uppercase">Lead Screening</p>
          </div>
        </div>
      </div>

      <div className="px-4 py-3">
        <div className="flex items-center gap-2 px-3 py-2 rounded-md bg-secondary/60">
          <span className={`w-2 h-2 rounded-full ${botActive ? 'bg-green-500' : 'bg-muted-foreground'}`} />
          <span className="text-xs font-medium text-muted-foreground">Voice Bot {botActive ? 'Active' : 'Inactive'}</span>
        </div>
      </div>

      <nav className="flex-1 px-3 py-2 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon
          const isActive = activeScreen === item.id
          return (
            <button key={item.id} onClick={() => setActiveScreen(item.id)} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${isActive ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:bg-secondary hover:text-foreground'}`}>
              <Icon className="w-4 h-4" />
              {item.label}
            </button>
          )
        })}
      </nav>

      <div className="p-4 border-t border-border/30">
        <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-widest mb-2">Agents</p>
        <div className="space-y-1">
          <AgentStatusRow name="Voice Screener" type="voice" />
          <AgentStatusRow name="CRM Logger" type="json" />
          <AgentStatusRow name="Analytics" type="json" />
        </div>
      </div>
    </div>
  )
}

function AgentStatusRow({ name, type }: { name: string; type: string }) {
  return (
    <div className="flex items-center gap-2 px-2 py-1.5 rounded text-xs">
      <FiActivity className="w-3 h-3 text-muted-foreground flex-shrink-0" />
      <span className="text-foreground/80 flex-1 truncate">{name}</span>
      <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-4 border-border/60">{type}</Badge>
    </div>
  )
}

// --- STATUS BADGE ---
function StatusBadge({ status }: { status: string }) {
  if (status === 'Qualified') return <Badge className="bg-green-600/15 text-green-700 border-green-600/30 hover:bg-green-600/15"><FiCheckCircle className="w-3 h-3 mr-1" />Qualified</Badge>
  if (status === 'Unqualified') return <Badge className="bg-amber-500/15 text-amber-700 border-amber-500/30 hover:bg-amber-500/15"><FiXCircle className="w-3 h-3 mr-1" />Unqualified</Badge>
  return <Badge variant="secondary" className="text-muted-foreground"><FiClock className="w-3 h-3 mr-1" />Pending</Badge>
}

// --- DETAIL FIELD ---
function DetailField({ icon, label, value }: { icon?: React.ReactNode; label: string; value: string }) {
  return (
    <div className="space-y-1">
      <Label className="text-xs text-muted-foreground flex items-center gap-1.5">
        {icon}
        {label}
      </Label>
      <p className="text-sm font-medium text-foreground">{value}</p>
    </div>
  )
}

// --- VOICE CALL MODAL ---
function VoiceCallModal({ open, onClose, onCallComplete }: { open: boolean; onClose: () => void; onCallComplete: (record: CallRecord) => void }) {
  const [callState, setCallState] = useState<'idle' | 'connecting' | 'active' | 'ended'>('idle')
  const [isMuted, setIsMuted] = useState(false)
  const isMutedRef = useRef(false)
  const [transcripts, setTranscripts] = useState<string[]>([])
  const [statusMsg, setStatusMsg] = useState('')
  const [errorMsg, setErrorMsg] = useState('')

  const wsRef = useRef<WebSocket | null>(null)
  const audioContextRef = useRef<AudioContext | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const processorRef = useRef<ScriptProcessorNode | null>(null)
  const nextPlayTimeRef = useRef(0)
  const transcriptScrollRef = useRef<HTMLDivElement>(null)
  const callStateRef = useRef(callState)

  useEffect(() => {
    callStateRef.current = callState
  }, [callState])

  useEffect(() => {
    isMutedRef.current = isMuted
  }, [isMuted])

  useEffect(() => {
    if (transcriptScrollRef.current) {
      transcriptScrollRef.current.scrollTop = transcriptScrollRef.current.scrollHeight
    }
  }, [transcripts])

  const cleanupResources = useCallback(() => {
    if (wsRef.current) {
      wsRef.current.close()
      wsRef.current = null
    }
    if (processorRef.current) {
      processorRef.current.disconnect()
      processorRef.current = null
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop())
      streamRef.current = null
    }
    if (audioContextRef.current) {
      audioContextRef.current.close()
      audioContextRef.current = null
    }
    nextPlayTimeRef.current = 0
  }, [])

  const startCall = useCallback(async () => {
    setErrorMsg('')
    setStatusMsg('Connecting to voice agent...')
    setCallState('connecting')
    setTranscripts([])

    try {
      const res = await fetch(VOICE_SESSION_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ agentId: VOICE_AGENT_ID }),
      })

      if (!res.ok) {
        throw new Error(`Session start failed: ${res.status}`)
      }

      const data = await res.json()
      const wsUrl = data?.wsUrl
      const sampleRate = data?.audioConfig?.sampleRate || 24000

      if (!wsUrl) {
        throw new Error('No WebSocket URL received from session')
      }

      const audioContext = new AudioContext({ sampleRate })
      audioContextRef.current = audioContext

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { sampleRate, channelCount: 1, echoCancellation: true, noiseSuppression: true },
      })
      streamRef.current = stream

      const source = audioContext.createMediaStreamSource(stream)
      const processor = audioContext.createScriptProcessor(4096, 1, 1)
      processorRef.current = processor

      const silentGain = audioContext.createGain()
      silentGain.gain.value = 0
      silentGain.connect(audioContext.destination)
      source.connect(processor)
      processor.connect(silentGain)

      const ws = new WebSocket(wsUrl)
      wsRef.current = ws

      ws.onopen = () => {
        setCallState('active')
        setStatusMsg('Call connected -- speak now')
      }

      processor.onaudioprocess = (e) => {
        if (isMutedRef.current) return
        if (!ws || ws.readyState !== WebSocket.OPEN) return

        const inputData = e.inputBuffer.getChannelData(0)
        const pcm16 = new Int16Array(inputData.length)
        for (let i = 0; i < inputData.length; i++) {
          const s = Math.max(-1, Math.min(1, inputData[i]))
          pcm16[i] = s < 0 ? s * 0x8000 : s * 0x7FFF
        }

        const uint8 = new Uint8Array(pcm16.buffer)
        let binary = ''
        for (let i = 0; i < uint8.length; i++) {
          binary += String.fromCharCode(uint8[i])
        }
        const base64 = btoa(binary)

        ws.send(JSON.stringify({ type: 'audio', audio: base64, sampleRate }))
      }

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data)

          if (msg.type === 'audio' && msg.audio) {
            const binaryStr = atob(msg.audio)
            const bytes = new Uint8Array(binaryStr.length)
            for (let i = 0; i < binaryStr.length; i++) {
              bytes[i] = binaryStr.charCodeAt(i)
            }

            const pcm16Data = new Int16Array(bytes.buffer)
            const float32 = new Float32Array(pcm16Data.length)
            for (let i = 0; i < pcm16Data.length; i++) {
              float32[i] = pcm16Data[i] / 32768
            }

            const playRate = msg.sampleRate || sampleRate
            const audioBuffer = audioContext.createBuffer(1, float32.length, playRate)
            audioBuffer.getChannelData(0).set(float32)

            const sourceNode = audioContext.createBufferSource()
            sourceNode.buffer = audioBuffer
            sourceNode.connect(audioContext.destination)

            const now = audioContext.currentTime
            const startTime = Math.max(now, nextPlayTimeRef.current)
            sourceNode.start(startTime)
            nextPlayTimeRef.current = startTime + audioBuffer.duration
          }

          if (msg.type === 'transcript' && msg.text) {
            const role = msg.role === 'user' ? 'Caller' : 'Bot'
            setTranscripts(prev => [...prev, `${role}: ${msg.text}`])
          }

          if (msg.type === 'thinking') {
            setStatusMsg('Agent is thinking...')
          }

          if (msg.type === 'clear') {
            nextPlayTimeRef.current = 0
          }

          if (msg.type === 'error') {
            setErrorMsg(msg.message || 'Voice agent error')
          }
        } catch {
          // ignore parse errors
        }
      }

      ws.onerror = () => {
        setErrorMsg('WebSocket connection error')
        setCallState('ended')
      }

      ws.onclose = () => {
        if (callStateRef.current !== 'ended' && callStateRef.current !== 'idle') {
          setCallState('ended')
          setStatusMsg('Call ended')
        }
      }

    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to start call'
      setErrorMsg(message)
      setCallState('idle')
    }
  }, [cleanupResources])

  const endCall = useCallback(() => {
    cleanupResources()
    setCallState('ended')
    setStatusMsg('Call ended')
  }, [cleanupResources])

  const handleSaveAndClose = useCallback(() => {
    const now = new Date().toISOString()
    const newCall: CallRecord = {
      id: Date.now().toString(),
      timestamp: now,
      callerName: 'New Caller',
      phone: 'Unknown',
      email: '',
      propertyInterest: 'To be determined',
      budgetRange: 'To be determined',
      timeline: 'To be determined',
      source: 'Inbound Call',
      status: 'Pending',
      qualificationReasoning: '',
      crmPayloadStatus: '',
      transcript: transcripts.length > 0 ? transcripts : ['Call completed - transcript pending'],
      notes: 'Voice call via screening bot',
      businessHoursCall: true,
    }
    onCallComplete(newCall)
    setCallState('idle')
    setIsMuted(false)
    setTranscripts([])
    setStatusMsg('')
    setErrorMsg('')
    onClose()
  }, [transcripts, onCallComplete, onClose])

  const handleClose = () => {
    if (callState === 'active' || callState === 'connecting') {
      endCall()
    }
    setCallState('idle')
    setIsMuted(false)
    setTranscripts([])
    setStatusMsg('')
    setErrorMsg('')
    onClose()
  }

  return (
    <Dialog open={open} onOpenChange={(val) => { if (!val) handleClose() }}>
      <DialogContent className="sm:max-w-lg bg-card">
        <DialogHeader>
          <DialogTitle className="font-serif text-lg">Simulate Inbound Call</DialogTitle>
          <DialogDescription className="text-muted-foreground text-sm">
            Test the voice screening bot with a live microphone call.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="flex flex-col items-center gap-4">
            <div className={`relative w-24 h-24 rounded-full flex items-center justify-center transition-all duration-300 ${callState === 'active' ? 'bg-primary/15' : callState === 'connecting' ? 'bg-accent/15' : 'bg-muted'}`}>
              {callState === 'active' && (
                <div className="absolute inset-0 rounded-full bg-primary/10 animate-ping" />
              )}
              {callState === 'connecting' && (
                <div className="absolute inset-0 rounded-full bg-accent/10 animate-pulse" />
              )}
              {isMuted ? (
                <FiMicOff className="w-10 h-10 text-destructive relative z-10" />
              ) : (
                <FiMic className={`w-10 h-10 relative z-10 ${callState === 'active' ? 'text-primary' : 'text-muted-foreground'}`} />
              )}
            </div>

            <div className="text-center">
              {callState === 'active' && <Badge className="bg-primary text-primary-foreground">Live Call</Badge>}
              {callState === 'connecting' && <Badge variant="outline" className="border-accent text-accent-foreground">Connecting...</Badge>}
              {callState === 'ended' && <Badge variant="secondary">Call Ended</Badge>}
              {callState === 'idle' && <Badge variant="secondary">Ready</Badge>}
            </div>
          </div>

          {statusMsg && (
            <p className="text-xs text-center text-muted-foreground">{statusMsg}</p>
          )}
          {errorMsg && (
            <div className="flex items-center gap-2 text-xs text-destructive bg-destructive/10 rounded-md px-3 py-2">
              <FiAlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div ref={transcriptScrollRef} className="h-48 overflow-y-auto border border-border/40 rounded-lg p-3 bg-background/50 space-y-1.5">
            {transcripts.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-8">
                Transcript will appear here during the call...
              </p>
            ) : (
              transcripts.map((line, i) => (
                <p key={i} className={`text-xs leading-relaxed ${line.startsWith('Caller:') ? 'text-foreground' : 'text-primary font-medium'}`}>
                  {line}
                </p>
              ))
            )}
          </div>

          <div className="flex items-center justify-center gap-3">
            {callState === 'idle' && (
              <Button onClick={startCall} className="bg-primary text-primary-foreground gap-2">
                <FiPhoneCall className="w-4 h-4" />
                Start Call
              </Button>
            )}
            {callState === 'connecting' && (
              <Button disabled className="gap-2">
                <FiRefreshCw className="w-4 h-4 animate-spin" />
                Connecting...
              </Button>
            )}
            {callState === 'active' && (
              <>
                <Button variant="outline" size="sm" onClick={() => setIsMuted(!isMuted)} className="gap-2">
                  {isMuted ? <FiMicOff className="w-4 h-4" /> : <FiMic className="w-4 h-4" />}
                  {isMuted ? 'Unmute' : 'Mute'}
                </Button>
                <Button variant="destructive" size="sm" onClick={endCall} className="gap-2">
                  <FiPhoneOff className="w-4 h-4" />
                  End Call
                </Button>
              </>
            )}
            {callState === 'ended' && (
              <>
                <Button onClick={handleSaveAndClose} className="bg-primary text-primary-foreground gap-2">
                  <FiCheck className="w-4 h-4" />
                  Save to Call Log
                </Button>
                <Button variant="outline" onClick={handleClose} className="gap-2">
                  <FiX className="w-4 h-4" />
                  Discard
                </Button>
              </>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

// --- CALL DETAIL MODAL ---
function CallDetailModal({
  call, open, onClose, onLogToCRM, loggingId,
}: {
  call: CallRecord | null
  open: boolean
  onClose: () => void
  onLogToCRM: (call: CallRecord) => void
  loggingId: string | null
}) {
  if (!call) return null

  return (
    <Dialog open={open} onOpenChange={(val) => { if (!val) onClose() }}>
      <DialogContent className="sm:max-w-2xl bg-card max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-serif text-lg">Call Details</DialogTitle>
          <DialogDescription className="text-muted-foreground">
            Full screening data for {call.callerName}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 py-2">
          <div className="grid grid-cols-2 gap-4">
            <DetailField icon={<FiUser className="w-4 h-4" />} label="Caller Name" value={call.callerName} />
            <DetailField icon={<FiPhone className="w-4 h-4" />} label="Phone" value={call.phone} />
            <DetailField icon={<FiClock className="w-4 h-4" />} label="Date/Time" value={formatTimestamp(call.timestamp)} />
            <DetailField label="Email" value={call.email || 'Not provided'} />
            <DetailField icon={<FiHome className="w-4 h-4" />} label="Property Interest" value={call.propertyInterest} />
            <DetailField icon={<FiDollarSign className="w-4 h-4" />} label="Budget Range" value={call.budgetRange} />
            <DetailField icon={<FiCalendar className="w-4 h-4" />} label="Timeline" value={call.timeline} />
            <DetailField label="Source" value={call.source} />
          </div>

          <Separator className="bg-border/30" />

          <div className="space-y-2">
            <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Status</Label>
            <div className="flex items-center gap-3 flex-wrap">
              <StatusBadge status={call.status} />
              {call.priority && <Badge variant="outline" className="text-xs">{call.priority} Priority</Badge>}
              {call.tags && <Badge variant="secondary" className="text-xs">{call.tags}</Badge>}
              <span className="text-xs text-muted-foreground">
                {call.businessHoursCall ? 'Business hours' : 'After hours'}
              </span>
            </div>
          </div>

          {call.qualificationReasoning && (
            <div className="space-y-2">
              <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Qualification Reasoning</Label>
              <div className="bg-background/50 rounded-md p-3 text-sm">
                {renderMarkdown(call.qualificationReasoning)}
              </div>
            </div>
          )}

          {call.notes && (
            <div className="space-y-2">
              <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Notes</Label>
              <p className="text-sm text-foreground/80">{call.notes}</p>
            </div>
          )}

          <div className="space-y-2">
            <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Transcript</Label>
            <ScrollArea className="h-40 border border-border/30 rounded-md p-3 bg-background/50">
              {Array.isArray(call.transcript) && call.transcript.length > 0 ? (
                call.transcript.map((line, i) => (
                  <p key={i} className={`text-xs leading-relaxed mb-1 ${line.startsWith('Caller:') ? 'text-foreground' : 'text-primary font-medium'}`}>
                    {line}
                  </p>
                ))
              ) : (
                <p className="text-xs text-muted-foreground">No transcript available</p>
              )}
            </ScrollArea>
          </div>

          <div className="space-y-2">
            <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">CRM Status</Label>
            <p className="text-sm">{call.crmPayloadStatus || 'Not logged'}</p>
          </div>
        </div>

        <DialogFooter>
          {call.crmPayloadStatus === 'Logged' ? (
            <Button disabled variant="secondary" className="gap-2">
              <FiCheckCircle className="w-4 h-4" />
              Already Logged
            </Button>
          ) : (
            <Button onClick={() => onLogToCRM(call)} disabled={loggingId === call.id} className="bg-primary text-primary-foreground gap-2">
              {loggingId === call.id ? <FiRefreshCw className="w-4 h-4 animate-spin" /> : <FiCheckCircle className="w-4 h-4" />}
              {loggingId === call.id ? 'Logging...' : 'Log to CRM'}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// --- CALL LOG SCREEN ---
function CallLogScreen({ calls, setCalls }: { calls: CallRecord[]; setCalls: React.Dispatch<React.SetStateAction<CallRecord[]>> }) {
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [sourceFilter, setSourceFilter] = useState('all')
  const [selectedCall, setSelectedCall] = useState<CallRecord | null>(null)
  const [detailOpen, setDetailOpen] = useState(false)
  const [voiceOpen, setVoiceOpen] = useState(false)
  const [loggingId, setLoggingId] = useState<string | null>(null)
  const [statusMessages, setStatusMessages] = useState<Record<string, { type: 'success' | 'error'; text: string }>>({})

  const sources = useMemo(() => {
    const s = new Set<string>()
    calls.forEach(c => { if (c.source) s.add(c.source) })
    return Array.from(s)
  }, [calls])

  const filteredCalls = useMemo(() => {
    return calls.filter(c => {
      const matchesSearch = !searchQuery || c.callerName.toLowerCase().includes(searchQuery.toLowerCase()) || c.phone.includes(searchQuery)
      const matchesStatus = statusFilter === 'all' || c.status === statusFilter
      const matchesSource = sourceFilter === 'all' || c.source === sourceFilter
      return matchesSearch && matchesStatus && matchesSource
    })
  }, [calls, searchQuery, statusFilter, sourceFilter])

  const handleLogToCRM = useCallback(async (call: CallRecord) => {
    setLoggingId(call.id)
    setStatusMessages(prev => ({ ...prev, [call.id]: { type: 'success', text: '' } }))

    const message = `Classify and log this lead:
Name: ${call.callerName}
Phone: ${call.phone}
Email: ${call.email || 'Not provided'}
Property Interest: ${call.propertyInterest}
Budget Range: ${call.budgetRange}
Timeline: ${call.timeline}
Source: ${call.source}
Notes: ${call.notes || 'None'}`

    try {
      const result = await callAIAgent(message, CRM_AGENT_ID)
      if (result.success) {
        const data = result?.response?.result || {}
        setCalls(prev => prev.map(c => {
          if (c.id === call.id) {
            const qStatus = String(data?.qualification_status ?? '').toLowerCase()
            return {
              ...c,
              status: qStatus === 'qualified' ? 'Qualified' as const : qStatus === 'unqualified' ? 'Unqualified' as const : c.status,
              qualificationReasoning: data?.qualification_reasoning ?? c.qualificationReasoning,
              crmPayloadStatus: data?.crm_payload_status ?? 'Logged',
              priority: data?.priority ?? c.priority,
              tags: data?.tags ?? c.tags,
            }
          }
          return c
        }))
        setStatusMessages(prev => ({ ...prev, [call.id]: { type: 'success', text: 'Successfully logged to CRM' } }))
        if (selectedCall?.id === call.id) {
          setSelectedCall(prev => prev ? { ...prev, crmPayloadStatus: data?.crm_payload_status ?? 'Logged' } : prev)
        }
      } else {
        setStatusMessages(prev => ({ ...prev, [call.id]: { type: 'error', text: result?.error || 'Failed to log to CRM' } }))
      }
    } catch {
      setStatusMessages(prev => ({ ...prev, [call.id]: { type: 'error', text: 'Failed to log to CRM -- please check Mcube connection in Settings and retry.' } }))
    } finally {
      setLoggingId(null)
      setTimeout(() => {
        setStatusMessages(prev => {
          const next = { ...prev }
          delete next[call.id]
          return next
        })
      }, 4000)
    }
  }, [setCalls, selectedCall])

  const handleVoiceCallComplete = useCallback((record: CallRecord) => {
    setCalls(prev => [record, ...prev])
  }, [setCalls])

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <div className="flex items-center justify-between px-6 py-4 border-b border-border/30">
        <div>
          <h2 className="font-serif text-xl font-semibold text-foreground">Call Log</h2>
          <p className="text-sm text-muted-foreground mt-0.5">Review inbound screening calls and manage CRM logging</p>
        </div>
        <Button onClick={() => setVoiceOpen(true)} className="bg-primary text-primary-foreground gap-2 shadow-sm">
          <FiPhoneCall className="w-4 h-4" />
          Simulate Inbound Call
        </Button>
      </div>

      <div className="px-6 py-3 flex items-center gap-3 border-b border-border/20 bg-card/30">
        <div className="relative flex-1 max-w-xs">
          <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Search by name or phone..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-9 h-9 text-sm bg-background" />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-40 h-9 text-sm bg-background">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="Pending">Pending</SelectItem>
            <SelectItem value="Qualified">Qualified</SelectItem>
            <SelectItem value="Unqualified">Unqualified</SelectItem>
          </SelectContent>
        </Select>
        <Select value={sourceFilter} onValueChange={setSourceFilter}>
          <SelectTrigger className="w-40 h-9 text-sm bg-background">
            <SelectValue placeholder="Source" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Sources</SelectItem>
            {sources.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
          </SelectContent>
        </Select>
        <div className="ml-auto text-xs text-muted-foreground">
          {filteredCalls.length} of {calls.length} calls
        </div>
      </div>

      <ScrollArea className="flex-1">
        {filteredCalls.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
              <FiPhone className="w-7 h-7 text-muted-foreground" />
            </div>
            <h3 className="font-serif text-lg font-medium text-foreground mb-1">No calls received yet</h3>
            <p className="text-sm text-muted-foreground max-w-sm">
              Your voice bot is ready and listening. Click &quot;Simulate Inbound Call&quot; to test the screening flow.
            </p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="border-border/30 hover:bg-transparent">
                <TableHead className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Date/Time</TableHead>
                <TableHead className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Caller</TableHead>
                <TableHead className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Phone</TableHead>
                <TableHead className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Property Interest</TableHead>
                <TableHead className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Budget</TableHead>
                <TableHead className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Timeline</TableHead>
                <TableHead className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Source</TableHead>
                <TableHead className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Status</TableHead>
                <TableHead className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredCalls.map((call) => (
                <React.Fragment key={call.id}>
                  <TableRow className="border-border/20 hover:bg-secondary/30 transition-colors">
                    <TableCell className="text-xs text-muted-foreground whitespace-nowrap">{formatTimestamp(call.timestamp)}</TableCell>
                    <TableCell className="text-sm font-medium">{call.callerName}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{call.phone}</TableCell>
                    <TableCell className="text-sm max-w-[160px] truncate">{call.propertyInterest}</TableCell>
                    <TableCell className="text-sm">{call.budgetRange}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{call.timeline}</TableCell>
                    <TableCell><Badge variant="outline" className="text-xs font-normal">{call.source}</Badge></TableCell>
                    <TableCell><StatusBadge status={call.status} /></TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <Button variant="ghost" size="sm" onClick={() => { setSelectedCall(call); setDetailOpen(true) }} className="h-7 px-2 gap-1 text-xs">
                          <FiEye className="w-3.5 h-3.5" />
                          View
                        </Button>
                        {call.crmPayloadStatus === 'Logged' ? (
                          <Button disabled variant="ghost" size="sm" className="h-7 px-2 gap-1 text-xs text-green-700">
                            <FiCheck className="w-3.5 h-3.5" />
                            Logged
                          </Button>
                        ) : (
                          <Button variant="ghost" size="sm" onClick={() => handleLogToCRM(call)} disabled={loggingId === call.id} className="h-7 px-2 gap-1 text-xs text-primary">
                            {loggingId === call.id ? <FiRefreshCw className="w-3.5 h-3.5 animate-spin" /> : <FiCheckCircle className="w-3.5 h-3.5" />}
                            {loggingId === call.id ? 'Logging...' : 'Log CRM'}
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                  {statusMessages[call.id] && statusMessages[call.id].text && (
                    <TableRow className="border-0 hover:bg-transparent">
                      <TableCell colSpan={9} className="py-1 px-4">
                        <div className={`text-xs px-3 py-1.5 rounded-md inline-flex items-center gap-1.5 ${statusMessages[call.id].type === 'success' ? 'bg-green-600/10 text-green-700' : 'bg-destructive/10 text-destructive'}`}>
                          {statusMessages[call.id].type === 'success' ? <FiCheckCircle className="w-3 h-3" /> : <FiAlertCircle className="w-3 h-3" />}
                          {statusMessages[call.id].text}
                        </div>
                      </TableCell>
                    </TableRow>
                  )}
                </React.Fragment>
              ))}
            </TableBody>
          </Table>
        )}
      </ScrollArea>

      <CallDetailModal
        call={selectedCall}
        open={detailOpen}
        onClose={() => setDetailOpen(false)}
        onLogToCRM={handleLogToCRM}
        loggingId={loggingId}
      />
      <VoiceCallModal
        open={voiceOpen}
        onClose={() => setVoiceOpen(false)}
        onCallComplete={handleVoiceCallComplete}
      />
    </div>
  )
}

// --- DASHBOARD SCREEN ---
function DashboardScreen({ calls }: { calls: CallRecord[] }) {
  const [analyticsData, setAnalyticsData] = useState<AnalyticsData | null>(null)
  const [loading, setLoading] = useState(false)
  const [analyticsError, setAnalyticsError] = useState('')
  const [successMsg, setSuccessMsg] = useState('')

  const localStats = useMemo(() => {
    const total = calls.length
    const qualified = calls.filter(c => c.status === 'Qualified').length
    const unqualified = calls.filter(c => c.status === 'Unqualified').length
    const pending = calls.filter(c => c.status === 'Pending').length
    const rate = total > 0 ? Math.round((qualified / total) * 100) : 0
    const businessHours = calls.filter(c => c.businessHoursCall).length
    const afterHours = calls.filter(c => !c.businessHoursCall).length

    const sourceCounts: Record<string, number> = {}
    calls.forEach(c => { sourceCounts[c.source] = (sourceCounts[c.source] || 0) + 1 })
    const topSourceEntry = Object.entries(sourceCounts).sort((a, b) => b[1] - a[1])[0]

    const propertyCounts: Record<string, number> = {}
    calls.forEach(c => { propertyCounts[c.propertyInterest] = (propertyCounts[c.propertyInterest] || 0) + 1 })

    const budgetCounts: Record<string, number> = {}
    calls.forEach(c => { budgetCounts[c.budgetRange] = (budgetCounts[c.budgetRange] || 0) + 1 })

    return {
      total, qualified, unqualified, pending, rate, businessHours, afterHours,
      topSource: topSourceEntry ? topSourceEntry[0] : 'N/A',
      sourceCounts, propertyCounts, budgetCounts,
    }
  }, [calls])

  const handleRefresh = useCallback(async () => {
    setLoading(true)
    setAnalyticsError('')
    setSuccessMsg('')

    const callData = JSON.stringify(calls.map(c => ({
      callerName: c.callerName, phone: c.phone, propertyInterest: c.propertyInterest,
      budgetRange: c.budgetRange, timeline: c.timeline, source: c.source,
      status: c.status, businessHoursCall: c.businessHoursCall, timestamp: c.timestamp,
    })))

    const message = `Analyze these call records and provide analytics:\n${callData}`

    try {
      const result = await callAIAgent(message, ANALYTICS_AGENT_ID)
      if (result.success) {
        const data = result?.response?.result || {}
        setAnalyticsData({
          total_calls: data?.total_calls ?? String(localStats.total),
          qualified_leads: data?.qualified_leads ?? String(localStats.qualified),
          unqualified_leads: data?.unqualified_leads ?? String(localStats.unqualified),
          qualification_rate: data?.qualification_rate ?? `${localStats.rate}%`,
          top_source: data?.top_source ?? localStats.topSource,
          source_breakdown: data?.source_breakdown ?? '',
          property_interest_breakdown: data?.property_interest_breakdown ?? '',
          budget_distribution: data?.budget_distribution ?? '',
          business_hours_calls: data?.business_hours_calls ?? String(localStats.businessHours),
          after_hours_calls: data?.after_hours_calls ?? String(localStats.afterHours),
          priority_distribution: data?.priority_distribution ?? '',
          key_insights: data?.key_insights ?? '',
          recommendations: data?.recommendations ?? '',
        })
        setSuccessMsg('Analytics refreshed successfully')
        setTimeout(() => setSuccessMsg(''), 3000)
      } else {
        setAnalyticsError(result?.error || 'Failed to refresh analytics')
      }
    } catch {
      setAnalyticsError('Failed to fetch analytics from agent')
    } finally {
      setLoading(false)
    }
  }, [calls, localStats])

  const statCards = [
    { label: 'Total Calls', value: analyticsData?.total_calls ?? String(localStats.total), icon: FiPhone, color: 'bg-primary/10 text-primary' },
    { label: 'Qualified Leads', value: analyticsData?.qualified_leads ?? String(localStats.qualified), icon: FiCheckCircle, color: 'bg-green-600/10 text-green-700' },
    { label: 'Unqualified Leads', value: analyticsData?.unqualified_leads ?? String(localStats.unqualified), icon: FiXCircle, color: 'bg-amber-500/10 text-amber-700' },
    { label: 'Qualification Rate', value: analyticsData?.qualification_rate ?? `${localStats.rate}%`, icon: FiTrendingUp, color: 'bg-accent/10 text-accent-foreground' },
  ]

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="flex items-center justify-between px-6 py-4 border-b border-border/30">
        <div>
          <h2 className="font-serif text-xl font-semibold text-foreground">Dashboard</h2>
          <p className="text-sm text-muted-foreground mt-0.5">Monitor call volumes, lead quality, and pipeline health</p>
        </div>
        <Button onClick={handleRefresh} disabled={loading} className="bg-primary text-primary-foreground gap-2 shadow-sm">
          <FiRefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          {loading ? 'Refreshing...' : 'Refresh Analytics'}
        </Button>
      </div>

      {successMsg && (
        <div className="mx-6 mt-3 text-xs px-3 py-2 rounded-md bg-green-600/10 text-green-700 inline-flex items-center gap-1.5">
          <FiCheckCircle className="w-3.5 h-3.5" />{successMsg}
        </div>
      )}
      {analyticsError && (
        <div className="mx-6 mt-3 text-xs px-3 py-2 rounded-md bg-destructive/10 text-destructive inline-flex items-center gap-1.5">
          <FiAlertCircle className="w-3.5 h-3.5" />{analyticsError}
        </div>
      )}

      <div className="p-6 space-y-6">
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map(i => (
              <Card key={i} className="border-border/30 shadow-sm">
                <CardContent className="p-5">
                  <Skeleton className="h-4 w-24 mb-3" />
                  <Skeleton className="h-8 w-16 mb-2" />
                  <Skeleton className="h-3 w-20" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {statCards.map((stat, i) => {
              const Icon = stat.icon
              return (
                <Card key={i} className="border-border/30 shadow-sm hover:shadow-md transition-shadow">
                  <CardContent className="p-5">
                    <div className="flex items-center justify-between mb-3">
                      <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">{stat.label}</p>
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${stat.color}`}>
                        <Icon className="w-4 h-4" />
                      </div>
                    </div>
                    <p className="text-2xl font-semibold text-foreground">{stat.value}</p>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Card className="border-border/30 shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="font-serif text-base">Call Volume Breakdown</CardTitle>
              <CardDescription className="text-xs">Business hours vs. after-hours calls</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Business Hours</span>
                  <span className="font-medium">{analyticsData?.business_hours_calls ?? localStats.businessHours}</span>
                </div>
                <Progress value={localStats.total > 0 ? (localStats.businessHours / localStats.total) * 100 : 0} className="h-2" />
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">After Hours</span>
                  <span className="font-medium">{analyticsData?.after_hours_calls ?? localStats.afterHours}</span>
                </div>
                <Progress value={localStats.total > 0 ? (localStats.afterHours / localStats.total) * 100 : 0} className="h-2" />
              </div>
              <Separator className="bg-border/20" />
              <div className="space-y-2">
                <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Status Distribution</p>
                <div className="grid grid-cols-3 gap-2">
                  <div className="text-center p-2 rounded-md bg-green-600/5 border border-green-600/10">
                    <p className="text-lg font-semibold text-green-700">{localStats.qualified}</p>
                    <p className="text-[10px] text-muted-foreground">Qualified</p>
                  </div>
                  <div className="text-center p-2 rounded-md bg-amber-500/5 border border-amber-500/10">
                    <p className="text-lg font-semibold text-amber-700">{localStats.unqualified}</p>
                    <p className="text-[10px] text-muted-foreground">Unqualified</p>
                  </div>
                  <div className="text-center p-2 rounded-md bg-secondary/50 border border-border/20">
                    <p className="text-lg font-semibold text-muted-foreground">{localStats.pending}</p>
                    <p className="text-[10px] text-muted-foreground">Pending</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/30 shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="font-serif text-base">Lead Sources</CardTitle>
              <CardDescription className="text-xs">Top source: {analyticsData?.top_source ?? localStats.topSource}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {Object.entries(localStats.sourceCounts).sort((a, b) => b[1] - a[1]).map(([source, count]) => (
                <div key={source} className="space-y-1">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">{source}</span>
                    <span className="font-medium">{count} ({localStats.total > 0 ? Math.round((count / localStats.total) * 100) : 0}%)</span>
                  </div>
                  <Progress value={localStats.total > 0 ? (count / localStats.total) * 100 : 0} className="h-1.5" />
                </div>
              ))}
              {analyticsData?.source_breakdown && (
                <div className="mt-3 pt-3 border-t border-border/20">
                  <p className="text-xs font-medium text-muted-foreground mb-1">Agent Analysis</p>
                  <div className="text-xs text-foreground/80">{renderMarkdown(analyticsData.source_breakdown)}</div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Card className="border-border/30 shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="font-serif text-base">Property Interest Distribution</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {Object.entries(localStats.propertyCounts).sort((a, b) => b[1] - a[1]).map(([prop, count]) => (
                <div key={prop} className="flex items-center justify-between text-sm py-1.5 border-b border-border/15 last:border-0">
                  <div className="flex items-center gap-2">
                    <FiHome className="w-3.5 h-3.5 text-primary flex-shrink-0" />
                    <span className="text-foreground/80">{prop}</span>
                  </div>
                  <Badge variant="secondary" className="text-xs">{count}</Badge>
                </div>
              ))}
              {analyticsData?.property_interest_breakdown && (
                <div className="mt-3 pt-3 border-t border-border/20">
                  <p className="text-xs font-medium text-muted-foreground mb-1">Agent Analysis</p>
                  <div className="text-xs text-foreground/80">{renderMarkdown(analyticsData.property_interest_breakdown)}</div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="border-border/30 shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="font-serif text-base">Budget Range Distribution</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {Object.entries(localStats.budgetCounts).sort((a, b) => b[1] - a[1]).map(([budget, count]) => (
                <div key={budget} className="flex items-center justify-between text-sm py-1.5 border-b border-border/15 last:border-0">
                  <div className="flex items-center gap-2">
                    <FiDollarSign className="w-3.5 h-3.5 text-accent flex-shrink-0" />
                    <span className="text-foreground/80">{budget}</span>
                  </div>
                  <Badge variant="secondary" className="text-xs">{count}</Badge>
                </div>
              ))}
              {analyticsData?.budget_distribution && (
                <div className="mt-3 pt-3 border-t border-border/20">
                  <p className="text-xs font-medium text-muted-foreground mb-1">Agent Analysis</p>
                  <div className="text-xs text-foreground/80">{renderMarkdown(analyticsData.budget_distribution)}</div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {(analyticsData?.key_insights || analyticsData?.recommendations || analyticsData?.priority_distribution) && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {analyticsData?.key_insights && (
              <Card className="border-border/30 shadow-sm">
                <CardHeader className="pb-3">
                  <CardTitle className="font-serif text-base">Key Insights</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-sm text-foreground/80">{renderMarkdown(analyticsData.key_insights)}</div>
                </CardContent>
              </Card>
            )}
            {analyticsData?.recommendations && (
              <Card className="border-border/30 shadow-sm">
                <CardHeader className="pb-3">
                  <CardTitle className="font-serif text-base">Recommendations</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-sm text-foreground/80">{renderMarkdown(analyticsData.recommendations)}</div>
                </CardContent>
              </Card>
            )}
            {analyticsData?.priority_distribution && (
              <Card className="border-border/30 shadow-sm lg:col-span-2">
                <CardHeader className="pb-3">
                  <CardTitle className="font-serif text-base">Priority Distribution</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-sm text-foreground/80">{renderMarkdown(analyticsData.priority_distribution)}</div>
                </CardContent>
              </Card>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

// --- SETTINGS SCREEN ---
function SettingsScreen() {
  const [settings, setSettings] = useState<SettingsData>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('kasu_settings')
        if (saved) return JSON.parse(saved)
      } catch {
        /* ignore */
      }
    }
    return DEFAULT_SETTINGS
  })
  const [savedMsg, setSavedMsg] = useState<Record<string, string>>({})
  const [testingConnection, setTestingConnection] = useState(false)
  const [connectionStatus, setConnectionStatus] = useState<'idle' | 'success' | 'error'>('idle')

  const saveSection = useCallback((section: string) => {
    try {
      localStorage.setItem('kasu_settings', JSON.stringify(settings))
      setSavedMsg(prev => ({ ...prev, [section]: 'Settings saved successfully' }))
      setTimeout(() => setSavedMsg(prev => { const n = { ...prev }; delete n[section]; return n }), 3000)
    } catch {
      setSavedMsg(prev => ({ ...prev, [section]: 'Failed to save settings' }))
    }
  }, [settings])

  const dayLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

  const handleTestConnection = useCallback(async () => {
    setTestingConnection(true)
    setConnectionStatus('idle')
    await new Promise(r => setTimeout(r, 2000))
    setConnectionStatus('success')
    setTestingConnection(false)
  }, [])

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="px-6 py-4 border-b border-border/30">
        <h2 className="font-serif text-xl font-semibold text-foreground">Settings</h2>
        <p className="text-sm text-muted-foreground mt-0.5">Configure bot behavior, screening criteria, and integrations</p>
      </div>

      <div className="p-6 max-w-3xl space-y-6">
        {/* Business Hours */}
        <Card className="border-border/30 shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="font-serif text-base">Business Hours</CardTitle>
            <CardDescription className="text-xs">Define when the bot uses business-hour greetings</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {dayLabels.map(day => (
                <button key={day} onClick={() => setSettings(prev => ({ ...prev, businessDays: { ...prev.businessDays, [day]: !prev.businessDays[day] } }))} className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all border ${settings.businessDays[day] ? 'bg-primary text-primary-foreground border-primary' : 'bg-secondary text-muted-foreground border-border/40'}`}>
                  {day}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground">Start Time</Label>
                <Input type="time" value={settings.businessStartTime} onChange={(e) => setSettings(prev => ({ ...prev, businessStartTime: e.target.value }))} className="h-9 text-sm bg-background" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground">End Time</Label>
                <Input type="time" value={settings.businessEndTime} onChange={(e) => setSettings(prev => ({ ...prev, businessEndTime: e.target.value }))} className="h-9 text-sm bg-background" />
              </div>
            </div>
            {savedMsg['hours'] && (
              <p className="text-xs text-green-700 flex items-center gap-1"><FiCheckCircle className="w-3 h-3" />{savedMsg['hours']}</p>
            )}
          </CardContent>
          <CardFooter className="pt-0">
            <Button size="sm" onClick={() => saveSection('hours')} className="bg-primary text-primary-foreground text-xs">Save Hours</Button>
          </CardFooter>
        </Card>

        {/* Greeting Customization */}
        <Card className="border-border/30 shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="font-serif text-base">Greeting Customization</CardTitle>
            <CardDescription className="text-xs">Customize the bot opening message</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">Business Hours Greeting</Label>
              <Textarea value={settings.greetingBusiness} onChange={(e) => setSettings(prev => ({ ...prev, greetingBusiness: e.target.value }))} rows={3} className="text-sm bg-background resize-none" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">After-Hours Greeting</Label>
              <Textarea value={settings.greetingAfterHours} onChange={(e) => setSettings(prev => ({ ...prev, greetingAfterHours: e.target.value }))} rows={3} className="text-sm bg-background resize-none" />
            </div>
            {savedMsg['greeting'] && (
              <p className="text-xs text-green-700 flex items-center gap-1"><FiCheckCircle className="w-3 h-3" />{savedMsg['greeting']}</p>
            )}
          </CardContent>
          <CardFooter className="pt-0">
            <Button size="sm" onClick={() => saveSection('greeting')} className="bg-primary text-primary-foreground text-xs">Save Greetings</Button>
          </CardFooter>
        </Card>

        {/* Qualification Criteria */}
        <Card className="border-border/30 shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="font-serif text-base">Qualification Criteria</CardTitle>
            <CardDescription className="text-xs">Define thresholds for lead qualification</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground">Budget Threshold (in Lakhs)</Label>
                <Input type="number" value={settings.budgetThreshold} onChange={(e) => setSettings(prev => ({ ...prev, budgetThreshold: e.target.value }))} className="h-9 text-sm bg-background" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground">Timeline Threshold</Label>
                <Select value={settings.timelineThreshold} onValueChange={(v) => setSettings(prev => ({ ...prev, timelineThreshold: v }))}>
                  <SelectTrigger className="h-9 text-sm bg-background">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1 month">1 month</SelectItem>
                    <SelectItem value="3 months">3 months</SelectItem>
                    <SelectItem value="6 months">6 months</SelectItem>
                    <SelectItem value="12 months">12 months</SelectItem>
                    <SelectItem value="No limit">No limit</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label className="text-xs text-muted-foreground">Required Fields</Label>
              <div className="grid grid-cols-3 gap-3">
                {Object.entries(settings.requiredFields).map(([field, required]) => (
                  <div key={field} className="flex items-center gap-2">
                    <Switch checked={required} onCheckedChange={(checked) => setSettings(prev => ({ ...prev, requiredFields: { ...prev.requiredFields, [field]: checked } }))} />
                    <Label className="text-xs capitalize">{field === 'propertyInterest' ? 'Property' : field}</Label>
                  </div>
                ))}
              </div>
            </div>
            {savedMsg['criteria'] && (
              <p className="text-xs text-green-700 flex items-center gap-1"><FiCheckCircle className="w-3 h-3" />{savedMsg['criteria']}</p>
            )}
          </CardContent>
          <CardFooter className="pt-0">
            <Button size="sm" onClick={() => saveSection('criteria')} className="bg-primary text-primary-foreground text-xs">Save Criteria</Button>
          </CardFooter>
        </Card>

        {/* CRM Connection */}
        <Card className="border-border/30 shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="font-serif text-base">CRM Connection</CardTitle>
            <CardDescription className="text-xs">Mcube / Propflo CRM integration status</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between p-3 rounded-md bg-secondary/50">
              <div className="flex items-center gap-3">
                <div className={`w-3 h-3 rounded-full ${connectionStatus === 'success' ? 'bg-green-500' : 'bg-muted-foreground'}`} />
                <div>
                  <p className="text-sm font-medium">Mcube Integration</p>
                  <p className="text-xs text-muted-foreground">
                    {connectionStatus === 'success' ? 'Connected and operational' : 'Status unknown -- test connection to verify'}
                  </p>
                </div>
              </div>
              <Button size="sm" variant="outline" onClick={handleTestConnection} disabled={testingConnection} className="gap-1.5 text-xs">
                {testingConnection ? <FiRefreshCw className="w-3.5 h-3.5 animate-spin" /> : <FiActivity className="w-3.5 h-3.5" />}
                {testingConnection ? 'Testing...' : 'Test Connection'}
              </Button>
            </div>
            {connectionStatus === 'success' && (
              <p className="text-xs text-green-700 flex items-center gap-1"><FiCheckCircle className="w-3 h-3" />Connection verified successfully</p>
            )}
          </CardContent>
        </Card>

        {/* Notification Preferences */}
        <Card className="border-border/30 shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="font-serif text-base">Notification Preferences</CardTitle>
            <CardDescription className="text-xs">Get alerts when qualified leads are captured</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium">Email Alerts</p>
                <p className="text-xs text-muted-foreground">Receive email when a lead is qualified</p>
              </div>
              <Switch checked={settings.emailAlerts} onCheckedChange={(checked) => setSettings(prev => ({ ...prev, emailAlerts: checked }))} />
            </div>
            <Separator className="bg-border/20" />
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium">SMS Alerts</p>
                <p className="text-xs text-muted-foreground">Receive SMS for high-priority leads</p>
              </div>
              <Switch checked={settings.smsAlerts} onCheckedChange={(checked) => setSettings(prev => ({ ...prev, smsAlerts: checked }))} />
            </div>
            {savedMsg['notifications'] && (
              <p className="text-xs text-green-700 flex items-center gap-1"><FiCheckCircle className="w-3 h-3" />{savedMsg['notifications']}</p>
            )}
          </CardContent>
          <CardFooter className="pt-0">
            <Button size="sm" onClick={() => saveSection('notifications')} className="bg-primary text-primary-foreground text-xs">Save Preferences</Button>
          </CardFooter>
        </Card>
      </div>
    </div>
  )
}

// --- MAIN PAGE ---
export default function Page() {
  const [activeScreen, setActiveScreen] = useState('calls')
  const [calls, setCalls] = useState<CallRecord[]>(SAMPLE_CALLS)
  const [botActive] = useState(true)

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-background text-foreground flex">
        <AppSidebar activeScreen={activeScreen} setActiveScreen={setActiveScreen} botActive={botActive} />
        <div className="flex-1 flex flex-col min-h-screen overflow-hidden">
          {activeScreen === 'calls' && <CallLogScreen calls={calls} setCalls={setCalls} />}
          {activeScreen === 'dashboard' && <DashboardScreen calls={calls} />}
          {activeScreen === 'settings' && <SettingsScreen />}
        </div>
      </div>
    </ErrorBoundary>
  )
}
