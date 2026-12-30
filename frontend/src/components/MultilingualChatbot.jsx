import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Bot,
  Globe,
  Mic,
  MicOff,
  Send,
  Sparkles,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import { api } from '../api/client';
import { RiskBadge } from './RiskBadge';

const DEFAULT_LANGUAGES = [
  { code: 'en', name: 'English', native: 'English', speech: 'en-IN' },
  { code: 'hi', name: 'Hindi', native: 'हिन्दी', speech: 'hi-IN' },
  { code: 'mr', name: 'Marathi', native: 'मराठी', speech: 'mr-IN' },
  { code: 'ta', name: 'Tamil', native: 'தமிழ்', speech: 'ta-IN' },
  { code: 'te', name: 'Telugu', native: 'తెలుగు', speech: 'te-IN' },
  { code: 'bn', name: 'Bengali', native: 'বাংলা', speech: 'bn-IN' },
  { code: 'gu', name: 'Gujarati', native: 'ગુજરાતી', speech: 'gu-IN' },
  { code: 'kn', name: 'Kannada', native: 'ಕನ್ನಡ', speech: 'kn-IN' },
  { code: 'es', name: 'Spanish', native: 'Español', speech: 'es-ES' },
];

const WELCOME = {
  en: 'Hello! Ask me about live mule networks, alerts, AI scores, or paste a suspicious message to scan instantly.',
  hi: 'नमस्ते! लाइव म्यूल नेटवर्क, अलर्ट, AI स्कोर के बारे में पूछें या किसी संदिग्ध संदेश की तुरंत जाँच करें।',
  mr: 'नमस्कार! म्यूल नेटवर्क, अलर्ट, AI स्कोर बद्दल विचारा किंवा कोणताही संशयास्पद मेसेज त्वरित तपासा.',
  ta: 'வணக்கம்! மியூல் நெட்வொர்க், எச்சரிக்கைகள், AI மதிப்பெண்கள் பற்றி கேளுங்கள் அல்லது சந்தேக செய்தியை ஒட்டவும்.',
  te: 'నమస్కారం! మ్యూల్ నెట్‌వర్క్, అలర్ట్‌లు, AI స్కోర్‌ల గురించి అడగండి లేదా అనుమానాస్పద మెసేజ్‌ను పేస్ట్ చేయండి.',
  bn: 'নমস্কার! মিউল নেটওয়ার্ক, অ্যালার্ট, AI স্কোর সম্পর্কে জিজ্ঞাসা করুন বা সন্দেহজনক মেসেজ পেস্ট করুন।',
  gu: 'નમસ્તે! મ્યુલ નેટવર્ક, એલર્ટ્સ, AI સ્કોર વિશે પૂછો અથવા શંકાસ્પદ મેસેજ પેસ્ટ કરો.',
  kn: 'ನಮಸ್ಕಾರ! ಮ್ಯೂಲ್ ನೆಟ್‌ವರ್ಕ್, ಅಲರ್ಟ್‌ಗಳು, AI ಸ್ಕೋರ್‌ಗಳ ಬಗ್ಗೆ ಕೇಳಿ ಅಥವಾ ಅನುಮಾನಾಸ್ಪದ ಸಂದೇಶವನ್ನು ಪೇಸ್ಟ್ ಮಾಡಿ.',
  es: '¡Hola! Pregúntame sobre redes mula, alertas, métricas IA o pega un mensaje sospechoso.',
};

const QUICK_PROMPTS = {
  en: [
    ['Live Stats', 'Show me live overview stats'],
    ['Mule Networks', 'Explain detected mule networks'],
    ['Alerts', 'Check alert queue status'],
    ['AI Accuracy', 'Show ML model benchmarks'],
    ['Safety 1930', 'What is a money mule account?'],
  ],
  hi: [
    ['लाइव आँकड़े', 'लाइव आँकड़े दिखाएं'],
    ['म्यूल नेटवर्क', 'पहचाने गए म्यूल नेटवर्क बताएं'],
    ['अलर्ट स्थिति', 'अलर्ट स्थिति क्या है?'],
    ['AI मॉडल', 'AI मॉडल सटीकता दिखाएं'],
    ['मनी म्यूल क्या है?', 'मनी म्यूल अकाउंट क्या होता है?'],
  ],
  mr: [
    ['थेट आकडेवारी', 'मला थेट आकडेवारी दाखवा'],
    ['म्यूल नेटवर्क', 'म्यूल नेटवर्क माहिती सांगा'],
    ['अलर्ट स्थिती', 'अलर्ट स्थिती सांगा'],
    ['AI मॉडेल', 'AI मॉडेल निकाल सांगा'],
    ['मनी म्यूल?', 'मनी म्यूल खाते म्हणजे काय?'],
  ],
  ta: [
    ['புள்ளிவிவரம்', 'புள்ளிவிவரங்கள் காட்டு'],
    ['நெட்வொர்க்', 'மியூல் நெட்வொர்க் விவரம்'],
    ['எச்சரிக்கை', 'எச்சரிக்கை நிலை'],
    ['மியூல்?', 'மணி மியூல் என்றால் என்ன?'],
  ],
  te: [
    ['గణాంకాలు', 'గణాంకాలు చూపించు'],
    ['నెట్‌వర్క్', 'మ్యూల్ నెట్‌వర్క్ వివరాలు'],
    ['అలర్ట్‌లు', 'అలర్ట్ స్థితి'],
    ['మ్యూల్?', 'మనీ మ్యూల్ అంటే ఏమిటి?'],
  ],
  bn: [
    ['পরিসংখ্যান', 'পরিসংখ্যান দেখাও'],
    ['নেটওয়ার্ক', 'মিউল নেটওয়ার্ক তথ্য'],
    ['অ্যালার্ট', 'অ্যালার্ট স্থিতি'],
    ['মিউল কী?', 'মানি মিউল কী?'],
  ],
  gu: [
    ['આંકડા', 'આંકડા બતાવો'],
    ['નેટવર્ક', 'મ્યુલ નેટવર્ક માહિતી'],
    ['એલર્ટ્સ', 'એલર્ટ સ્થિતિ'],
    ['મ્યુલ?', 'મની મ્યુલ શું છે?'],
  ],
  kn: [
    ['ಅಂಕಿಅಂಶ', 'ಅಂಕಿಅಂಶ ತೋರಿಸಿ'],
    ['ನೆಟ್‌ವರ್ಕ್', 'ಮ್ಯೂಲ್ ನೆಟ್‌ವರ್ಕ್ ವಿವರ'],
    ['ಅಲರ್ಟ್', 'ಅಲರ್ಟ್ ಸ್ಥಿತಿ'],
    ['ಮ್ಯೂಲ್?', 'ಮನಿ ಮ್ಯೂಲ್ ಎಂದರೇನು?'],
  ],
  es: [
    ['Resumen', 'Muéstrame el resumen en vivo'],
    ['Redes Mula', 'Explica las redes mula detectadas'],
    ['Alertas', 'Estado de alertas'],
    ['Métricas IA', 'Métricas del modelo IA'],
    ['¿Qué es Mula?', '¿Qué es una cuenta mula?'],
  ],
};

const PLACEHOLDERS = {
  en: 'Ask in any language or paste a scam message...',
  hi: 'किसी भी भाषा में पूछें या संदिग्ध संदेश पेस्ट करें...',
  mr: 'कोणत्याही भाषेत विचारा किंवा मेसेज पेस्ट करा...',
  ta: 'கேள்வி கேளுங்கள் அல்லது செய்தியை ஒட்டவும்...',
  te: 'ప్రశ్న అడగండి లేదా మెసేజ్ పేస్ట్ చేయండి...',
  bn: 'যেকোনো ভাষায় জিজ্ঞাসা করুন বা মেসেজ পেস্ট করুন...',
  gu: 'કોઈપણ ભાષામાં પૂછો અથવા મેસેજ પેસ્ટ કરો...',
  kn: 'ಯಾವುದೇ ಭಾಷೆಯಲ್ಲಿ ಕೇಳಿ ಅಥವಾ ಸಂದೇಶ ಪೇಸ್ಟ್ ಮಾಡಿ...',
  es: 'Pregunta o pega un mensaje sospechoso...',
};

function renderFormattedText(text) {
  // Safe lightweight renderer for **bold**, `code`, and newlines (no innerHTML)
  const lines = String(text || '').split('\n');
  return lines.map((line, lineIdx) => {
    const parts = line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
    return (
      <div key={lineIdx} className={lineIdx > 0 ? 'mt-1' : ''}>
        {parts.map((part, pIdx) => {
          if (part.startsWith('**') && part.endsWith('**')) {
            return (
              <strong key={pIdx} className="font-semibold text-white">
                {part.slice(2, -2)}
              </strong>
            );
          }
          if (part.startsWith('`') && part.endsWith('`')) {
            return (
              <code key={pIdx} className="rounded bg-slate-800 px-1 py-0.5 font-mono text-[11px] text-cyan-300">
                {part.slice(1, -1)}
              </code>
            );
          }
          return <span key={pIdx}>{part}</span>;
        })}
      </div>
    );
  });
}

export default function MultilingualChatbot({ onNavigate }) {
  const [open, setOpen] = useState(false);
  const [languages, setLanguages] = useState(DEFAULT_LANGUAGES);
  const [lang, setLang] = useState('en');
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [messages, setMessages] = useState([
    { id: 'welcome-en', role: 'bot', text: WELCOME.en, lang: 'en' },
  ]);

  const endRef = useRef(null);
  const recRef = useRef(null);

  useEffect(() => {
    api
      .chatLanguages()
      .then((res) => {
        if (res?.languages?.length) setLanguages(res.languages);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading, open]);

  const activeLangObj = languages.find((l) => l.code === lang) || DEFAULT_LANGUAGES[0];

  const handleLanguageChange = (newLang) => {
    setLang(newLang);
    const chosen = languages.find((l) => l.code === newLang);
    setMessages((prev) => [
      ...prev,
      {
        id: `lang-${Date.now()}`,
        role: 'bot',
        text: `🌐 **${chosen?.native || newLang}** — ${WELCOME[newLang] || WELCOME.en}`,
        lang: newLang,
      },
    ]);
  };

  const sendMessage = async (overrideText) => {
    const text = (overrideText ?? input).trim();
    if (!text || loading) return;
    setInput('');
    setMessages((prev) => [...prev, { id: `u-${Date.now()}`, role: 'user', text }]);
    setLoading(true);
    try {
      const res = await api.sendChat(text, lang);
      setMessages((prev) => [
        ...prev,
        {
          id: `b-${Date.now()}`,
          role: 'bot',
          text: res.reply,
          lang: res.language || lang,
          action: res.action || null,
          scamBadge: res.scam_badge || null,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'bot',
          text: `Connection issue: ${err.message || 'Please make sure the backend API is running.'}`,
          lang: 'en',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const clearChat = () => {
    setMessages([{ id: `welcome-${Date.now()}`, role: 'bot', text: WELCOME[lang] || WELCOME.en, lang }]);
  };

  const speakText = (rawText, code) => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const cleaned = rawText.replace(/[*`#]/g, '').replace(/•/g, ', ');
    const utter = new SpeechSynthesisUtterance(cleaned);
    const lObj = languages.find((l) => l.code === code) || activeLangObj;
    utter.lang = lObj.speech || 'en-IN';
    utter.rate = 0.98;
    window.speechSynthesis.speak(utter);
  };

  const toggleVoiceInput = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setMessages((prev) => [
        ...prev,
        {
          id: `v-${Date.now()}`,
          role: 'bot',
          text: 'Voice input is supported in Chrome / Edge browsers. Please type your question.',
          lang: 'en',
        },
      ]);
      return;
    }

    if (listening && recRef.current) {
      recRef.current.stop();
      setListening(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = activeLangObj.speech || 'en-IN';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onstart = () => setListening(true);
    recognition.onend = () => setListening(false);
    recognition.onerror = () => setListening(false);
    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      if (transcript) {
        setInput(transcript);
        sendMessage(transcript);
      }
    };
    recRef.current = recognition;
    recognition.start();
  };

  const chips = QUICK_PROMPTS[lang] || QUICK_PROMPTS.en;

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end">
      {/* Chat Window */}
      {open && (
        <div className="mb-3 flex h-[540px] max-h-[80vh] w-[360px] sm:w-[400px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border border-cyan-400/35 bg-[#070C1F]/95 shadow-[0_20px_60px_rgba(0,0,0,0.75),0_0_32px_rgba(0,229,255,0.18)] backdrop-blur-2xl page-enter">
          {/* Header */}
          <div className="flex items-center justify-between gap-2 border-b border-cyan-500/20 bg-gradient-to-r from-cyan-950/80 via-slate-950/90 to-purple-950/75 px-4 py-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-cyan-400/40 bg-cyan-500/15 text-cyan-300">
                <Bot className="h-5 w-5" />
                <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#070C1F] bg-emerald-400" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 font-display text-sm font-bold text-white truncate">
                  MuleTrace AI Assistant
                  <Sparkles className="h-3.5 w-3.5 text-cyan-300 shrink-0" />
                </div>
                <div className="text-[10px] font-mono text-cyan-300/80">
                  9 Languages • Live Data & Scam Scan
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                onClick={clearChat}
                title="Clear chat"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
              >
                <Trash2 className="h-4 w-4" />
              </button>
              <button
                onClick={() => setOpen(false)}
                title="Close chat"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Language Selector Bar */}
          <div className="flex items-center gap-2 border-b border-slate-800/80 bg-slate-950/70 px-3.5 py-2">
            <Globe className="h-3.5 w-3.5 text-cyan-300 shrink-0" />
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 shrink-0">Language:</span>
            <select
              value={lang}
              onChange={(e) => handleLanguageChange(e.target.value)}
              className="flex-1 rounded-lg border border-cyan-500/25 bg-slate-900/90 px-2.5 py-1 text-xs font-medium text-cyan-100 focus:border-cyan-400 focus:outline-none"
            >
              {languages.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.native} ({l.name})
                </option>
              ))}
            </select>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-3.5 py-3 space-y-3">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                    m.role === 'user'
                      ? 'rounded-br-sm bg-gradient-to-br from-cyan-500/30 to-blue-600/35 border border-cyan-400/40 text-white'
                      : 'rounded-bl-sm bg-slate-900/90 border border-slate-800 text-slate-200'
                  }`}
                >
                  {m.scamBadge && (
                    <div className="mb-2">
                      <RiskBadge level={m.scamBadge.risk_level} score={m.scamBadge.risk_score} />
                    </div>
                  )}
                  <div>{renderFormattedText(m.text)}</div>
                  {m.role === 'bot' && (
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-slate-800/70">
                      {m.action ? (
                        <button
                          onClick={() => {
                            if (onNavigate) onNavigate(m.action.tab, m.action.cluster_id ? { clusterId: m.action.cluster_id } : {});
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-cyan-400/35 bg-cyan-500/10 px-2 py-1 text-[10px] font-semibold text-cyan-200 hover:bg-cyan-500/20 transition-colors"
                        >
                          {m.action.label}
                          <ArrowRight className="h-3 w-3" />
                        </button>
                      ) : (
                        <span />
                      )}
                      <button
                        onClick={() => speakText(m.text, m.lang || lang)}
                        title="Listen"
                        className="rounded p-1 text-slate-400 hover:text-cyan-300 transition-colors"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="rounded-2xl rounded-bl-sm border border-slate-800 bg-slate-900/90 px-4 py-2.5 text-xs text-cyan-300 flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-cyan-400 animate-bounce" />
                  <span className="h-1.5 w-1.5 rounded-full bg-blue-400 animate-bounce [animation-delay:120ms]" />
                  <span className="h-1.5 w-1.5 rounded-full bg-purple-400 animate-bounce [animation-delay:240ms]" />
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>

          {/* Quick Prompt Chips */}
          <div className="flex gap-1.5 overflow-x-auto border-t border-slate-800/70 bg-slate-950/60 px-3 py-2 no-scrollbar">
            {chips.map(([label, prompt]) => (
              <button
                key={label}
                onClick={() => sendMessage(prompt)}
                className="shrink-0 rounded-full border border-cyan-500/25 bg-cyan-500/10 px-2.5 py-1 text-[10px] font-medium text-cyan-200 hover:bg-cyan-500/20 hover:border-cyan-400/50 transition-colors"
              >
                {label}
              </button>
            ))}
          </div>

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="flex items-center gap-2 border-t border-cyan-500/15 bg-[#060A19] px-3 py-2.5"
          >
            <button
              type="button"
              onClick={toggleVoiceInput}
              title={`Voice input (${activeLangObj.name})`}
              className={`rounded-xl border p-2 transition-all ${
                listening
                  ? 'border-rose-400 bg-rose-500/25 text-rose-200 animate-pulse'
                  : 'border-slate-700/80 bg-slate-900/70 text-slate-300 hover:border-cyan-400/50 hover:text-cyan-200'
              }`}
            >
              {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
            </button>
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={PLACEHOLDERS[lang] || PLACEHOLDERS.en}
              className="flex-1 rounded-xl border border-slate-700/80 bg-slate-950/80 px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:border-cyan-400/70 focus:outline-none"
            />
            <button
              type="submit"
              disabled={!input.trim() || loading}
              className="rounded-xl bg-gradient-to-br from-cyan-400 via-blue-500 to-purple-500 p-2 text-slate-950 shadow-neon hover:brightness-110 disabled:opacity-45 transition-all"
              title="Send"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}

      {/* Floating Launcher Button */}
      <button
        onClick={() => setOpen((v) => !v)}
        className="group relative flex items-center gap-2.5 rounded-full border border-cyan-400/50 bg-gradient-to-r from-[#0B1633] via-[#10204A] to-[#23154B] px-4 py-3 text-sm font-semibold text-white shadow-[0_0_28px_rgba(0,229,255,0.32)] hover:scale-[1.03] hover:border-cyan-300 transition-all"
        aria-label="Open Multilingual AI Chatbot"
      >
        <span className="absolute -inset-0.5 rounded-full bg-gradient-to-r from-cyan-400/30 to-purple-500/30 blur opacity-60 group-hover:opacity-100 transition-opacity" />
        <span className="relative flex items-center gap-2">
          {open ? (
            <X className="h-5 w-5 text-cyan-300" />
          ) : (
            <>
              <Bot className="h-5 w-5 text-cyan-300" />
              <span className="hidden sm:inline text-xs font-display tracking-wide">AI Assistant</span>
              <span className="rounded-full bg-cyan-500/20 border border-cyan-400/35 px-1.5 py-0.5 font-mono text-[9px] text-cyan-200">
                9 LANG
              </span>
            </>
          )}
        </span>
      </button>
    </div>
  );
}
