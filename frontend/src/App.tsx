import React, { useState, useRef, useEffect } from 'react';
import {
  Sparkles,
  X,
  Send,
  Bot,
  User,
  Loader2,
  Calendar as CalendarIcon,
  ShieldCheck
} from 'lucide-react';
import { auditPolicy, type AuditResponse } from './policyAuditor';

// --- Configuration & Types ---

const API_KEY = import.meta.env.VITE_GOOGLE_API_KEY || "";

interface Message {
  id: string;
  type: 'user' | 'bot';
  content: string | React.ReactNode;
  timestamp: string;
}

const ALL_PROVIDERS = [
  "Star Health & Allied Insurance",
  "HDFC ERGO Health Insurance",
  "Niva Bupa Health Insurance",
  "ICICI Lombard General Insurance",
  "Tata AIG General Insurance",
  "Bajaj Allianz General Insurance"
];

// --- Helpers ---

const formatMessage = (text: string) => {
  // Ensure we consistently handle bullets by adding newlines before " * " if missing
  const normalizedText = text.replace(/([^\n])\s\*\s/g, "$1\n* ");
  const lines = normalizedText.split("\n");

  return lines.map((line, index) => {
    let content = line.trim();
    if (content.startsWith("* ")) {
      content = content.substring(2);
      // Handle bold text parsing
      const parts = content.split(/(\*\*.*?\*\*)/g);
      return (
        <div key={index} className="flex items-start gap-2 mb-1">
          <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-teal-500 shrink-0" />
          <p className="text-sm leading-relaxed text-slate-700">
            {parts.map((part, i) => {
              if (part.startsWith("**") && part.endsWith("**")) {
                return (
                  <strong key={i} className="font-semibold text-slate-900">
                    {part.slice(2, -2)}
                  </strong>
                );
              }
              return part;
            })}
          </p>
        </div>
      );
    }

    // Regular paragraph
    if (!content) return <div key={index} className="h-2"></div>;

    const parts = content.split(/(\*\*.*?\*\*)/g);
    return (
      <p
        key={index}
        className="mb-2 last:mb-0 text-sm leading-relaxed text-slate-700"
      >
        {parts.map((part, i) => {
          if (part.startsWith("**") && part.endsWith("**")) {
            return (
              <strong key={i} className="font-semibold text-slate-900">
                {part.slice(2, -2)}
              </strong>
            );
          }
          return part;
        })}
      </p>
    );
  });
};

const AnalysisResultCard = ({ result }: { result: AuditResponse }) => {
  const statusColor =
    result.eligibility_status === 'Covered' ? 'bg-green-50 text-green-700 border-green-200' :
      result.eligibility_status === 'Not Covered' ? 'bg-red-50 text-red-700 border-red-200' :
        'bg-yellow-50 text-yellow-700 border-yellow-200';

  const dotColor =
    result.eligibility_status === 'Covered' ? 'bg-green-500' :
      result.eligibility_status === 'Not Covered' ? 'bg-red-500' : 'bg-yellow-500';

  return (
    <div className="flex flex-col gap-3 text-sm mt-2">
      <div className={`p-3 rounded-xl border ${statusColor} font-bold flex items-center gap-2`}>
        <span className={`w-2 h-2 rounded-full ${dotColor}`} />
        {result.eligibility_status.toUpperCase()}
      </div>

      <p className="text-slate-700">{result.short_answer}</p>

      <div className="bg-slate-50 p-3 rounded-xl space-y-2 border border-slate-200">
        <h4 className="text-xs font-bold uppercase tracking-widest text-slate-400">Financial Analysis</h4>
        <div className="flex justify-between">
          <span className="text-slate-500">Limit:</span>
          <span className="font-mono text-slate-800">{result.detailed_analysis.coverage_limit}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-500">Waiting Period:</span>
          <span className="font-mono text-slate-800 text-right">{result.detailed_analysis.waiting_period_check}</span>
        </div>
        <div className="mt-2 text-xs text-slate-500 border-t border-slate-200 pt-2">
          {result.detailed_analysis.financial_implications}
        </div>
      </div>

      {result.risk_factors.length > 0 && (
        <div className="bg-red-50 p-3 rounded-xl border border-red-100">
          <h4 className="text-xs font-bold uppercase tracking-widest text-red-600 mb-1">Risk Factors</h4>
          <ul className="list-disc list-inside text-red-700/80">
            {result.risk_factors.map((rf, i) => <li key={i}>{rf}</li>)}
          </ul>
        </div>
      )}
    </div>
  );
};

// --- Main App ---

const ChatApp: React.FC = () => {
  // UI State
  const [isOpen, setIsOpen] = useState(false);
  const [width, setWidth] = useState(400);
  const [isResizing, setIsResizing] = useState(false);
  const assistantRef = useRef<HTMLDivElement>(null);

  // Logic State
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      type: 'bot',
      content: 'Hello! I am your Health Insurance Auditor. I can verify claims and check for hidden clauses. First, please securely connect your DigiLocker to access your policy.',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);

  const [currentStep, setCurrentStep] = useState<'AUTH' | 'PROVIDER' | 'POLICY_NO' | 'DOB' | 'COST' | 'ROOM' | 'QUERY' | 'ANALYSIS'>('AUTH');
  const [policyData, setPolicyData] = useState({
    provider: '',
    policyNumber: '',
    dob: '',
    costEstimate: '',
    roomPreference: ''
  });

  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [tempDob, setTempDob] = useState('');

  // --- Resizing Logic ---
  const startResizing = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsResizing(true);
  };

  useEffect(() => {
    const resize = (e: MouseEvent) => {
      if (isResizing) {
        const newWidth = window.innerWidth - e.clientX;
        if (newWidth >= 300 && newWidth <= 800) {
          setWidth(newWidth);
        }
      }
    };

    const stopResizing = () => {
      setIsResizing(false);
    };

    if (isResizing) {
      window.addEventListener("mousemove", resize);
      window.addEventListener("mouseup", stopResizing);
    }

    return () => {
      window.removeEventListener("mousemove", resize);
      window.removeEventListener("mouseup", stopResizing);
    };
  }, [isResizing]);

  // --- Auto Scroll ---
  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, isTyping, isOpen, currentStep]);

  // --- Interactions ---

  const addBotMessage = (content: string | React.ReactNode, delay = 600) => {
    setIsTyping(true);
    setTimeout(() => {
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        type: 'bot',
        content,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }]);
      setIsTyping(false);
    }, delay);
  };

  const handleAuth = () => {
    setIsTyping(true);
    setTimeout(() => {
      setMessages(prev => [...prev, {
        id: 'auth-success',
        type: 'bot',
        content: '✅ Authentication Successful! Access granted to your DigiLocker documents.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }]);
      setTimeout(() => {
        addBotMessage("Please select your Insurance Provider:");
        setCurrentStep('PROVIDER');
      }, 800);
      setIsTyping(false);
    }, 1500);
  };

  const handleUserResponse = async (text: string) => {
    if (!text.trim()) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      type: 'user',
      content: text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    // Initial Flow Handling
    if (currentStep === 'POLICY_NO') {
      setPolicyData(prev => ({ ...prev, policyNumber: text }));
      setCurrentStep('DOB');
      addBotMessage("Got it. Please confirm your Date of Birth.");
    }
    else if (currentStep === 'COST') {
      setPolicyData(prev => ({ ...prev, costEstimate: text }));
      setCurrentStep('ROOM');
      addBotMessage("Do you have a room preference? (e.g., Private, Shared, Suite)");
    }
    else if (currentStep === 'ROOM') {
      setPolicyData(prev => ({ ...prev, roomPreference: text }));
      setCurrentStep('QUERY');
      addBotMessage("Everything is set! What treatment or condition would you like to check? (e.g., 'Is Dialysis covered?' or 'Knee Replacement coverage')");
    }
    else if (currentStep === 'QUERY' || currentStep === 'ANALYSIS') {
      // Run Analysis
      const query = text;
      // Use policyData to generate context
      const mockPolicyContext = `
       **Provider:** ${policyData.provider || 'Generic'}
       **Policy Context Fetched:** yes
       **Inclusions:** In-patient hospitalization upto Sum Insured. Cataract limit: ₹40,000. 
       **Waiting Periods:** 2 years for stones, cataract, hernia. 4 years for PED.
       **Co-pay:** 10% if admitted in Suite room. 20% if age > 60.
       **Room Rent:** 1% of Sum Insured per day.
       **Exclusions:** Cosmetic surgery, experimental treatments.
       `;

      try {
        const result = await auditPolicy(query, mockPolicyContext, API_KEY);
        addBotMessage(<AnalysisResultCard result={result} />, 2000);
        setCurrentStep('ANALYSIS');
      } catch (e) {
        addBotMessage("Sorry, I encountered an error analyzing the policy. Please try again.");
      }
    } else {
      // Fallback for unexpected states
      setIsTyping(false);
    }
  };

  const handleProviderSelect = (p: string) => {
    setPolicyData(prev => ({ ...prev, provider: p }));
    setMessages(prev => [...prev, {
      id: Date.now().toString(),
      type: 'user',
      content: p,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }]);
    setCurrentStep('POLICY_NO');
    addBotMessage(`Selected ${p}. Please enter your Policy Number.`);
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className={`fixed bottom-6 right-6 p-4 bg-teal-600 text-white rounded-full shadow-lg hover:bg-teal-700 transition-all duration-300 z-50 flex items-center gap-2 ${isOpen
            ? "opacity-0 translate-x-12 pointer-events-none"
            : "opacity-100 translate-x-0"
          }`}
      >
        <Sparkles className="w-6 h-6" />
      </button>

      <div
        ref={assistantRef}
        style={{ width }}
        className={`fixed inset-y-0 right-0 bg-white shadow-2xl transition-[width,transform] duration-300 ease-in-out z-50 ${isOpen ? "translate-x-0" : "translate-x-full"} border-l border-slate-100 flex flex-col`}
      >
        {/* Resize Handle */}
        <div
          onMouseDown={startResizing}
          className="absolute left-0 top-0 bottom-0 w-1 cursor-ew-resize hover:bg-teal-400/50 transition-colors z-50"
          title="Drag to resize"
        />

        {/* Header */}
        <div className="p-4 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-teal-100 rounded-lg">
              <ShieldCheck className="w-5 h-5 text-teal-600" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-800">
                Insurance Auditor
              </h3>
              <span className="flex items-center gap-1.5 px-2 py-0.5 bg-blue-50 text-blue-600 text-xs font-medium rounded-full w-fit">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-teal-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-teal-500"></span>
                </span>
                Online
              </span>
            </div>
          </div>
          <button
            onClick={() => setIsOpen(false)}
            className="p-2 hover:bg-slate-200 rounded-full text-slate-500 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/50" ref={scrollRef}>
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.type === 'user' ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[85%] flex gap-2 ${msg.type === 'user' ? "flex-row-reverse" : "flex-row"}`}
              >
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${msg.type === 'user' ? "bg-indigo-100 text-indigo-600" : "bg-teal-100 text-teal-600"}`}
                >
                  {msg.type === 'user' ? <User size={16} /> : <Bot size={16} />}
                </div>
                <div
                  className={`flex flex-col ${msg.type === 'user' ? "items-end" : "items-start"}`}
                >
                  <div
                    className={`p-3 rounded-2xl text-sm ${msg.type === 'user'
                        ? "bg-indigo-600 text-white rounded-tr-none"
                        : "bg-white border border-slate-100 text-slate-700 shadow-sm rounded-tl-none"
                      }`}
                  >
                    {typeof msg.content === 'string' ? (msg.type === 'user' ? msg.content : formatMessage(msg.content)) : msg.content}
                  </div>
                  <span className="text-[10px] text-slate-400 mt-1 px-1">
                    {msg.timestamp}
                  </span>
                </div>
              </div>
            </div>
          ))}

          {/* Interaction Areas embedded in chat stream for better UX */}

          {/* Auth Step */}
          {currentStep === 'AUTH' && messages.length === 1 && (
            <div className="flex justify-start">
              <div className="ml-10 max-w-[85%]">
                <button onClick={handleAuth} className="w-full py-2 px-4 bg-white border border-teal-200 text-teal-700 hover:bg-teal-50 rounded-xl flex items-center gap-2 transition-all shadow-sm">
                  <ShieldCheck className="w-4 h-4" />
                  <span className="font-medium text-sm">Connect DigiLocker</span>
                </button>
              </div>
            </div>
          )}

          {/* Provider Step */}
          {currentStep === 'PROVIDER' && !isTyping && (
            <div className="flex justify-start">
              <div className="ml-10 grid grid-cols-1 gap-2 w-full max-w-[90%]">
                {ALL_PROVIDERS.slice(0, 5).map(p => (
                  <button key={p} onClick={() => handleProviderSelect(p)} className="text-left px-4 py-2 bg-white border border-slate-200 hover:border-teal-300 hover:bg-teal-50 rounded-lg text-sm text-slate-700 transition-all shadow-sm">
                    {p}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* DOB Step */}
          {currentStep === 'DOB' && !isTyping && (
            <div className="flex justify-start">
              <div className="ml-10 w-64 bg-white p-3 rounded-xl border border-slate-200 shadow-sm">
                <div className="flex items-center gap-2 mb-2">
                  <CalendarIcon className="w-4 h-4 text-teal-500" />
                  <span className="text-xs font-bold text-slate-600">Select Date of Birth</span>
                </div>
                <input
                  type="date"
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2 py-1.5 text-sm text-slate-700 focus:outline-none focus:border-teal-500 transition-all"
                  value={tempDob}
                  onChange={(e) => setTempDob(e.target.value)}
                />
                {tempDob && (
                  <button
                    onClick={() => {
                      const [y, m, d] = tempDob.split('-');
                      const formatted = `${d}-${m}-${y}`;
                      setPolicyData(prev => ({ ...prev, dob: formatted }));

                      // Add as user message
                      const userMsg: Message = {
                        id: Date.now().toString(),
                        type: 'user',
                        content: formatted,
                        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                      };
                      setMessages(prev => [...prev, userMsg]);

                      setTempDob('');
                      setCurrentStep('COST');
                      addBotMessage("Date verified. Now, what is the **Estimated Hospital Cost** for this treatment? (e.g., 50000)");
                    }}
                    className="w-full mt-2 bg-teal-600 hover:bg-teal-700 py-1.5 rounded-lg text-xs font-bold text-white transition-all shadow-sm"
                  >
                    Confirm
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Typing Indicator */}
          {isTyping && (
            <div className="flex justify-start">
              <div className="ml-10 bg-white border border-slate-100 px-4 py-3 rounded-xl rounded-tl-none shadow-sm flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-teal-500" />
                <span className="text-xs text-slate-500">Assistant is typing...</span>
              </div>
            </div>
          )}
        </div>

        {/* Input Area */}
        <div className="p-4 bg-white border-t border-slate-100">
          <div className="relative flex items-center">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleUserResponse(input)}
              placeholder={
                currentStep === 'COST' ? "Enter Amount (₹)" :
                  currentStep === 'ROOM' ? "E.g. Private, Suite..." :
                    currentStep === 'QUERY' || currentStep === 'ANALYSIS' ? "Ask about coverage..." : "Type here..."
              }
              disabled={['AUTH', 'PROVIDER', 'DOB'].includes(currentStep)}
              className="w-full pl-4 pr-12 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 text-sm text-slate-800 placeholder:text-slate-400 transition-all disabled:opacity-60 disabled:cursor-not-allowed"
            />
            <button
              onClick={() => handleUserResponse(input)}
              disabled={!input.trim() || ['AUTH', 'PROVIDER', 'DOB'].includes(currentStep)}
              className={`absolute right-2 p-1.5 rounded-lg transition-colors ${!input.trim() || ['AUTH', 'PROVIDER', 'DOB'].includes(currentStep)
                  ? "bg-slate-200 text-slate-400 cursor-not-allowed"
                  : "bg-teal-600 text-white hover:bg-teal-700 shadow-sm"
                }`}
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
          <p className="text-[10px] text-center text-slate-400 mt-2">
            AI Assistant can make mistakes. Verify important info.
          </p>
        </div>
      </div>
    </>
  );
};

export default ChatApp;
