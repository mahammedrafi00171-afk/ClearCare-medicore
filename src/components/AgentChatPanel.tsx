import { useEffect, useRef, useState } from 'react';
import { Loader2, Mic, MicOff, RotateCcw, Send } from 'lucide-react';
import type { ChatMessage } from '../types/patient';
import { FIELD_LABELS } from '../types/patient';
import { formatTimestamp } from '../utils/intake';

interface AgentChatPanelProps {
  messages: ChatMessage[];
  quickReplies: string[];
  isLoading: boolean;
  onSendMessage: (text: string) => void;
  onRetryLast: () => void;
  canRetry: boolean;
}

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: { results: ArrayLike<{ 0: { transcript: string } }> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function AgentChatPanel({
  messages,
  quickReplies,
  isLoading,
  onSendMessage,
  onRetryLast,
  canRetry,
}: AgentChatPanelProps) {
  const [inputValue, setInputValue] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [voiceNote, setVoiceNote] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inputValue.trim();
    if (!trimmed || isLoading) return;
    onSendMessage(trimmed);
    setInputValue('');
    setVoiceNote(null);
  };

  const handleToggleVoice = () => {
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const Recognition = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Recognition) {
      setVoiceNote('Voice dictation is not available in this browser. You can type your response below.');
      return;
    }

    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    try {
      const recognition = new Recognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = 'en-US';
      recognition.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript || '';
        if (transcript) {
          setInputValue((prev) => (prev ? `${prev} ${transcript}` : transcript));
        }
      };
      recognition.onerror = () => {
        setVoiceNote('Could not access the microphone. Check browser permissions or type instead.');
        setIsListening(false);
      };
      recognition.onend = () => {
        setIsListening(false);
      };
      recognitionRef.current = recognition;
      setVoiceNote('Listening — speak naturally and tap the microphone again to stop.');
      setIsListening(true);
      recognition.start();
    } catch {
      setVoiceNote('Could not start voice dictation. Please type your message below.');
      setIsListening(false);
    }
  };

  return (
    <div className="bg-white dark:bg-[#121c1a] border border-[#dce4e1] dark:border-[#20302d] rounded-xl flex flex-col min-h-[540px] max-h-[720px]">
      {/* Quiet panel header */}
      <div className="px-6 py-4 border-b border-[#e7eeec] dark:border-[#1e2d2a] flex items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#112220] dark:text-[#edf4f2]">
            Guided registration assistant
          </h2>
          <p className="text-xs text-[#647a75] dark:text-[#859e98] mt-0.5">
            Share as much or as little as you like in plain language. Your summary updates automatically.
          </p>
        </div>
      </div>

      {/* Conversation thread */}
      <div
        ref={scrollRef}
        role="log"
        aria-live="polite"
        aria-label="Conversation with registration assistant"
        className="flex-1 overflow-y-auto px-6 py-6 space-y-5"
      >
        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          const extractedLabels = (msg.extractedKeys || [])
            .map((k) => FIELD_LABELS[k as keyof typeof FIELD_LABELS] || k)
            .filter(Boolean);

          return (
            <div
              key={msg.id}
              className={`animate-fade-up flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
            >
              <div className="flex items-center gap-2 text-xs text-[#647a75] dark:text-[#859e98] mb-1.5 px-1">
                <span className="font-medium">{isUser ? 'You' : 'ClearCare Agent'}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{formatTimestamp(msg.timestamp)}</span>
              </div>

              <div
                className={`max-w-[88%] rounded-xl px-4 py-3 text-[15px] leading-relaxed ${
                  msg.error
                    ? 'bg-[#fef2f2] dark:bg-[#2a1212] text-[#991b1b] dark:text-[#fecaca] border border-[#fecaca] dark:border-[#7f1d1d]'
                    : isUser
                      ? 'bg-[#0f766e] text-white dark:bg-[#155e59] dark:text-[#edf4f2]'
                      : 'bg-[#f2f6f5] dark:bg-[#182522] text-[#112220] dark:text-[#edf4f2]'
                }`}
              >
                <p className="whitespace-pre-wrap">{msg.text}</p>
              </div>

              {extractedLabels.length > 0 && (
                <p className="mt-1.5 px-1 text-xs text-[#0f766e] dark:text-[#2dd4bf]">
                  Updated: {extractedLabels.join(' · ')}
                </p>
              )}

              {msg.error && canRetry && (
                <button
                  type="button"
                  onClick={onRetryLast}
                  className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-[#b91c1c] dark:text-[#fca5a5] hover:underline cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  Try again
                </button>
              )}
            </div>
          );
        })}

        {isLoading && (
          <div className="flex flex-col items-start animate-fade-up">
            <span className="text-xs font-medium text-[#647a75] dark:text-[#859e98] mb-1.5 px-1">
              ClearCare Agent
            </span>
            <div className="inline-flex items-center gap-2.5 px-4 py-3 rounded-xl bg-[#f2f6f5] dark:bg-[#182522] text-sm text-[#455a56] dark:text-[#a7bdb8]">
              <Loader2 className="w-4 h-4 animate-spin text-[#0f766e] dark:text-[#2dd4bf]" aria-hidden="true" />
              <span>Updating your registration details...</span>
            </div>
          </div>
        )}
      </div>

      {/* Quick reply buttons */}
      {quickReplies.length > 0 && !isLoading && (
        <div className="px-6 pt-3 pb-1 border-t border-[#eef3f1] dark:border-[#1a2724] flex flex-wrap gap-2">
          {quickReplies.map((reply) => (
            <button
              key={reply}
              type="button"
              onClick={() => onSendMessage(reply)}
              className="min-h-[38px] px-3.5 py-1.5 rounded-lg border border-[#d6dfdc] dark:border-[#243632] bg-[#f6f8f7] dark:bg-[#16221f] text-xs font-medium text-[#112220] dark:text-[#edf4f2] hover:border-[#0f766e] dark:hover:border-[#2dd4bf] hover:text-[#0f766e] dark:hover:text-[#2dd4bf] transition-colors cursor-pointer"
            >
              {reply}
            </button>
          ))}
        </div>
      )}

      {/* Message composer */}
      <form
        onSubmit={handleSubmit}
        className="px-6 py-4 border-t border-[#e7eeec] dark:border-[#1e2d2a]"
      >
        <div className="flex items-end gap-2.5">
          <div className="flex-1">
            <label htmlFor="intake-agent-input" className="sr-only">
              Message the registration assistant
            </label>
            <textarea
              id="intake-agent-input"
              rows={2}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSubmit(e);
                }
              }}
              placeholder="Type your name, date of birth, or reason for visiting..."
              disabled={isLoading}
              className="w-full rounded-lg border border-[#cfd9d6] dark:border-[#263834] bg-[#f9fbfa] dark:bg-[#0e1615] px-4 py-2.5 text-[15px] text-[#112220] dark:text-[#edf4f2] placeholder:text-[#7c928d] dark:placeholder:text-[#5d7570] focus:border-[#0f766e] dark:focus:border-[#2dd4bf] resize-none transition-colors"
            />
          </div>

          <button
            type="button"
            onClick={handleToggleVoice}
            aria-label={isListening ? 'Stop voice dictation' : 'Start voice dictation'}
            className={`min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg border transition-colors cursor-pointer shrink-0 ${
              isListening
                ? 'border-[#b91c1c] bg-[#fef2f2] text-[#b91c1c] dark:border-[#f87171] dark:bg-[#2a1212] dark:text-[#fca5a5]'
                : 'border-[#cfd9d6] dark:border-[#263834] bg-white dark:bg-[#16221f] text-[#455a56] dark:text-[#a7bdb8] hover:text-[#112220] dark:hover:text-[#edf4f2]'
            }`}
          >
            {isListening ? <MicOff className="w-4 h-4" aria-hidden="true" /> : <Mic className="w-4 h-4" aria-hidden="true" />}
          </button>

          <button
            type="submit"
            disabled={!inputValue.trim() || isLoading}
            className="min-h-[44px] px-4 inline-flex items-center justify-center gap-2 rounded-lg bg-[#0f766e] hover:bg-[#115e59] disabled:opacity-45 disabled:cursor-not-allowed text-white dark:bg-[#2dd4bf] dark:hover:bg-[#14b8a6] dark:text-[#042f2e] text-sm font-semibold transition-colors cursor-pointer shrink-0"
          >
            <Send className="w-4 h-4" aria-hidden="true" />
            <span className="hidden sm:inline">Send</span>
          </button>
        </div>

        {voiceNote && (
          <p className="mt-2 text-xs text-[#647a75] dark:text-[#859e98]" aria-live="polite">
            {voiceNote}
          </p>
        )}
      </form>
    </div>
  );
}
