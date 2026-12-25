import { useEffect, useRef, useState } from 'react';
import { Sparkles, Send, Wand2, MessageSquare, Mic, MicOff, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import {
  askGlucoseAssistant,
  parseNaturalReading,
} from '../services/aiService';
import { extractErrorMessage } from '../services/api';

const PATIENT_PROMPTS = [
  'How is my fasting trend?',
  'Which meal spikes highest?',
  'Summarize my 30-day control',
  'Give me diet & walk tips',
];

const DOCTOR_PROMPTS = [
  'Summarize 30-day control',
  'Which meal spikes highest?',
  'How is fasting trend?',
];

const SMART_LOG_EXAMPLES = [
  '94 fasting slept well',
  '135 after lunch walked 15 mins',
  '124 after dinner light salad',
];

export default function AiAssistantPanel({
  mode = 'patient',
  patientId = null,
  patientName = null,
  onParsedReading = null,
}) {
  const isDoctor = mode === 'doctor';
  const [activeTab, setActiveTab] = useState(isDoctor ? 'ask' : 'log');

  const [nlText, setNlText] = useState('');
  const [parsing, setParsing] = useState(false);
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef(null);

  const [question, setQuestion] = useState('');
  const [askedQuestion, setAskedQuestion] = useState('');
  const [asking, setAsking] = useState(false);
  const [qaResult, setQaResult] = useState(null);
  const [history, setHistory] = useState([]);

  useEffect(() => {
    setQaResult(null);
    setAskedQuestion('');
    setHistory([]);
  }, [patientId]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop?.();
    };
  }, []);

  const runParse = async (rawText) => {
    const text = (rawText ?? nlText).trim();
    if (!text) {
      toast.error('Enter a reading like "135 after lunch walked 15 mins" first.');
      return;
    }
    setNlText(text);
    setParsing(true);
    try {
      const parsed = await parseNaturalReading(text);
      toast.success(`Parsed ${parsed.value} mg/dL (${parsed.slotLabel})`);
      setNlText('');
      onParsedReading?.(parsed);
    } catch (err) {
      toast.error(
        extractErrorMessage(
          err,
          'Could not parse reading. Try e.g. "135 after lunch walked 15 mins".'
        )
      );
    } finally {
      setParsing(false);
    }
  };

  const toggleVoiceAsk = () => {
    if (listening) {
      recognitionRef.current?.stop?.();
      setListening(false);
      return;
    }

    const SpeechRec =
      typeof window !== 'undefined' &&
      (window.SpeechRecognition || window.webkitSpeechRecognition);

    if (!SpeechRec) {
      toast.error(
        'Voice recognition is not supported in this browser. Try Chrome or Edge.'
      );
      return;
    }

    const recognition = new SpeechRec();
    recognition.lang = 'en-US';
    recognition.interimResults = true;
    recognition.continuous = true;
    recognition.maxAlternatives = 1;
    recognitionRef.current = recognition;

    recognition.onstart = () => setListening(true);
    recognition.onerror = (event) => {
      setListening(false);
      if (event?.error !== 'aborted') {
        toast.error('Could not hear voice input. Please try typing or speaking clearly.');
      }
    };
    recognition.onend = () => setListening(false);
    recognition.onresult = (event) => {
      const spoken = Array.from(event.results || [])
        .map((res) => res?.[0]?.transcript || '')
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim();
      if (spoken) {
        setQuestion(spoken);
      }
    };

    try {
      recognition.start();
    } catch {
      setListening(false);
    }
  };

  const submitQuestion = async (promptText) => {
    if (listening) {
      recognitionRef.current?.stop?.();
      setListening(false);
    }
    const q = (promptText ?? question).trim();
    if (!q) {
      toast.error('Enter a question or tap one of the quick prompts.');
      return;
    }
    setQuestion(q);
    setAskedQuestion(q);
    setAsking(true);
    try {
      const res = await askGlucoseAssistant(q, patientId, history);
      setQaResult(res);
      setHistory((prev) => [
        ...prev.slice(-3),
        { question: q, answer: res.answer, source: res.source },
      ]);
      setQuestion('');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Assistant could not answer.'));
    } finally {
      setAsking(false);
    }
  };

  const prompts = isDoctor ? DOCTOR_PROMPTS : PATIENT_PROMPTS;

  return (
    <section
      aria-label="Sweety AI Assistant"
      className="bg-white rounded-[18px] border border-slate-200/80 shadow-card p-5 space-y-4 h-full flex flex-col justify-between"
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-[11px] bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                {isDoctor
                  ? `Sweety AI — Ask about ${patientName || 'Patient'}`
                  : 'Sweety AI Smart Logger & Assistant'}
              </h2>
              <p className="text-xs text-slate-500">
                {isDoctor
                  ? 'Query grounded 30-day glycemic trends for this patient'
                  : 'Log readings in plain English or ask questions about your trends'}
              </p>
            </div>
          </div>

          {!isDoctor && (
            <div className="inline-flex rounded-[10px] bg-slate-100 p-0.5">
              <button
                type="button"
                onClick={() => setActiveTab('log')}
                className={`px-3 py-1.5 rounded-[8px] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                  activeTab === 'log'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                <Wand2 className="h-3.5 w-3.5 text-teal-600" />
                Smart Log
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('ask')}
                className={`px-3 py-1.5 rounded-[8px] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                  activeTab === 'ask'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                <MessageSquare className="h-3.5 w-3.5 text-indigo-600" />
                Ask Data
              </button>
            </div>
          )}
        </div>

        {activeTab === 'log' && !isDoctor ? (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              {SMART_LOG_EXAMPLES.map((ex) => (
                <button
                  key={ex}
                  type="button"
                  onClick={() => setNlText(ex)}
                  className="px-3 py-1.5 rounded-full text-xs font-medium bg-teal-50/70 hover:bg-teal-100 text-teal-800 border border-teal-200/80 transition-colors"
                >
                  &ldquo;{ex}&rdquo;
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                runParse();
              }}
              className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
            >
              <input
                type="text"
                value={nlText}
                onChange={(e) => setNlText(e.target.value)}
                placeholder='Type e.g. "135 after lunch walked 15 mins"'
                aria-label="Natural language glucose reading"
                className="flex-1 h-11 px-3.5 rounded-[12px] border border-slate-200 text-sm text-slate-900 bg-slate-50/70 focus:bg-white focus:outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20"
              />
              <button
                type="submit"
                disabled={parsing}
                className="h-11 px-4 rounded-[12px] bg-teal-600 hover:bg-teal-700 text-white text-xs sm:text-sm font-semibold transition-colors disabled:opacity-60 inline-flex items-center justify-center gap-2 shrink-0"
              >
                <Wand2 className="h-4 w-4" />
                {parsing ? 'Parsing...' : 'Parse & Log'}
              </button>
            </form>

            <p className="text-xs text-slate-500 leading-relaxed">
              Automatically extracts your glucose number, meal slot, date, and
              activity note into the confirmation modal before saving.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              {prompts.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setQuestion(p)}
                  disabled={asking}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                    question === p
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-indigo-50/70 hover:bg-indigo-100 text-indigo-700 border-indigo-200/70'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                submitQuestion();
              }}
              className="flex flex-col md:flex-row items-stretch md:items-center gap-2.5"
            >
              <input
                type="text"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Ask or speak anything about fasting, post-meal spikes, or A1C..."
                aria-label="Ask Sweety AI"
                className="flex-1 min-w-0 h-11 px-3.5 rounded-[12px] border border-slate-200 text-sm text-slate-900 bg-slate-50/70 focus:bg-white focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
              />
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={toggleVoiceAsk}
                  disabled={asking}
                  title={listening ? 'Stop voice capture' : 'Speak your question'}
                  aria-label={listening ? 'Stop voice input' : 'Ask Sweety with voice'}
                  className={`h-11 px-3.5 rounded-[12px] border text-xs font-semibold transition-colors inline-flex items-center justify-center gap-1.5 shrink-0 ${
                    listening
                      ? 'bg-rose-50 border-rose-300 text-rose-700 animate-pulse'
                      : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  {listening ? (
                    <>
                      <MicOff className="h-4 w-4" />
                      <span>Listening...</span>
                    </>
                  ) : (
                    <>
                      <Mic className="h-4 w-4 text-indigo-600" />
                      <span>Voice</span>
                    </>
                  )}
                </button>
                <button
                  type="submit"
                  disabled={asking}
                  className="flex-1 md:flex-none h-11 px-4 rounded-[12px] bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-semibold transition-colors disabled:opacity-60 inline-flex items-center justify-center gap-2 shrink-0"
                >
                  <Send className="h-3.5 w-3.5" />
                  {asking ? 'Analyzing...' : 'Ask Sweety'}
                </button>
              </div>
            </form>

            {qaResult && (
              <div className="rounded-[14px] bg-slate-50 border border-slate-200/80 p-3.5 text-xs sm:text-sm text-slate-700 leading-relaxed space-y-2">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-600 break-words min-w-0 flex-1">
                    {askedQuestion ? `Q: ${askedQuestion}` : 'Grounded Clinical Response'}
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-white border border-slate-200 text-slate-500">
                      {qaResult.source}
                    </span>
                    {history.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setHistory([]);
                          setQaResult(null);
                          setAskedQuestion('');
                        }}
                        aria-label="Clear AI response"
                        className="text-[11px] font-semibold text-slate-400 hover:text-rose-600 inline-flex items-center gap-1"
                      >
                        <Trash2 className="h-3 w-3" />
                        Clear
                      </button>
                    )}
                  </div>
                </div>
                <p>{qaResult.answer}</p>
              </div>
            )}

            <p className="text-[11px] text-slate-400 leading-relaxed">
              Try asking: &ldquo;What did I log today?&rdquo;, &ldquo;Last 7 days average&rdquo;, &ldquo;Is 165 high after lunch?&rdquo;, or &ldquo;What should I eat for breakfast?&rdquo;
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
