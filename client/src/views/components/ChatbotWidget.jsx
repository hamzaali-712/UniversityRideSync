import { useState, useEffect, useRef } from 'react';
import { MessageSquare, X, Send, Sparkles, Trash2 } from 'lucide-react';
import { sendChatbotMessage, getChatbotHistory, clearChatbotHistory } from '../../services/chatbotService';
import { useAuth } from '../../controllers/useAuth';

const SUGGESTIONS = [
  'Find open rides to campus',
  'How does .edu verification work?',
  'Campus say ghar jane ke liye ride dhundo',
];

export default function ChatbotWidget() {
  const { isAuthenticated } = useAuth();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const endRef = useRef(null);

  useEffect(() => {
    if (!open || !isAuthenticated) return undefined;
    let active = true;
    getChatbotHistory()
      .then((data) => {
        if (active) setMessages(data.messages || []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingHistory(false);
      });
    return () => {
      active = false;
    };
  }, [open, isAuthenticated]);

  const handleOpen = () => {
    setLoadingHistory(true);
    setOpen(true);
  };

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, open]);

  if (!isAuthenticated) return null;

  const handleSend = async (textOverride) => {
    const content = (textOverride ?? input).trim();
    if (!content || sending) return;
    if (!textOverride) setInput('');
    setError('');
    setMessages((prev) => [...prev, { role: 'user', content }]);
    setSending(true);
    try {
      const res = await sendChatbotMessage(content);
      setMessages((prev) => [...prev, { role: 'assistant', content: res.reply }]);
    } catch (err) {
      setError(err.message || 'Assistant is currently unavailable.');
    } finally {
      setSending(false);
    }
  };

  const handleClear = async () => {
    try {
      await clearChatbotHistory();
      setMessages([]);
      setError('');
    } catch {
      // ignore
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-50">
      {open ? (
        <div
          role="dialog"
          aria-label="Campus Ride AI Assistant"
          className="w-[340px] sm:w-[380px] h-[480px] bg-white rounded-2xl border border-[#141413]/20 shadow-2xl flex flex-col overflow-hidden animate-fade-in"
        >
          <div className="bg-[#141413] text-white px-4 py-3.5 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-[#C1F11D] text-[#141413] flex items-center justify-center">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <p className="text-sm font-bold leading-tight">Campus Ride Assistant</p>
                <p className="text-[11px] text-white/70">English · Roman Urdu · اردو</p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={handleClear}
                  aria-label="Clear assistant conversation"
                  className="p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close assistant"
                className="p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#F6F6F1]">
            {loadingHistory ? (
              <p className="text-xs text-[#52524C] text-center py-8">Loading chat...</p>
            ) : messages.length === 0 ? (
              <div className="space-y-3 py-4">
                <p className="text-xs text-[#52524C] text-center">
                  Ask me to search live campus rides or explain how UniRideSync works.
                </p>
                <div className="flex flex-col gap-2">
                  {SUGGESTIONS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => handleSend(s)}
                      className="text-left text-xs font-medium bg-white border border-[#DFDFD6] hover:border-[#141413] px-3 py-2 rounded-xl text-[#141413] transition-colors cursor-pointer"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((m, idx) => (
                <div
                  key={m._id || idx}
                  className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-wrap ${
                      m.role === 'user'
                        ? 'bg-[#141413] text-white rounded-br-none'
                        : 'bg-white border border-[#DFDFD6] text-[#141413] rounded-bl-none'
                    }`}
                  >
                    {m.content}
                  </div>
                </div>
              ))
            )}
            {sending && (
              <div className="flex justify-start">
                <div className="bg-white border border-[#DFDFD6] text-[#52524C] rounded-2xl rounded-bl-none px-3.5 py-2 text-xs">
                  Checking campus rides...
                </div>
              </div>
            )}
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 text-xs px-3 py-2 rounded-xl">
                {error}
              </div>
            )}
            <div ref={endRef} />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="p-3 bg-white border-t border-[#DFDFD6] flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about rides or campus safety..."
              disabled={sending}
              className="flex-1 text-xs px-3.5 py-2.5 rounded-xl border border-[#DFDFD6] bg-[#F6F6F1] focus:bg-white focus:border-[#141413] focus:outline-none"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              aria-label="Send message to assistant"
              className="p-2.5 rounded-xl bg-[#C1F11D] hover:bg-[#B2E212] text-[#141413] disabled:opacity-50 cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      ) : (
        <button
          type="button"
          onClick={handleOpen}
          aria-label="Open Campus Ride Assistant"
          className="inline-flex items-center gap-2 bg-[#141413] hover:bg-[#2A2A27] text-white font-bold text-sm px-4 py-3 rounded-full shadow-lg border border-white/10 transition-colors cursor-pointer"
        >
          <span className="w-6 h-6 rounded-full bg-[#C1F11D] text-[#141413] flex items-center justify-center">
            <MessageSquare className="w-3.5 h-3.5" />
          </span>
          <span className="hidden sm:inline">Ride Assistant</span>
        </button>
      )}
    </div>
  );
}
