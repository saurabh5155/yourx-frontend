"use client";
import { useSelector } from "react-redux";
import { RootState } from "@/store";
import { Brain } from "lucide-react";

export default function MemoryPage() {
  const { messages, sessionId } = useSelector((s: RootState) => s.agent);

  return (
    <div className="p-8">
      <div className="flex items-center gap-3 mb-2">
        <Brain className="w-6 h-6 text-yourx-primary" />
        <h1 className="text-2xl font-bold">Session Memory</h1>
      </div>
      <p className="text-sm text-gray-500 mb-8">
        Session ID: <span className="text-yourx-primary font-mono">{sessionId || "—"}</span>
        {" · "}{messages.length} messages
      </p>

      {messages.length === 0 ? (
        <p className="text-gray-500">No messages yet. Start a conversation in Agent Chat.</p>
      ) : (
        <div className="space-y-3 max-w-3xl">
          {messages.map((m) => (
            <div key={m.id} className="p-4 rounded-xl bg-yourx-surface border border-yourx-border text-sm">
              <div className="flex items-center gap-2 mb-2">
                <span className="px-2 py-0.5 rounded text-xs font-mono bg-yourx-primary/10 text-yourx-primary">
                  {m.role}
                </span>
                <span className="text-xs text-gray-500">
                  {new Date(m.timestamp).toLocaleTimeString()}
                </span>
              </div>
              <p className="text-gray-300 whitespace-pre-wrap line-clamp-4">{m.content}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
