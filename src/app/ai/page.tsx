"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useAppContext } from "@/components/AppShell";
import * as XLSX from "xlsx";
import {
  Send,
  Paperclip,
  X,
  FileText,
  Image as ImageIcon,
  FileSpreadsheet,
  Check,
  Copy,
  RotateCcw,
  Bot,
  Zap,
  ChevronDown,
  ChevronUp,
  ArrowRight,
  ArrowUpRight,
  TrendingUp,
  Boxes,
  Wallet,
  Receipt,
  FileCheck2,
  User,
  ShieldAlert,
} from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { useWorkspace } from "@/components/WorkspaceProvider";
import { canAccessAI, getAiRolePolicySummary } from "@/lib/auth-policy";
import { logUserActivity } from "@/lib/activity-logger";

interface FileAttachment {
  name: string;
  type: string;
  size: number;
  content?: string;
  base64?: string;
}

interface ToolCall {
  name: string;
  args?: any;
  result?: any;
}

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  file?: FileAttachment;
  toolCalls?: ToolCall[];
  reasoning?: string;
  thinkingDuration?: number;
  timestamp: string;
}

const SUGGESTED_PROMPTS = [
  "Berapa total saldo kas & bank saat ini?",
  "Cek bahan baku yang stoknya menipis di gudang",
  "Tampilkan daftar invoice yang belum dibayar",
  "Ringkasan eksekutif laba rugi operasional",
];

const INITIAL_MESSAGES: Message[] = [
  {
    id: "msg-init",
    role: "assistant",
    content: "Hi! Nala disini. Ada yang bisa aku bantu cek atau catat hari ini?",
    timestamp: "12:00",
  },
];

function renderFormattedInline(text: string, isUser: boolean): React.ReactNode[] {
  // Regex untuk memisahkan link markdown, format bold/code/italic, dan kode dokumen
  const regex = /(\[[^\]]+\]\([^)]+\)|\*\*[^*]+?\*\*|`[^`]+?`|\*[^*]+?\*|\b(?:EXP|PO|INV|SJ|PR|JV|SPK|BGR)-[A-Za-z0-9\-_]+\b)/g;
  const tokens = text.split(regex);

  return tokens.map((token, idx) => {
    if (!token) return null;

    // 1. Tautan Markdown [Label](URL)
    const linkMatch = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (linkMatch) {
      const label = linkMatch[1];
      const href = linkMatch[2];

      // Cek apakah tautan mengarah ke Profil Pengguna
      const isUserLink =
        /^(?:USR-|USER-)/i.test(label) ||
        /^(?:USR-|USER-)/i.test(href) ||
        href.includes("/pengguna") ||
        href.includes("@") ||
        label.includes("@");

      if (isUserLink) {
        const targetUserParam = href.includes("id=")
          ? new URLSearchParams(href.split("?")[1] || "").get("id") || label
          : href.includes("email=")
          ? new URLSearchParams(href.split("?")[1] || "").get("email") || label
          : href.startsWith("/")
          ? href
          : label;

        const finalHref = targetUserParam.startsWith("/")
          ? targetUserParam
          : `/pengguna?id=${encodeURIComponent(targetUserParam)}`;

        return (
          <Link
            key={idx}
            href={finalHref}
            className="inline-flex items-center gap-1 mx-1 px-2.5 py-0.5 rounded-lg bg-indigo-50 hover:bg-indigo-600 text-indigo-700 hover:text-white border border-indigo-200 hover:border-indigo-600 text-xs font-bold font-mono transition-all shadow-2xs group/pill align-baseline"
            title={`Buka profil pengguna ${label}`}
          >
            <User className="h-3 w-3 shrink-0 text-indigo-600 group-hover/pill:text-white transition-colors" />
            <span>{label}</span>
            <ArrowUpRight className="h-2.5 w-2.5 shrink-0 opacity-60 group-hover/pill:opacity-100 transition-opacity" />
          </Link>
        );
      }

      const isInternalDoc = href.startsWith("/dokumen") || /^(?:EXP|PO|INV|SJ|PR|JV|SPK|BGR)-/i.test(label);
      const targetDocId = href.includes("id=")
        ? new URLSearchParams(href.split("?")[1] || "").get("id") || label
        : label;

      return (
        <Link
          key={idx}
          href={href.startsWith("/") ? href : `/dokumen?id=${encodeURIComponent(targetDocId)}`}
          className="inline-flex items-center gap-1 mx-1 px-2.5 py-0.5 rounded-lg bg-blue-50 hover:bg-blue-600 text-blue-700 hover:text-white border border-blue-200 hover:border-blue-600 text-xs font-bold font-mono transition-all shadow-2xs group/pill align-baseline"
          title={`Buka & cetak dokumen ${label}`}
        >
          <FileText className="h-3 w-3 shrink-0 text-blue-600 group-hover/pill:text-white transition-colors" />
          <span>{label}</span>
          <ArrowUpRight className="h-2.5 w-2.5 shrink-0 opacity-60 group-hover/pill:opacity-100 transition-opacity" />
        </Link>
      );
    }

    // 2. Format Bold **...**
    if (token.startsWith("**") && token.endsWith("**")) {
      const inner = token.slice(2, -2);
      if (/^(?:USR-|USER-)[A-Za-z0-9\-_]+$/i.test(inner)) {
        return (
          <Link
            key={idx}
            href={`/pengguna?id=${encodeURIComponent(inner)}`}
            className="inline-flex items-center gap-1 mx-1 px-2.5 py-0.5 rounded-lg bg-indigo-50 hover:bg-indigo-600 text-indigo-700 hover:text-white border border-indigo-200 hover:border-indigo-600 text-xs font-bold font-mono transition-all shadow-2xs group/pill align-baseline"
            title={`Buka profil pengguna ${inner}`}
          >
            <User className="h-3 w-3 shrink-0 text-indigo-600 group-hover/pill:text-white transition-colors" />
            <span>{inner}</span>
            <ArrowUpRight className="h-2.5 w-2.5 shrink-0 opacity-60 group-hover/pill:opacity-100 transition-opacity" />
          </Link>
        );
      }
      // Jika di dalam bold adalah nomor dokumen (misal **EXP-6655**)
      if (/^(?:EXP|PO|INV|SJ|PR|JV|SPK|BGR)-[A-Za-z0-9\-_]+$/i.test(inner)) {
        return (
          <Link
            key={idx}
            href={`/dokumen?id=${encodeURIComponent(inner)}`}
            className="inline-flex items-center gap-1 mx-1 px-2.5 py-0.5 rounded-lg bg-blue-50 hover:bg-blue-600 text-blue-700 hover:text-white border border-blue-200 hover:border-blue-600 text-xs font-bold font-mono transition-all shadow-2xs group/pill align-baseline"
            title={`Buka & cetak dokumen ${inner}`}
          >
            <FileText className="h-3 w-3 shrink-0 text-blue-600 group-hover/pill:text-white transition-colors" />
            <span>{inner}</span>
            <ArrowUpRight className="h-2.5 w-2.5 shrink-0 opacity-60 group-hover/pill:opacity-100 transition-opacity" />
          </Link>
        );
      }
      return (
        <strong key={idx} className={`font-semibold ${isUser ? "text-slate-900" : "text-slate-950"}`}>
          {inner}
        </strong>
      );
    }

    // 3. Format Inline Code `...`
    if (token.startsWith("`") && token.endsWith("`")) {
      const codeText = token.slice(1, -1);
      if (/^(?:USR-|USER-)[A-Za-z0-9\-_]+$/i.test(codeText)) {
        return (
          <Link
            key={idx}
            href={`/pengguna?id=${encodeURIComponent(codeText)}`}
            className="inline-flex items-center gap-1 mx-1 px-2.5 py-0.5 rounded-lg bg-indigo-50 hover:bg-indigo-600 text-indigo-700 hover:text-white border border-indigo-200 hover:border-indigo-600 text-xs font-bold font-mono transition-all shadow-2xs group/pill align-baseline"
            title={`Buka profil pengguna ${codeText}`}
          >
            <User className="h-3 w-3 shrink-0 text-indigo-600 group-hover/pill:text-white transition-colors" />
            <span>{codeText}</span>
            <ArrowUpRight className="h-2.5 w-2.5 shrink-0 opacity-60 group-hover/pill:opacity-100 transition-opacity" />
          </Link>
        );
      }
      // Jika di dalam code adalah nomor dokumen
      if (/^(?:EXP|PO|INV|SJ|PR|JV|SPK|BGR)-[A-Za-z0-9\-_]+$/i.test(codeText)) {
        return (
          <Link
            key={idx}
            href={`/dokumen?id=${encodeURIComponent(codeText)}`}
            className="inline-flex items-center gap-1 mx-1 px-2.5 py-0.5 rounded-lg bg-blue-50 hover:bg-blue-600 text-blue-700 hover:text-white border border-blue-200 hover:border-blue-600 text-xs font-bold font-mono transition-all shadow-2xs group/pill align-baseline"
            title={`Buka & cetak dokumen ${codeText}`}
          >
            <FileText className="h-3 w-3 shrink-0 text-blue-600 group-hover/pill:text-white transition-colors" />
            <span>{codeText}</span>
            <ArrowUpRight className="h-2.5 w-2.5 shrink-0 opacity-60 group-hover/pill:opacity-100 transition-opacity" />
          </Link>
        );
      }
      return (
        <code
          key={idx}
          className="rounded bg-blue-50 border border-blue-200/60 px-1.5 py-0.5 font-mono text-[12px] text-blue-700 font-semibold"
        >
          {codeText}
        </code>
      );
    }

    // 4. Format Italic *...*
    if (token.startsWith("*") && token.endsWith("*")) {
      return (
        <em key={idx} className="italic text-slate-700">
          {token.slice(1, -1)}
        </em>
      );
    }

    // 5. Kode Pengguna di Teks Polos (USR-...)
    if (/^(?:USR-|USER-)[A-Za-z0-9\-_]+$/i.test(token)) {
      return (
        <Link
          key={idx}
          href={`/pengguna?id=${encodeURIComponent(token)}`}
          className="inline-flex items-center gap-1 mx-1 px-2.5 py-0.5 rounded-lg bg-indigo-50 hover:bg-indigo-600 text-indigo-700 hover:text-white border border-indigo-200 hover:border-indigo-600 text-xs font-bold font-mono transition-all shadow-2xs group/pill align-baseline"
          title={`Buka profil pengguna ${token}`}
        >
          <User className="h-3 w-3 shrink-0 text-indigo-600 group-hover/pill:text-white transition-colors" />
          <span>{token}</span>
          <ArrowUpRight className="h-2.5 w-2.5 shrink-0 opacity-60 group-hover/pill:opacity-100 transition-opacity" />
        </Link>
      );
    }

    // 6. Nomor Dokumen di Teks Polos (EXP-..., PO-..., INV-..., dll)
    if (/^(?:EXP|PO|INV|SJ|PR|JV|SPK|BGR)-[A-Za-z0-9\-_]+$/i.test(token)) {
      return (
        <Link
          key={idx}
          href={`/dokumen?id=${encodeURIComponent(token)}`}
          className="inline-flex items-center gap-1 mx-1 px-2.5 py-0.5 rounded-lg bg-blue-50 hover:bg-blue-600 text-blue-700 hover:text-white border border-blue-200 hover:border-blue-600 text-xs font-bold font-mono transition-all shadow-2xs group/pill align-baseline"
          title={`Buka & cetak dokumen ${token}`}
        >
          <FileText className="h-3 w-3 shrink-0 text-blue-600 group-hover/pill:text-white transition-colors" />
          <span>{token}</span>
          <ArrowUpRight className="h-2.5 w-2.5 shrink-0 opacity-60 group-hover/pill:opacity-100 transition-opacity" />
        </Link>
      );
    }

    return token;
  });
}

function FormattedMessage({ content, isUser }: { content: string; isUser: boolean }) {
  if (!content) return null;

  const paragraphs = content.split(/\n\s*\n/);

  return (
    <div className={`space-y-3 text-sm leading-relaxed select-text ${isUser ? "text-slate-900" : "text-slate-800"}`}>
      {paragraphs.map((para, pIdx) => {
        const lines = para.split("\n");
        const isBulletList = lines.every((l) => /^\s*([•\-\*]|\d+\.)\s+/.test(l));

        if (isBulletList) {
          return (
            <ul key={pIdx} className="space-y-1.5 my-1 pl-0.5">
              {lines.map((line, lIdx) => {
                const match = line.match(/^\s*([•\-\*]|\d+\.)\s+(.*)/);
                const marker = match ? match[1] : "•";
                const itemText = match ? match[2] : line;
                const isNumbered = /^\d+\./.test(marker);

                return (
                  <li key={lIdx} className="flex items-start gap-2">
                    <span className="text-[#0066FE] font-bold text-xs select-none shrink-0 mt-0.5">
                      {isNumbered ? marker : "•"}
                    </span>
                    <span className="flex-1 leading-relaxed">
                      {renderFormattedInline(itemText, isUser)}
                    </span>
                  </li>
                );
              })}
            </ul>
          );
        }

        return (
          <p key={pIdx} className="leading-relaxed">
            {lines.map((l, lIdx) => (
              <React.Fragment key={lIdx}>
                {renderFormattedInline(l, isUser)}
                {lIdx < lines.length - 1 && <br />}
              </React.Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
}

export default function AiPage() {
  const { notify, confirmAction } = useAppContext();
  const { authorizedRecord } = useAuth();
  const { activeWorkspaceId, activeWorkspace } = useWorkspace();
  const userRole = authorizedRecord?.role ?? "Owner";
  const isAllowedAI = canAccessAI(userRole);
  const chatStorageKey =
    activeWorkspaceId === "default"
      ? "ai_chat_messages_v3"
      : `ai_chat_messages_v3_${activeWorkspaceId}`;

  const [messages, setMessages] = useState<Message[]>(INITIAL_MESSAGES);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [attachedFile, setAttachedFile] = useState<FileAttachment | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [expandedTools, setExpandedTools] = useState<Record<string, boolean>>({});
  const [expandedReasoning, setExpandedReasoning] = useState<Record<string, boolean>>({});

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Restore chat messages from localStorage on component mount or workspace switch
  useEffect(() => {
    try {
      // Clean legacy cache that held old greeting
      localStorage.removeItem("ai_chat_messages_v2");
      localStorage.removeItem("ai_chat_messages");

      const saved = localStorage.getItem(chatStorageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          // If first message contains the old verbose greeting, replace it
          if (parsed[0]?.content && (parsed[0].content.includes("Saya Nala") || parsed[0].content.includes("partner AI"))) {
            parsed[0] = INITIAL_MESSAGES[0];
          }
          setMessages(parsed);
          return;
        }
      }
      setMessages(INITIAL_MESSAGES);
    } catch {
      // Ignore storage parse issues
    }
  }, [chatStorageKey]);

  // Save chat messages to localStorage whenever they change
  useEffect(() => {
    try {
      if (messages && messages.length > 0) {
        localStorage.setItem(chatStorageKey, JSON.stringify(messages));
      }
    } catch {
      // Ignore storage quota issues
    }
  }, [messages, chatStorageKey]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  // Helper to extract file text (including multi-sheet Excel .xlsx/.xls)
  const extractFileData = async (file: File): Promise<{ textContent: string; base64: string }> => {
    let textContent = "";
    let base64 = "";

    const isExcel = file.name.endsWith(".xlsx") || file.name.endsWith(".xls");
    const isTextLike = file.type.startsWith("text/") || file.name.endsWith(".csv") || file.name.endsWith(".json");

    if (isExcel) {
      try {
        const buffer = await file.arrayBuffer();
        const wb = XLSX.read(buffer, { type: "array" });
        let extracted = `=== DOKUMEN EXCEL: ${file.name} ===\n`;

        wb.SheetNames.forEach((sheetName) => {
          const sheet = wb.Sheets[sheetName];
          const csv = XLSX.utils.sheet_to_csv(sheet);
          const nonEmptyLines = csv
            .split("\n")
            .filter((line) => line.replace(/,/g, "").trim().length > 0)
            .slice(0, 40);

          if (nonEmptyLines.length > 0) {
            extracted += `\n[Sheet: "${sheetName}"]\n` + nonEmptyLines.join("\n") + "\n";
          }
        });
        textContent = extracted;
      } catch (err) {
        console.warn("Gagal mengekstrak berkas Excel di browser:", err);
      }
    } else if (isTextLike) {
      textContent = await file.text();
    } else {
      base64 = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.readAsDataURL(file);
      });
    }

    return { textContent, base64 };
  };

  // Handle file selection from local device
  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 15 * 1024 * 1024) {
      notify("Ukuran file maksimal 15 MB.");
      return;
    }

    const { textContent, base64 } = await extractFileData(file);

    setAttachedFile({
      name: file.name,
      type: file.type || "application/octet-stream",
      size: file.size,
      content: textContent,
      base64: base64,
    });

    if (fileInputRef.current) fileInputRef.current.value = "";
    textareaRef.current?.focus();
  };

  // Drag and drop handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);

    const file = e.dataTransfer.files?.[0];
    if (!file) return;

    const { textContent, base64 } = await extractFileData(file);

    setAttachedFile({
      name: file.name,
      type: file.type || "application/octet-stream",
      size: file.size,
      content: textContent,
      base64: base64,
    });

    textareaRef.current?.focus();
  };

  const handleSendMessage = async (textToSend?: string) => {
    const messageContent = (textToSend !== undefined ? textToSend : input).trim();
    if ((!messageContent && !attachedFile) || isLoading) return;

    const timeStr = new Date().toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
    });

    const userMsg: Message = {
      id: `user-${Date.now()}`,
      role: "user",
      content: messageContent,
      file: attachedFile || undefined,
      timestamp: timeStr,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    const fileForRequest = attachedFile;
    setAttachedFile(null);
    setIsLoading(true);

    logUserActivity({
      userName: authorizedRecord?.name,
      userEmail: authorizedRecord?.email,
      userRole: authorizedRecord?.role,
      actionType: "AI",
      module: "AI Asisten (Nala)",
      workspaceId: activeWorkspaceId,
      workspaceName: activeWorkspace.name,
      description: fileForRequest
        ? `Mengirim prompt ke Nala AI dengan lampiran "${fileForRequest.name}": "${userMsg.content.slice(0, 100)}"`
        : `Mengirim prompt ke Nala AI: "${userMsg.content.slice(0, 120)}"`,
      target: "/ai",
    });

    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-user-role": userRole,
          "x-user-email": authorizedRecord?.email || "",
          "x-workspace-id": activeWorkspaceId,
          "x-workspace-name": activeWorkspace.name,
        },
        body: JSON.stringify({
          message: userMsg.content,
          file: fileForRequest || undefined,
          history: messages.slice(-6),
          userRole,
          userEmail: authorizedRecord?.email,
          workspaceId: activeWorkspaceId,
          workspaceName: activeWorkspace.name,
        }),
      });

      const data = await res.json();
      const botTimeStr = new Date().toLocaleTimeString("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
      });

      if (!res.ok) {
        throw new Error(data.error || "Gagal memproses pesan");
      }

      const botMsg: Message = {
        id: `bot-${Date.now()}`,
        role: "assistant",
        content: data.response || "Maaf, tidak ada respons dari server. Coba kirim ulang pesanmu ya.",
        toolCalls: data.toolCalls || [],
        reasoning: data.reasoning || undefined,
        thinkingDuration: data.thinkingDuration || undefined,
        timestamp: botTimeStr,
      };

      setMessages((prev) => [...prev, botMsg]);
    } catch (err: any) {
      const botTimeStr = new Date().toLocaleTimeString("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
      });
      const errorMsg: Message = {
        id: `bot-${Date.now()}`,
        role: "assistant",
        content: `⚠️ Terjadi kendala teknis saat memproses pesan: ${err.message}`,
        timestamp: botTimeStr,
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
      setTimeout(() => textareaRef.current?.focus(), 50);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const clearChat = () => {
    confirmAction({
      title: "Bersihkan Riwayat Percakapan",
      message: "Bersihkan seluruh riwayat percakapan AI? Tindakan ini akan mengosongkan jendela obrolan saat ini.",
      confirmText: "Bersihkan Chat",
      cancelText: "Batal",
      isDanger: true,
      onConfirm: () => {
        setMessages(INITIAL_MESSAGES);
        try {
          localStorage.removeItem(chatStorageKey);
        } catch {
          // Ignore storage issues
        }
        notify("Riwayat percakapan berhasil dibersihkan.");
      },
    });
  };

  const toggleToolDetail = (toolKey: string) => {
    setExpandedTools((prev) => ({
      ...prev,
      [toolKey]: !prev[toolKey],
    }));
  };

  const toggleReasoning = (msgId: string) => {
    setExpandedReasoning((prev) => ({
      ...prev,
      [msgId]: !prev[msgId],
    }));
  };

  const getFileIcon = (file: FileAttachment) => {
    if (file.type.startsWith("image/")) return <ImageIcon className="w-4 h-4 text-sky-600" />;
    if (file.name.endsWith(".csv") || file.name.endsWith(".xlsx")) return <FileSpreadsheet className="w-4 h-4 text-emerald-600" />;
    return <FileText className="w-4 h-4 text-[#0066FE]" />;
  };

  if (!isAllowedAI) {
    return (
      <div className="max-w-2xl mx-auto py-16 px-4 text-center">
        <div className="w-16 h-16 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center mx-auto mb-5 shadow-xs">
          <ShieldAlert className="w-8 h-8" />
        </div>
        <h1 className="text-xl font-bold text-[#0B192C] mb-2">
          Akses AI Asisten Dibatasi
        </h1>
        <p className="text-sm text-[#586E89] max-w-md mx-auto mb-6 leading-relaxed">
          Asisten AI (Nala) hanya bisa diakses oleh <strong className="text-[#0B192C]">Owner</strong> dan <strong className="text-[#0B192C]">Finance Manager</strong>.
        </p>
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 max-w-sm mx-auto mb-6 text-left">
          <div className="flex justify-between py-1 border-b border-slate-200">
            <span className="text-slate-400">Akun Anda:</span>
            <span className="font-semibold text-slate-800">{authorizedRecord?.name || "Pengguna"}</span>
          </div>
          <div className="flex justify-between py-1 border-b border-slate-200">
            <span className="text-slate-400">Role Pengguna:</span>
            <span className="font-semibold text-amber-700">{userRole}</span>
          </div>
          <div className="flex justify-between py-1">
            <span className="text-slate-400">Status Izin AI:</span>
            <span className="font-semibold text-rose-600">Akses Dibatasi</span>
          </div>
        </div>
        <div className="flex items-center justify-center gap-3">
          <Link
            href="/"
            className="px-4 py-2 text-xs font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800 transition shadow-xs"
          >
            Kembali ke Dashboard
          </Link>
          <Link
            href="/pengguna"
            className="px-4 py-2 text-xs font-semibold rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 transition shadow-xs"
          >
            Lihat Profil & Wewenang
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className="max-w-4xl mx-auto flex flex-col h-[calc(100vh-5rem)] relative"
    >
      {/* Hidden file input */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileSelect}
        accept="image/*,.pdf,.csv,.xlsx,.xls,.txt,.json"
        className="hidden"
      />

      {/* Drag & Drop Visual Overlay */}
      {isDragging && (
        <div className="absolute inset-0 bg-[#0066FE]/10 backdrop-blur-xs border-2 border-dashed border-[#0066FE] rounded-2xl z-50 flex flex-col items-center justify-center pointer-events-none">
          <div className="w-16 h-16 rounded-full bg-white shadow-md flex items-center justify-center text-[#0066FE] mb-3">
            <Paperclip className="w-7 h-7 animate-bounce" />
          </div>
          <div className="text-base font-semibold text-[#0B192C]">
            Lepaskan berkas di sini
          </div>
          <p className="text-xs text-[#586E89] mt-1">
            Mendukung foto struk, invoice PDF, CSV mutasi bank, atau Excel
          </p>
        </div>
      )}

      {/* Top Header Bar - Minimalist & Integrated */}
      <div className="flex items-center justify-between pb-3 mb-2 border-b border-[#E2E8F0]">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-white border border-[#E2E8F0] text-[#0066FE] flex items-center justify-center font-bold text-xs shadow-xs">
            <Bot className="w-4 h-4 text-[#0066FE]" />
          </div>
          <div>
            <h1 className="text-sm font-semibold text-[#0B192C] leading-none flex items-center gap-2 flex-wrap">
              <span>Nala AI</span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                <span
                  className="h-1.5 w-1.5 rounded-full shrink-0"
                  style={{ backgroundColor: activeWorkspace.color || "#0369A1" }}
                />
                <span>{activeWorkspace.name}</span>
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                  userRole === "Owner"
                    ? "border-sky-200 bg-sky-50 text-sky-700"
                    : "border-amber-200 bg-amber-50 text-amber-700"
                }`}
                title={getAiRolePolicySummary(userRole)}
              >
                <span>{userRole === "Owner" ? "Owner · Akses Penuh" : `${userRole} · Akses Terbatas`}</span>
              </span>
            </h1>
            <p className="text-[11px] text-[#586E89] mt-0.5">
              Asia Plastik · Versi {activeWorkspace.name} · Izin mengikuti role {userRole}
            </p>
          </div>
        </div>

        <button
          onClick={clearChat}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs text-[#586E89] hover:text-[#0B192C] hover:bg-slate-100 rounded-md transition"
          title="Mulai obrolan baru"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset</span>
        </button>
      </div>

      {/* Messages Thread (Scrollable Canvas) */}
      <div className="flex-1 overflow-y-auto px-1 py-4 space-y-5">
        {messages.map((msg) => {
          const isUser = msg.role === "user";
          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3.5 shadow-[0_1px_2px_rgba(11,25,44,0.04)] ${
                  isUser
                    ? "bg-[#EBF3FE] border border-[#CDE1FE] text-[#0B192C] rounded-br-xs"
                    : "bg-white border border-[#DCE7F5] text-[#0F172A] rounded-bl-xs"
                }`}
              >
                {/* File Attachment Card if user uploaded a file */}
                {msg.file && (
                  <div
                    className={`flex items-center gap-2.5 p-2.5 mb-2.5 rounded-xl border text-xs ${
                      isUser
                        ? "bg-white/90 border-[#BFD9FE] text-[#0B192C]"
                        : "bg-slate-50 border-slate-200 text-slate-800"
                    }`}
                  >
                    <div className="p-1.5 bg-white rounded-lg shadow-xs shrink-0">
                      {getFileIcon(msg.file)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-medium truncate">{msg.file.name}</div>
                      <div className="text-[10px] text-[#586E89]">
                        {(msg.file.size / 1024).toFixed(1)} KB • Berkas Terlampir
                      </div>
                    </div>
                  </div>
                )}

                {/* Hermes-Style Thought Process Accordion */}
                {msg.reasoning && (
                  <div className="mb-3 rounded-lg border border-slate-200/80 bg-slate-50/70 text-xs overflow-hidden">
                    <button
                      type="button"
                      onClick={() => toggleReasoning(msg.id)}
                      className="w-full px-3 py-1.5 flex items-center justify-between text-left hover:bg-slate-100/60 transition group"
                    >
                      <div className="flex items-center gap-1.5 text-slate-500 font-mono text-[11px]">
                        <span>Thought for {msg.thinkingDuration || 2}s</span>
                      </div>
                      {expandedReasoning[msg.id] ? (
                        <ChevronUp className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-600 transition" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-600 transition" />
                      )}
                    </button>

                    {expandedReasoning[msg.id] && (
                      <div className="px-3 py-2.5 bg-white text-slate-600 font-mono text-[11px] leading-relaxed border-t border-slate-200/70 max-h-56 overflow-y-auto whitespace-pre-wrap">
                        {msg.reasoning}
                      </div>
                    )}
                  </div>
                )}

                {/* MCP Tool Execution Indicator */}
                {msg.toolCalls && msg.toolCalls.length > 0 && (
                  <div className="space-y-1.5 mb-3">
                    {msg.toolCalls.map((tc, idx) => {
                      const toolKey = `${msg.id}-${idx}`;
                      const isExpanded = expandedTools[toolKey];
                      return (
                        <div
                          key={idx}
                          className="rounded-lg border border-blue-200/80 bg-blue-50/70 text-xs overflow-hidden"
                        >
                          <button
                            type="button"
                            onClick={() => toggleToolDetail(toolKey)}
                            className="w-full px-3 py-1.5 flex items-center justify-between text-left hover:bg-blue-100/60 transition"
                          >
                            <div className="flex items-center gap-2">
                              <Zap className="w-3.5 h-3.5 text-amber-500" />
                              <span className="font-mono font-medium text-blue-900 text-[11px]">
                                mcp.{tc.name}()
                              </span>
                              <span className="text-[10px] text-blue-700 font-medium">
                                Selesai
                              </span>
                            </div>
                            {isExpanded ? (
                              <ChevronUp className="w-3.5 h-3.5 text-[#586E89]" />
                            ) : (
                              <ChevronDown className="w-3.5 h-3.5 text-[#586E89]" />
                            )}
                          </button>

                          {isExpanded && (
                            <div className="p-2.5 bg-slate-50 text-slate-800 font-mono text-[11px] overflow-x-auto border-t border-blue-200/60 max-h-44">
                              <pre className="text-slate-700">
                                {JSON.stringify(tc.result, null, 2)}
                              </pre>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Message Text Content */}
                {msg.content && (
                  <FormattedMessage content={msg.content} isUser={isUser} />
                )}

                {/* Footer timestamp & copy button */}
                <div
                  className={`flex items-center justify-between gap-3 mt-2 pt-1.5 text-[11px] ${
                    isUser
                      ? "text-slate-400 border-t border-slate-700/60"
                      : "text-[#8C9BAE] border-t border-[#F1F5F9]"
                  }`}
                >
                  <div>
                    {!isUser && (
                      <button
                        onClick={() => handleCopy(msg.id, msg.content)}
                        className="hover:text-[#0066FE] p-0.5 rounded transition"
                        title="Salin jawaban"
                      >
                        {copiedId === msg.id ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    )}
                  </div>
                  <span>{msg.timestamp}</span>
                </div>
              </div>
            </div>
          );
        })}

        {/* Typing indicator */}
        {isLoading && (
          <div className="flex items-start gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-white border border-[#DCE7F5] text-[#0066FE] flex items-center justify-center font-bold text-xs shadow-xs">
              <Bot className="w-4 h-4 text-[#0066FE]" />
            </div>
            <div className="bg-white border border-[#DCE7F5] rounded-2xl rounded-bl-xs px-4 py-3 shadow-[0_1px_2px_rgba(11,25,44,0.04)]">
              <div className="flex items-center gap-2 text-xs text-[#586E89]">
                <span className="font-medium text-[#0066FE]">
                  Nala sedang menganalisis data...
                </span>
                <div className="flex items-center gap-1">
                  <span className="w-1.5 h-1.5 bg-[#0066FE] rounded-full animate-bounce [animation-delay:-0.3s]" />
                  <span className="w-1.5 h-1.5 bg-[#0066FE] rounded-full animate-bounce [animation-delay:-0.15s]" />
                  <span className="w-1.5 h-1.5 bg-[#0066FE] rounded-full animate-bounce" />
                </div>
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Suggestion Prompt Chips (Show when few messages) */}
      {messages.length <= 2 && (
        <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none py-2 mb-2">
          {SUGGESTED_PROMPTS.map((prompt, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => handleSendMessage(prompt)}
              disabled={isLoading}
              className="text-xs px-3 py-1.5 rounded-full bg-white hover:bg-slate-50 border border-[#DCE7F5] text-[#475E78] hover:text-[#0B192C] font-medium shrink-0 transition shadow-2xs"
            >
              {prompt}
            </button>
          ))}
        </div>
      )}

      {/* Attached File Preview Chip before sending */}
      {attachedFile && (
        <div className="flex items-center justify-between p-2.5 mb-2 bg-blue-50/90 border border-blue-200 rounded-xl text-xs text-[#0B192C]">
          <div className="flex items-center gap-2 min-w-0">
            <div className="p-1 bg-white rounded-md shadow-2xs shrink-0">
              {getFileIcon(attachedFile)}
            </div>
            <div className="truncate font-medium">{attachedFile.name}</div>
            <span className="text-[11px] text-[#586E89] shrink-0">
              ({(attachedFile.size / 1024).toFixed(1)} KB)
            </span>
          </div>

          <button
            type="button"
            onClick={() => setAttachedFile(null)}
            className="p-1 text-[#586E89] hover:text-red-600 rounded-md transition"
            title="Hapus lampiran"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Input Box - Pure & Clean */}
      <div className="border border-[#CBD5E1] focus-within:border-[#0066FE] focus-within:ring-2 focus-within:ring-[#0066FE]/20 rounded-2xl bg-white p-2 shadow-xs transition mb-2">
        <textarea
          ref={textareaRef}
          rows={1}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Tanyakan keuangan, stok gudang, atau unggah struk & faktur..."
          className="w-full max-h-36 min-h-[38px] px-2.5 py-1.5 bg-transparent text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none resize-none leading-relaxed"
        />

        <div className="flex items-center justify-between pt-1 border-t border-slate-100">
          <div className="flex items-center gap-1 text-xs text-[#586E89]">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[#475E78] hover:text-[#0066FE] hover:bg-slate-100 transition font-medium"
              title="Unggah Struk, Faktur, atau CSV Mutasi"
            >
              <Paperclip className="w-4 h-4" />
              <span>Lampirkan Berkas</span>
            </button>
            <span className="text-[11px] text-[#94A3B8] hidden sm:inline">
              (Bisa drag & drop berkas langsung)
            </span>
          </div>

          <button
            type="button"
            onClick={() => handleSendMessage()}
            disabled={(!input.trim() && !attachedFile) || isLoading}
            className="h-8 px-4 bg-[#0066FE] hover:bg-[#0052CC] disabled:opacity-40 text-white font-medium text-xs rounded-lg shadow-xs transition flex items-center justify-center gap-1.5 shrink-0"
          >
            <span>Kirim</span>
            <Send className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
