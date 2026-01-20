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
        return `<mark class="bg-accent/30 text-foreground px-0.5 rounded">${escape(part)}</mark>`;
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm p-4">
      <div className="w-full max-w-2xl h-[80vh] bg-card rounded-2xl shadow-2xl flex flex-col overflow-hidden border border-border">
        {/* Header */}
        <div className="bg-primary text-primary-foreground p-4 flex items-center justify-between min-h-[72px]">
          {!isSearching ? (
            <>
              <div className="flex items-center gap-3">
                <div className="p-2 bg-primary-foreground/10 rounded-lg">
                  <MessageCircle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold">Case Discussion</h3>
                  <p className="text-xs opacity-70">Post ID: {postId.slice(-8)}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setIsSearching(true)}
                  className="p-2 cursor-pointer hover:bg-primary-foreground/10 rounded-lg transition-colors text-primary-foreground/70 hover:text-primary-foreground"
                  title="Search messages"
                >
                  <Search className="w-5 h-5" />
                </button>
                <button
                  onClick={onClose}
                  className="p-2 cursor-pointer hover:bg-primary-foreground/10 rounded-lg transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center gap-3 animate-in fade-in slide-in-from-right-4 duration-300">
              <div className="relative flex-1">
                <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">
                  <Search className="w-4 h-4 text-primary-foreground/50" />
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
                  className="w-full pl-10 pr-10 py-2 bg-primary-foreground/10 border border-primary-foreground/20 rounded-lg text-sm text-primary-foreground placeholder:text-primary-foreground/50 focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent transition-all"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery("")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 cursor-pointer hover:bg-primary-foreground/10 rounded transition-colors"
                  >
                    <X className="w-3.5 h-3.5 text-primary-foreground/50" />
                  </button>
                )}
              </div>
              <button
                onClick={() => setIsSearching(false)}
                className="text-sm font-medium text-primary-foreground/70 hover:text-primary-foreground transition-colors cursor-pointer px-2"
              >
                Cancel
              </button>
            </div>
          )}
        </div>

        {/* Search Results Count (Only when searching) */}
        {isSearching && searchQuery && (
          <div className="bg-accent/10 border-b border-accent/20 px-4 py-1.5 flex justify-between items-center animate-in slide-in-from-top duration-200">
            <span className="text-[10px] font-bold text-accent uppercase tracking-tight">
              {filteredMessages.length} message{filteredMessages.length !== 1 ? 's' : ''} found
            </span>
          </div>
        )}

        {/* Members Strip - Compact & Expandable */}
        <div className="bg-secondary/50 border-b border-border">
          <button
            onClick={() => setShowMembers(!showMembers)}
            className="w-full cursor-pointer px-4 py-2 flex items-center justify-between hover:bg-secondary transition-colors"
          >
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-muted-foreground shrink-0" />
              <span className="text-xs font-medium text-muted-foreground shrink-0">Members:</span>
              {/* Stacked Avatars */}
              <div className="flex -space-x-2">
                {members.slice(0, 6).map((m, i) => (
                  <div
                    key={m._id}
                    className="w-6 h-6 rounded-full bg-secondary border-2 border-card flex items-center justify-center text-[9px] font-bold uppercase text-foreground"
                    style={{ zIndex: 10 - i }}
                  >
                    {m.name.charAt(0)}
                  </div>
                ))}
                {members.length > 6 && (
                  <div className="w-6 h-6 rounded-full bg-primary text-primary-foreground border-2 border-card flex items-center justify-center text-[9px] font-bold">
                    +{members.length - 6}
                  </div>
                )}
              </div>
              <span className="text-[10px] text-muted-foreground ml-1">({members.length})</span>
            </div>
            {showMembers ? (
              <ChevronUp className="w-4 h-4 text-muted-foreground" />
            ) : (
              <ChevronDown className="w-4 h-4 text-muted-foreground" />
            )}
          </button>
          
          {/* Expanded Member List */}
          {showMembers && (
            <div className="px-4 pb-3 max-h-32 overflow-y-auto">
              <div className="flex flex-wrap gap-1.5">
                {members.map((m) => (
                  <span
                    key={m._id}
                    className="px-2 py-1 bg-card border border-border rounded-full text-[10px] font-medium text-muted-foreground"
                  >
                    {m.name.split(" ")[0]}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-background">
          {loading && (
            <div className="flex items-center justify-center h-full">
              <Loader2 className="w-8 h-8 text-muted-foreground/30 animate-spin" />
            </div>
          )}

          {error && (
            <div className="flex flex-col items-center justify-center h-full text-center px-6">
              <AlertTriangle className="w-12 h-12 text-destructive mb-3" />
              <p className="text-foreground font-bold">Access Denied</p>
              <p className="text-sm text-muted-foreground mt-1">{error}</p>
              <button 
                onClick={onClose}
                className="mt-6 px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:opacity-90 transition-opacity cursor-pointer"
              >
                Close Chat
              </button>
            </div>
          )}

          {!loading && !error && messages.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full text-center">
              <MessageCircle className="w-12 h-12 text-muted-foreground/30 mb-3" />
              <p className="text-muted-foreground font-medium">No messages yet</p>
              <p className="text-xs text-muted-foreground/70">Start the discussion about this case.</p>
            </div>
          )}

          {!loading && !error && searchQuery && filteredMessages.length === 0 && messages.length > 0 && (
            <div className="flex flex-col items-center justify-center h-full text-center">
              <Search className="w-12 h-12 text-muted-foreground/30 mb-3" />
              <p className="text-muted-foreground font-medium">No messages found</p>
              <p className="text-xs text-muted-foreground/70">Try a different search term.</p>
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
                      ? "bg-primary text-primary-foreground rounded-br-md shadow-lg shadow-black/5"
                      : "bg-card border border-border rounded-bl-md shadow-sm"
                  }`}
                >
                  {/* Reply Preview */}
                  {msg.replyToContent && (
                    <div
                      className={`text-xs mb-2 px-2 py-1 rounded border-l-2 ${
                        own
                          ? "bg-primary-foreground/10 border-primary-foreground/30 text-primary-foreground/70"
                          : "bg-secondary border-border text-muted-foreground"
                      }`}
                    >
                      <Reply className="w-3 h-3 inline mr-1" />
                      {msg.replyToContent}
                    </div>
                  )}

                  {/* Sender Name (not for own messages) */}
                  {!own && (
                    <p className="text-xs font-bold text-foreground mb-1 flex items-center gap-1">
                      {name}
                      <span className="text-[10px] font-normal text-muted-foreground">
                        {role === "OWNER" ? "Owner" : role === "SUPER_ADMIN" ? "Admin" : "HC"}
                      </span>
                    </p>
                  )}

                  {/* Message Content */}
                  {searchQuery ? (
                    <p 
                      className={`text-sm ${own ? "text-primary-foreground" : "text-foreground"}`}
                      dangerouslySetInnerHTML={{ __html: highlightText(msg.content, searchQuery) }}
                    />
                  ) : (
                    <p className={`text-sm ${own ? "text-primary-foreground" : "text-foreground"}`}>
                      {msg.content}
                    </p>
                  )}

                  {/* Timestamp & Reply Button & Seen Status */}
                  <div className={`flex items-center justify-between mt-1 gap-3`}>
                    <div className="flex items-center gap-1.5">
                      <span className={`text-[10px] ${own ? "text-primary-foreground/50" : "text-muted-foreground"}`}>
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
                                return <CheckCheck className="w-3.5 h-3.5 text-accent" />;
                              } else if (activeSeenCount > 1) {
                                return <CheckCheck className={`w-3.5 h-3.5 ${own ? "text-primary-foreground/40" : "text-muted-foreground/40"}`} />;
                              } else {
                                return <Check className={`w-3.5 h-3.5 ${own ? "text-primary-foreground/30" : "text-muted-foreground/30"}`} />;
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
                                  showSeenDetails === msg._id ? "bg-primary-foreground/20 text-primary-foreground" : "text-primary-foreground/30 hover:text-primary-foreground/60"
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
                        className="text-xs cursor-pointer text-muted-foreground hover:text-foreground flex items-center gap-1"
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
                                <div className="mt-3 pt-2 border-t border-primary-foreground/10 animate-in fade-in slide-in-from-top-2 duration-200">
                                  <p className="text-[9px] font-bold text-primary-foreground/40 uppercase tracking-widest mb-2">Seen By</p>
                                  <div className="space-y-1.5 px-0.5">
                                    {activeSeen.map((seen) => {
                                      const member = members.find(m => String(m._id) === String(seen.userId));
                                      if (!member) return null;
                                      return (
                                        <div key={seen.userId} className="flex items-center justify-between text-[10px]">
                                          <span className="text-primary-foreground/80 font-medium">{member.name}</span>
                                          <span className="text-primary-foreground/40 text-[9px]">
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
              <span className="text-xs text-muted-foreground italic animate-pulse">
                {typingUser} is typing...
              </span>
            )}
          </div>
          
          <div ref={messagesEndRef} />
        </div>

        {/* Reply Preview */}
        {replyingTo && (
          <div className="bg-secondary border-t border-border px-4 py-2 flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Reply className="w-4 h-4" />
              <span>Replying to: </span>
              <span className="font-medium truncate max-w-[200px] text-foreground">
                {replyingTo.content.substring(0, 50)}...
              </span>
            </div>
            <button
              onClick={() => setReplyingTo(null)}
              className="p-1 cursor-pointer hover:bg-secondary-foreground/10 rounded"
            >
              <X className="w-4 h-4 text-muted-foreground" />
            </button>
          </div>
        )}

        {/* Input Area */}
        <div className="border-t border-border p-4 bg-card">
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
              className="flex-1 px-4 py-3 bg-secondary border border-border rounded-xl text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent transition-all"
            />
            <button
              onClick={handleSend}
              disabled={!newMessage.trim() || sending}
              className="p-3 cursor-pointer bg-primary text-primary-foreground rounded-xl hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-lg shadow-black/5"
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
