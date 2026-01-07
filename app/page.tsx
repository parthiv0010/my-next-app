"use client";

import { FormEvent, useEffect, useRef, useState } from "react";

const knowledgeBase = [
  {
    keywords: ["capital", "france"],
    answer: "The capital of France is Paris.",
  },
  {
    keywords: ["capital", "japan"],
    answer: "The capital of Japan is Tokyo.",
  },
  {
    keywords: ["2+2"],
    answer: "2 + 2 = 4.",
  },
  {
    keywords: ["earth", "sun", "orbit"],
    answer: "Earth orbits the Sun once every ~365.25 days.",
  },
  {
    keywords: ["ceo", "microsoft"],
    answer: "Satya Nadella is the CEO of Microsoft.",
  },
  {
    keywords: ["speed", "light"],
    answer: "The speed of light in vacuum is about 299,792 km/s.",
  },
  {
    keywords: ["python", "creator"],
    answer: "Python was created by Guido van Rossum.",
  },
  {
    keywords: ["http", "stands"],
    answer: "HTTP stands for HyperText Transfer Protocol.",
  },
  {
    keywords: ["who", "won", "fifa", "world", "cup", "2022"],
    answer: "Argentina won the 2022 FIFA World Cup, beating France in the final.",
  },
  {
    keywords: ["who", "won", "fifa", "world", "cup", "2018"],
    answer: "France won the 2018 FIFA World Cup, defeating Croatia in the final.",
  },
  {
    keywords: ["messi", "club"],
    answer: "As of 2024, Lionel Messi plays for Inter Miami CF in MLS.",
  },
  {
    keywords: ["ronaldo", "club"],
    answer: "Cristiano Ronaldo plays for Al Nassr FC in the Saudi Pro League.",
  },
  {
    keywords: ["champions", "league", "2024", "winner"],
    answer: "Real Madrid won the 2023-24 UEFA Champions League, defeating Borussia Dortmund.",
  },
  {
    keywords: ["ballon", "d'or", "most"],
    answer: "Lionel Messi holds the record for most Ballon d'Or awards.",
  },
];

const normalize = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const findAnswer = (question: string) => {
  const normalized = normalize(question);
  if (!normalized) {
    return "Please ask a question so I can try to answer.";
  }

  let best = { score: 0, answer: "" };

  for (const item of knowledgeBase) {
    const score = item.keywords.reduce((acc, keyword) => {
      return normalized.includes(keyword) ? acc + 1 : acc;
    }, 0);

    if (score > best.score) {
      best = { score, answer: item.answer };
    }
  }

  if (best.score > 0) return best.answer;

  return "I don't know that yet. You can teach me by editing the knowledge base in page.tsx.";
};

type Message = {
  id: number;
  role: "user" | "bot";
  text: string;
  createdAt: string;
};

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 0,
      role: "bot",
      text: "Hi! I am a local Q&A bot. Ask a question and I'll try to answer from my built-in knowledge.",
      createdAt: new Date().toLocaleTimeString(),
    },
  ]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [hasMicSupport, setHasMicSupport] = useState(false);
  const [hasTtsSupport, setHasTtsSupport] = useState(false);
  const [speakEnabled, setSpeakEnabled] = useState(true);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const recognitionRef = useRef<any>(null);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const supported = "webkitSpeechRecognition" in window;
    setHasMicSupport(supported);
    setHasTtsSupport("speechSynthesis" in window);
    return () => {
      recognitionRef.current?.abort?.();
      if (utteranceRef.current) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const startListening = () => {
    if (!hasMicSupport || isListening) return;
    const Recognition = (window as any).webkitSpeechRecognition;
    if (!Recognition) return;

    const recognition = new Recognition();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = "en-US";

    recognition.onresult = (event: any) => {
      const result = event.results[event.resultIndex];
      if (!result) return;
      const transcript = result[0].transcript;
      if (transcript) {
        setInput(transcript);
      }
      if (result.isFinal) {
        setIsListening(false);
        recognition.stop();
        sendMessage(transcript);
      }
    };

    recognition.onend = () => setIsListening(false);
    recognition.onerror = () => setIsListening(false);

    recognitionRef.current = recognition;
    recognition.start();
    setIsListening(true);
  };

  const stopListening = () => {
    recognitionRef.current?.stop?.();
    setIsListening(false);
  };

  const sendMessage = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;

    const now = new Date().toLocaleTimeString();
    const question = {
      id: Date.now(),
      role: "user" as const,
      text: trimmed,
      createdAt: now,
    };
    const pendingId = Date.now() + 1;

    setMessages((prev) => [...prev, question]);
    setInput("");
    setIsTyping(true);

    const answer = findAnswer(trimmed);

    setTimeout(() => {
      setMessages((prev) => [
        ...prev,
        {
          id: pendingId,
          role: "bot" as const,
          text: answer,
          createdAt: new Date().toLocaleTimeString(),
        },
      ]);
      setIsTyping(false);
      if (hasTtsSupport && speakEnabled && typeof window !== "undefined") {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(answer);
        utterance.onstart = () => setIsSpeaking(true);
        utterance.onend = () => setIsSpeaking(false);
        utterance.onerror = () => setIsSpeaking(false);
        utteranceRef.current = utterance;
        window.speechSynthesis.speak(utterance);
      }
    }, 600); // small delay to show typing indicator
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    sendMessage(input);
  };

  const handleClear = () => {
    setMessages([
      {
        id: 0,
        role: "bot",
        text: "Chat cleared. Ask another question!",
        createdAt: new Date().toLocaleTimeString(),
      },
    ]);
    setIsTyping(false);
  };

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900 antialiased dark:bg-black dark:text-zinc-50">
      <main className="mx-auto flex min-h-screen max-w-3xl flex-col gap-8 px-6 py-16">
        <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <h1 className="text-3xl font-semibold tracking-tight">Simple Chatbot</h1>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              Local-only Q&A demo with typing indicator, voice input, and voice output.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSpeakEnabled((prev) => !prev)}
              disabled={!hasTtsSupport}
              className={`inline-flex items-center justify-center rounded-full border px-4 py-2 text-sm font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${
                speakEnabled
                  ? "border-green-300 bg-green-50 text-green-800 hover:bg-green-100 focus-visible:outline-green-400 dark:border-green-500/60 dark:bg-green-900/30 dark:text-green-100"
                  : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-100 focus-visible:outline-zinc-400 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
              } ${!hasTtsSupport ? "opacity-50" : ""}`}
              title={
                hasTtsSupport
                  ? speakEnabled
                    ? "Voice output is on. Click to mute."
                    : "Voice output is muted. Click to unmute."
                  : "Voice output not supported in this browser"
              }
            >
              {speakEnabled ? "🔊 On" : "🔇 Off"}
            </button>
            {isSpeaking && (
              <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-green-800 dark:bg-green-900/40 dark:text-green-100">
                Speaking…
              </span>
            )}
            <button
              type="button"
              onClick={handleClear}
              className="inline-flex items-center justify-center rounded-full border border-zinc-200 px-4 py-2 text-sm font-medium text-zinc-700 transition hover:bg-zinc-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-400 dark:border-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              Clear chat
            </button>
          </div>
        </header>

        <section className="flex flex-1 flex-col gap-4 rounded-2xl border border-zinc-200 bg-white/80 p-6 shadow-sm backdrop-blur dark:border-zinc-800 dark:bg-zinc-900/80">
          <div className="flex-1 space-y-3 overflow-y-auto rounded-lg bg-zinc-50 p-4 dark:bg-zinc-800">
            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex w-full ${
                  message.role === "user" ? "justify-end" : "justify-start"
                }`}
              >
                <div
                  className={`max-w-[80%] rounded-2xl px-4 py-2 text-sm leading-6 shadow-sm ${
                    message.role === "user"
                      ? "bg-zinc-900 text-white dark:bg-zinc-50 dark:text-zinc-900"
                      : "bg-white text-zinc-900 dark:bg-zinc-900 dark:text-zinc-50"
                  }`}
                >
                  <div className="flex items-center gap-2 text-xs uppercase tracking-wide text-zinc-500">
                    <span className="font-semibold">
                      {message.role === "user" ? "You" : "Bot"}
                    </span>
                    <span aria-hidden>•</span>
                    <span>{message.createdAt}</span>
                  </div>
                  <div className="mt-1 whitespace-pre-line">{message.text}</div>
                </div>
              </div>
            ))}
            {isTyping && (
              <div className="flex w-full justify-start">
                <div className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-medium text-zinc-600 shadow-sm dark:bg-zinc-900 dark:text-zinc-300">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-zinc-400 opacity-75" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-zinc-500" />
                  </span>
                  Bot is typing…
                </div>
              </div>
            )}
          </div>

          <form onSubmit={handleSubmit} className="flex items-center gap-3">
            <input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Type a message..."
              className="flex-1 rounded-full border border-zinc-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-950 dark:focus:border-zinc-600"
            />
            <button
              type="button"
              onClick={isListening ? stopListening : startListening}
              disabled={!hasMicSupport}
              className={`flex h-11 w-11 items-center justify-center rounded-full border text-sm font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${
                isListening
                  ? "border-red-400 bg-red-50 text-red-700 focus-visible:outline-red-500 dark:border-red-500 dark:bg-red-900/30 dark:text-red-100"
                  : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-100 focus-visible:outline-zinc-400 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
              } ${!hasMicSupport ? "opacity-50" : ""}`}
              title={
                hasMicSupport
                  ? isListening
                    ? "Stop voice input"
                    : "Start voice input"
                  : "Voice input not supported in this browser"
              }
            >
              {isListening ? "●" : "🎤"}
            </button>
            <button
              type="submit"
              className="rounded-full bg-black px-4 py-3 text-sm font-medium text-white transition hover:bg-zinc-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black dark:bg-white dark:text-black dark:hover:bg-zinc-200"
            >
              Send
            </button>
          </form>
        </section>
      </main>
    </div>
  );
}
