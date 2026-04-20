import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';

const REACTIONS = ['👍','❤️','😂','😮','😢','🔥'];
const initials  = (name) => (name || '??').slice(0, 2).toUpperCase();
const fmtTime   = (d)    => new Date(d).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

export default function Message({ message, onReact }) {
  const { user } = useAuth();
  const [hover, setHover] = useState(false);

  if (message.type === 'system') {
    return <div className="msg-system"><span>{message.content}</span></div>;
  }

  const isOwn = message.sender?._id === user?._id;

  return (
    <div className={`msg-wrapper ${isOwn ? 'own' : 'other'}`}>
      {!isOwn && (
        <div className="msg-avatar" style={{ background: message.sender?.avatar || '#4ECDC4' }}>
          {initials(message.sender?.username)}
        </div>
      )}

      <div className="msg-content-wrapper">
        {!isOwn && <div className="msg-username">{message.sender?.username}</div>}

        <div className={`msg-bubble ${isOwn ? 'own' : 'other'}`}
          onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}>
          <p className="msg-text">{message.content}</p>
          <span className="msg-time">{fmtTime(message.createdAt)}</span>

          {hover && (
            <div className="reaction-picker">
              {REACTIONS.map(e => (
                <button key={e} className="reaction-btn"
                  onClick={() => onReact(message._id, e)}>{e}</button>
              ))}
            </div>
          )}
        </div>

        {message.reactions?.length > 0 && (
          <div className="msg-reactions">
            {message.reactions.map((r, i) => (
              <button key={i} className="reaction-chip"
                onClick={() => onReact(message._id, r.emoji)}>
                {r.emoji} {r.users.length}
              </button>
            ))}
          </div>
        )}
      </div>

      {isOwn && (
        <div className="msg-avatar own" style={{ background: message.sender?.avatar || '#FF6B6B' }}>
          {initials(message.sender?.username)}
        </div>
      )}
    </div>
  );
}
