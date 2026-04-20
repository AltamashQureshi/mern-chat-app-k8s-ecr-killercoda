import React, { useState, useEffect, useRef, useCallback } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../hooks/useSocket';
import Message from './Message';
import Sidebar from './Sidebar';

const API   = process.env.REACT_APP_API_URL || '';
const ROOM  = 'general';
const TYPING_MS = 1500;

export default function ChatApp() {
  const { user, token }                     = useAuth();
  const { isConnected, emit, on }           = useSocket(token);
  const [messages, setMessages]             = useState([]);
  const [input, setInput]                   = useState('');
  const [onlineUsers, setOnlineUsers]       = useState([]);
  const [typingUsers, setTypingUsers]       = useState([]);
  const [memberCount, setMemberCount]       = useState(0);
  const [loading, setLoading]               = useState(true);
  const bottomRef   = useRef(null);
  const typingTimer = useRef(null);
  const isTyping    = useRef(false);

  const scrollBottom = (smooth = true) =>
    bottomRef.current?.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto' });

  // Load history
  useEffect(() => {
    if (!token) return;
    axios.get(`${API}/api/messages/${ROOM}`)
      .then(r => { setMessages(r.data.messages); setLoading(false); setTimeout(() => scrollBottom(false), 50); })
      .catch(() => setLoading(false));
  }, [token]);

  // Socket events
  useEffect(() => {
    if (!isConnected) return;
    emit('room:join', { room: ROOM });

    const unsubs = [
      on('message:new',     msg  => { setMessages(p => [...p, msg]); setTimeout(() => scrollBottom(), 50); }),
      on('message:updated', msg  => setMessages(p => p.map(m => m._id === msg._id ? msg : m))),
      on('users:online',    list => setOnlineUsers(list)),
      on('room:members',    ({ count }) => setMemberCount(count)),
      on('typing:update',   ({ userId, username, isTyping: t }) => {
        if (userId === user?._id) return;
        setTypingUsers(p => t
          ? p.some(u => u.userId === userId) ? p : [...p, { userId, username }]
          : p.filter(u => u.userId !== userId));
      }),
    ];

    return () => {
      unsubs.forEach(fn => fn?.());
      emit('room:leave', { room: ROOM });
    };
  }, [isConnected, emit, on, user]);

  const handleInput = (e) => {
    setInput(e.target.value);
    if (!isTyping.current) { emit('typing:start', { room: ROOM }); isTyping.current = true; }
    clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(() => { emit('typing:stop', { room: ROOM }); isTyping.current = false; }, TYPING_MS);
  };

  const send = (e) => {
    e.preventDefault();
    if (!input.trim() || !isConnected) return;
    clearTimeout(typingTimer.current);
    emit('typing:stop', { room: ROOM }); isTyping.current = false;
    emit('message:send', { content: input.trim(), room: ROOM });
    setInput('');
  };

  const handleReact = useCallback((id, emoji) => emit('message:react', { messageId: id, emoji }), [emit]);

  const typingText = typingUsers.length === 0 ? null
    : typingUsers.length === 1 ? `${typingUsers[0].username} is typing...`
    : `${typingUsers.length} people are typing...`;

  return (
    <div className="chat-layout">
      <Sidebar onlineUsers={onlineUsers} currentRoom={ROOM}
        memberCount={memberCount} isConnected={isConnected} />

      <main className="chat-main">
        <header className="chat-header">
          <div className="chat-header-info">
            <h2><span className="hash">#</span>{ROOM}</h2>
            <span className="header-desc">General discussion — {memberCount} members</span>
          </div>
          <div className={`status-badge ${isConnected ? 'connected' : 'disconnected'}`}>
            {isConnected ? '⚡ Live' : '⚠ Connecting...'}
          </div>
        </header>

        <div className="messages-container">
          {loading ? (
            <div className="loading-messages">
              <div className="pulse-loader"><span/><span/><span/></div>
              <p>Loading messages...</p>
            </div>
          ) : messages.length === 0 ? (
            <div className="empty-chat">
              <div className="empty-icon">⚡</div>
              <h3>No messages yet</h3>
              <p>Be the first to say something!</p>
            </div>
          ) : (
            messages.map(msg => <Message key={msg._id} message={msg} onReact={handleReact} />)
          )}

          {typingText && (
            <div className="typing-indicator">
              <div className="typing-dots"><span/><span/><span/></div>
              <span className="typing-text">{typingText}</span>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        <div className="input-area">
          <form onSubmit={send} className="input-form">
            <input className="message-input" value={input} onChange={handleInput}
              placeholder={isConnected ? `Message #${ROOM}...` : 'Connecting...'}
              disabled={!isConnected} maxLength={2000} />
            <button type="submit" className="send-btn"
              disabled={!input.trim() || !isConnected}>➤</button>
          </form>
          {input.length > 1800 && (
            <div className="char-count">{2000 - input.length} chars remaining</div>
          )}
        </div>
      </main>
    </div>
  );
}
