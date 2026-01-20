"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import { useSocket } from "@/components/SocketContext";
import { useSession } from "next-auth/react";
import { X, Send, Reply, Users, Loader2, MessageCircle, ChevronDown, ChevronUp, AlertTriangle, Search, Check, CheckCheck, Info } from "lucide-react";

interface ChatMessage {
  _id: string;
  sender: { _id: string; name: string; role: string; badges?: string[] } | string;
  senderName?: string;
  senderRole?: string;
  content: string;
  replyTo?: string;
  replyToContent?: string;
  seenBy?: { userId: string; seenAt: string }[];
  createdAt: string;
}

interface ChatMember {
  _id: string;
  name: string;
  email: string;
  role: string;
  badges?: string[];
}

interface HarassmentChatPanelProps {
  postId: string;
  onClose: () => void;
}

export default function HarassmentChatPanel({ postId, onClose }: HarassmentChatPanelProps) {
  const { data: session } = useSession();
  const { socket } = useSocket();
  
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [members, setMembers] = useState<ChatMember[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [replyingTo, setReplyingTo] = useState<ChatMessage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [typingUser, setTypingUser] = useState<string | null>(null);
  const [showMembers, setShowMembers] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [showSeenDetails, setShowSeenDetails] = useState<string | null>(null);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Helper function to highlight search matches in text
  const highlightText = (text: string, query: string) => {
    if (!query.trim()) return text;
  
    // Function to escape HTML
    const escape = (str: string) => 
      str.replace(/&/g, "&amp;")
         .replace(/</g, "&lt;")
         .replace(/>/g, "&gt;")
         .replace(/"/g, "&quot;")
         .replace(/'/g, "&#039;");

    // Split by query first
    const parts = text.split(new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi'));
    
    return parts.map((part) => {
      if (part.toLowerCase() === query.toLowerCase()) {
        // Highlighting the match - we still escape it to be safe, though usually it's plain text
        return `<mark class="bg-amber-200 text-slate-900 px-0.5 rounded">${escape(part)}</mark>`;
      }
      return escape(part);
    }).join('');
  };
  // Get sender info from message
  const getSenderInfo = (msg: ChatMessage) => {
    if (typeof msg.sender === "object" && msg.sender !== null) {
      return { name: msg.sender.name, role: msg.sender.role };
    }
    return { name: msg.senderName || "Unknown", role: msg.senderRole || "USER" };
  };

  const isOwnMessage = (msg: ChatMessage) => {
    const senderId = typeof msg.sender === "object" ? msg.sender._id : msg.sender;
    return String(senderId) === String(session?.user?.id);
  };

  // Filter messages based on search query
  const filteredMessages = useMemo(() => {
    if (!searchQuery.trim()) return messages;
    
    const query = searchQuery.toLowerCase();
    return messages.filter((msg) => {
      const content = msg.content.toLowerCase();
      const senderInfo = getSenderInfo(msg);
      const senderName = senderInfo.name.toLowerCase();
      
      return content.includes(query) || senderName.includes(query);
    });
  }, [messages, searchQuery]);

  // Focus search input when searching starts
  useEffect(() => {
    if (isSearching) {
      setTimeout(() => searchInputRef.current?.focus(), 100);
    } else {
      setSearchQuery("");
    }
  }, [isSearching]);

  // Fetch chat on mount
  useEffect(() => {
    async function fetchChat() {
      try {
        const res = await fetch(`/api/harassment/${postId}/chat`);
        const data = await res.json();
        
        if (!res.ok) {
          setError(data.error || "Failed to load chat");
          return;
        }

        if (data.chat?.messages) {
          setMessages(data.chat.messages);
        }
        if (data.members) {
          setMembers(data.members);
        }

        // Mark messages as seen when chat is loaded
        markAsSeen();
      } catch (error) {
        console.error("Failed to fetch chat:", error);
      } finally {
        setLoading(false);
      }
    }
    
    fetchChat();
  }, [postId]);

  const markAsSeen = async () => {
    try {
      await fetch(`/api/harassment/${postId}/chat/seen`, { method: "POST" });
    } catch (err) {
      console.error("Failed to mark as seen:", err);
    }
  };

  // Socket.IO listeners
  useEffect(() => {
    if (!socket) return;

    // Join the chat room
    socket.emit("join-harassment-chat", postId);

    // Listen for new messages
    const handleNewMessage = (data: { postId: string; message: ChatMessage }) => {
      if (data.postId === postId) {
        setMessages(prev => [...prev, data.message]);
        
        // Mark as seen if we are actively in the chat
        if (session?.user?.id !== (typeof data.message.sender === 'object' ? data.message.sender._id : data.message.sender)) {
          markAsSeen();
        }
      }
    };

    // Listen for seen events
    const handleSeen = (data: { postId: string; userId: string; seenAt: string }) => {
      if (data.postId === postId) {
        setMessages(prev => prev.map(msg => {
          const currentSeenBy = msg.seenBy || [];
          // If this user already saw it, skip
          if (currentSeenBy.some(s => String(s.userId) === String(data.userId))) return msg;
          
          return {
            ...msg,
            seenBy: [...currentSeenBy, { userId: data.userId, seenAt: data.seenAt }]
          };
        }));
      }
    };

    // Listen for typing indicators
    const handleTyping = (data: { userId: string; userName: string }) => {
      if (data.userId !== session?.user?.id) {
        setTypingUser(data.userName);
        setTimeout(() => setTypingUser(null), 2000);
      }
    };

    socket.on("new-harassment-message", handleNewMessage);
    socket.on("messages-seen", handleSeen);
    socket.on("user-typing", handleTyping);

    return () => {
      socket.emit("leave-harassment-chat", postId);
      socket.off("new-harassment-message", handleNewMessage);
      socket.off("messages-seen", handleSeen);
      socket.off("user-typing", handleTyping);
    };
  }, [socket, postId, session?.user?.id]);

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Handle Escape key to close
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  // Send message
  const handleSend = async () => {
    if (!newMessage.trim() || sending) return;

    setSending(true);
    try {
      const res = await fetch(`/api/harassment/${postId}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: newMessage.trim(),
          replyTo: replyingTo?._id || null,
        }),
      });

      if (res.ok) {
        setNewMessage("");
        setReplyingTo(null);
        inputRef.current?.focus();
      }
    } catch (error) {
      console.error("Failed to send message:", error);
    } finally {
      setSending(false);
    }
  };

  // Emit typing event
  const handleTyping = () => {
    if (socket && session?.user) {
      socket.emit("typing-harassment", {
        postId,
        userId: session.user.id,
        userName: session.user.name,
      });
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="w-full max-w-2xl h-[80vh] bg-white rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="bg-slate-900 text-white p-4 flex items-center justify-between min-h-[72px]">
          {!isSearching ? (
            <>
              <div className="flex items-center gap-3">
                <div className="p-2 bg-white/10 rounded-lg">
                  <MessageCircle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold">Case Discussion</h3>
                  <p className="text-xs text-slate-400">Post ID: {postId.slice(-8)}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setIsSearching(true)}
                  className="p-2 cursor-pointer hover:bg-white/10 rounded-lg transition-colors text-slate-400 hover:text-white"
                  title="Search messages"
                >
                  <Search className="w-5 h-5" />
                </button>
                <button
                  onClick={onClose}
                  className="p-2 cursor-pointer hover:bg-white/10 rounded-lg transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center gap-3 animate-in fade-in slide-in-from-right-4 duration-300">
              <div className="relative flex-1">
                <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">
                  <Search className="w-4 h-4 text-slate-400" />
                </div>
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") setIsSearching(false);
                  }}
                  placeholder="Search messages..."
                  className="w-full pl-10 pr-10 py-2 bg-white/10 border border-white/20 rounded-lg text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent transition-all"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery("")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 cursor-pointer hover:bg-white/10 rounded transition-colors"
                  >
                    <X className="w-3.5 h-3.5 text-slate-400" />
                  </button>
                )}
              </div>
              <button
                onClick={() => setIsSearching(false)}
                className="text-sm font-medium text-slate-400 hover:text-white transition-colors cursor-pointer px-2"
              >
                Cancel
              </button>
            </div>
          )}
        </div>

        {/* Search Results Count (Only when searching) */}
        {isSearching && searchQuery && (
          <div className="bg-amber-50 border-b border-amber-100 px-4 py-1.5 flex justify-between items-center animate-in slide-in-from-top duration-200">
            <span className="text-[10px] font-bold text-amber-700 uppercase tracking-tight">
              {filteredMessages.length} message{filteredMessages.length !== 1 ? 's' : ''} found
            </span>
          </div>
        )}

        {/* Members Strip - Compact & Expandable */}
        <div className="bg-slate-50 border-b border-slate-200">
          <button
            onClick={() => setShowMembers(!showMembers)}
            className="w-full cursor-pointer px-4 py-2 flex items-center justify-between hover:bg-slate-100 transition-colors"
          >
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-slate-400 shrink-0" />
              <span className="text-xs font-medium text-slate-500 shrink-0">Members:</span>
              {/* Stacked Avatars */}
              <div className="flex -space-x-2">
                {members.slice(0, 6).map((m, i) => (
                  <div
                    key={m._id}
                    className="w-6 h-6 rounded-full bg-slate-200 border-2 border-white flex items-center justify-center text-[9px] font-bold uppercase"
                    style={{ zIndex: 10 - i }}
                  >
                    {m.name.charAt(0)}
                  </div>
                ))}
                {members.length > 6 && (
                  <div className="w-6 h-6 rounded-full bg-slate-900 text-white border-2 border-white flex items-center justify-center text-[9px] font-bold">
                    +{members.length - 6}
                  </div>
                )}
              </div>
              <span className="text-[10px] text-slate-400 ml-1">({members.length})</span>
            </div>
            {showMembers ? (
              <ChevronUp className="w-4 h-4 text-slate-400" />
            ) : (
              <ChevronDown className="w-4 h-4 text-slate-400" />
            )}
          </button>
          
          {/* Expanded Member List */}
          {showMembers && (
            <div className="px-4 pb-3 max-h-32 overflow-y-auto">
              <div className="flex flex-wrap gap-1.5">
                {members.map((m) => (
                  <span
                    key={m._id}
                    className="px-2 py-1 bg-white border border-slate-200 rounded-full text-[10px] font-medium text-slate-600"
                  >
                    {m.name.split(" ")[0]}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50">
          {loading && (
            <div className="flex items-center justify-center h-full">
              <Loader2 className="w-8 h-8 text-slate-300 animate-spin" />
            </div>
          )}

          {error && (
            <div className="flex flex-col items-center justify-center h-full text-center px-6">
              <AlertTriangle className="w-12 h-12 text-red-400 mb-3" />
              <p className="text-slate-800 font-bold">Access Denied</p>
              <p className="text-sm text-slate-500 mt-1">{error}</p>
              <button 
                onClick={onClose}
                className="mt-6 px-4 py-2 bg-slate-900 text-white rounded-lg text-sm font-medium"
              >
                Close Chat
              </button>
            </div>
          )}

          {!loading && !error && messages.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full text-center">
              <MessageCircle className="w-12 h-12 text-slate-200 mb-3" />
              <p className="text-slate-400 font-medium">No messages yet</p>
              <p className="text-xs text-slate-300">Start the discussion about this case.</p>
            </div>
          )}

          {!loading && !error && searchQuery && filteredMessages.length === 0 && messages.length > 0 && (
            <div className="flex flex-col items-center justify-center h-full text-center">
              <Search className="w-12 h-12 text-slate-200 mb-3" />
              <p className="text-slate-400 font-medium">No messages found</p>
              <p className="text-xs text-slate-300">Try a different search term.</p>
            </div>
          )}

          {filteredMessages.map((msg) => {
            const { name, role } = getSenderInfo(msg);
            const own = isOwnMessage(msg);
            
            return (
              <div
                key={msg._id}
                className={`flex ${own ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[75%] rounded-2xl px-4 py-2.5 ${
                    own
                      ? "bg-slate-900 text-white rounded-br-md"
                      : "bg-white border border-slate-200 rounded-bl-md"
                  }`}
                >
                  {/* Reply Preview */}
                  {msg.replyToContent && (
                    <div
                      className={`text-xs mb-2 px-2 py-1 rounded border-l-2 ${
                        own
                          ? "bg-white/10 border-white/30 text-white/70"
                          : "bg-slate-50 border-slate-300 text-slate-500"
                      }`}
                    >
                      <Reply className="w-3 h-3 inline mr-1" />
                      {msg.replyToContent}
                    </div>
                  )}

                  {/* Sender Name (not for own messages) */}
                  {!own && (
                    <p className="text-xs font-bold text-slate-900 mb-1 flex items-center gap-1">
                      {name}
                      <span className="text-[10px] font-normal text-slate-400">
                        {role === "OWNER" ? "Owner" : role === "SUPER_ADMIN" ? "Admin" : "HC"}
                      </span>
                    </p>
                  )}

                  {/* Message Content */}
                  {searchQuery ? (
                    <p 
                      className={`text-sm ${own ? "text-white" : "text-slate-700"}`}
                      dangerouslySetInnerHTML={{ __html: highlightText(msg.content, searchQuery) }}
                    />
                  ) : (
                    <p className={`text-sm ${own ? "text-white" : "text-slate-700"}`}>
                      {msg.content}
                    </p>
                  )}

                  {/* Timestamp & Reply Button & Seen Status */}
                  <div className={`flex items-center justify-between mt-1 gap-3`}>
                    <div className="flex items-center gap-1.5">
                      <span className={`text-[10px] ${own ? "text-white/50" : "text-slate-400"}`}>
                        {new Date(msg.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </span>
                      
                      {own && (
                        <div className="flex items-center gap-1">
                          <div className="flex items-center">
                            {(() => {
                              const activeSeenCount = (msg.seenBy || []).filter(s => 
                                members.some(m => String(m._id) === String(s.userId))
                              ).length;
                              
                              if (activeSeenCount >= members.length && members.length > 0) {
                                return <CheckCheck className="w-3.5 h-3.5 text-blue-400" />;
                              } else if (activeSeenCount > 1) {
                                return <CheckCheck className="w-3.5 h-3.5 text-white/40" />;
                              } else {
                                return <Check className="w-3.5 h-3.5 text-white/30" />;
                              }
                            })()}
                          </div>
                          
                          {(() => {
                            const activeSeenCount = (msg.seenBy || []).filter(s => 
                              members.some(m => String(m._id) === String(s.userId))
                            ).length;
                            
                            return activeSeenCount > 0 && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setShowSeenDetails(showSeenDetails === msg._id ? null : msg._id);
                                }}
                                className={`p-0.5 rounded-full transition-colors cursor-pointer ${
                                  showSeenDetails === msg._id ? "bg-white/20 text-white" : "text-white/30 hover:text-white/60"
                                }`}
                                title={`Seen by ${activeSeenCount} active members`}
                              >
                                <Info className="w-3 h-3" />
                              </button>
                            );
                          })()}
                        </div>
                      )}
                    </div>
                    
                    {!own && (
                      <button
                        onClick={() => setReplyingTo(msg)}
                        className="text-xs cursor-pointer text-slate-400 hover:text-slate-600 flex items-center gap-1"
                      >
                        <Reply className="w-3 h-3" /> Reply
                      </button>
                    )}
                  </div>

                           {own && showSeenDetails === msg._id && (
                            (() => {
                              const activeSeen = (msg.seenBy || []).filter(s => 
                                members.some(m => String(m._id) === String(s.userId))
                              );
                              
                              if (activeSeen.length === 0) return null;

                              return (
                                <div className="mt-3 pt-2 border-t border-white/10 animate-in fade-in slide-in-from-top-2 duration-200">
                                  <p className="text-[9px] font-bold text-white/40 uppercase tracking-widest mb-2">Seen By</p>
                                  <div className="space-y-1.5 px-0.5">
                                    {activeSeen.map((seen) => {
                                      const member = members.find(m => String(m._id) === String(seen.userId));
                                      if (!member) return null;
                                      return (
                                        <div key={seen.userId} className="flex items-center justify-between text-[10px]">
                                          <span className="text-white/80 font-medium">{member.name}</span>
                                          <span className="text-white/40 text-[9px]">
                                            {new Date(seen.seenAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                                          </span>
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>
                              );
                            })()
                          )}
                </div>
              </div>
            );
          })}
          
          {/* Typing Indicator - Fixed height to prevent scroll flicker */}
          <div className="h-5">
            {typingUser && (
              <span className="text-xs text-slate-400 italic animate-pulse">
                {typingUser} is typing...
              </span>
            )}
          </div>
          
          <div ref={messagesEndRef} />
        </div>

        {/* Reply Preview */}
        {replyingTo && (
          <div className="bg-slate-100 border-t border-slate-200 px-4 py-2 flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm text-slate-600">
              <Reply className="w-4 h-4" />
              <span>Replying to: </span>
              <span className="font-medium truncate max-w-[200px]">
                {replyingTo.content.substring(0, 50)}...
              </span>
            </div>
            <button
              onClick={() => setReplyingTo(null)}
              className="p-1 cursor-pointer hover:bg-slate-200 rounded"
            >
              <X className="w-4 h-4 text-slate-400" />
            </button>
          </div>
        )}

        {/* Input Area */}
        <div className="border-t border-slate-200 p-4 bg-white">
          <div className="flex items-center gap-3">
            <input
              ref={inputRef}
              type="text"
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              onKeyDown={(e) => {
                handleTyping();
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              placeholder="Type your message..."
              className="flex-1 px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent transition-all"
            />
            <button
              onClick={handleSend}
              disabled={!newMessage.trim() || sending}
              className="p-3 cursor-pointer bg-slate-900 text-white rounded-xl hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {sending ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <Send className="w-5 h-5" />
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
