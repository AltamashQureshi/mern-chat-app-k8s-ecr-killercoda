import React from 'react';
import { useAuth } from '../context/AuthContext';

const initials = (name) => (name || '??').slice(0, 2).toUpperCase();

export default function Sidebar({ onlineUsers, currentRoom, memberCount, isConnected }) {
  const { user, logout } = useAuth();

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div className="sidebar-brand"><span className="brand-bolt">⚡</span> Volt Chat</div>
        <div className={`connection-dot ${isConnected ? 'online' : 'offline'}`} />
      </div>

      <div className="sidebar-rooms">
        <div className="section-label">Rooms</div>
        <div className="room-item active">
          <span className="room-hash">#</span>
          <span className="room-name">{currentRoom}</span>
          <span className="room-count">{memberCount}</span>
        </div>
      </div>

      <div className="sidebar-users">
        <div className="section-label">
          Online — {onlineUsers.filter(u => u._id !== user?._id).length}
        </div>
        {onlineUsers.filter(u => u._id !== user?._id).map(u => (
          <div key={u._id} className="user-item">
            <div className="user-avatar-wrap">
              <div className="user-avatar" style={{ background: u.avatar || '#4ECDC4' }}>
                {initials(u.username)}
              </div>
              <div className="online-indicator" />
            </div>
            <span className="user-name">{u.username}</span>
          </div>
        ))}
        {onlineUsers.filter(u => u._id !== user?._id).length === 0 && (
          <div className="empty-state">No other users online</div>
        )}
      </div>

      <div className="sidebar-footer">
        <div className="current-user">
          <div className="user-avatar" style={{ background: user?.avatar || '#FF6B6B' }}>
            {initials(user?.username)}
          </div>
          <div className="user-info">
            <span className="username">{user?.username}</span>
            <span className="user-status">● Online</span>
          </div>
        </div>
        <button className="logout-btn" onClick={logout} title="Sign out">⏏</button>
      </div>
    </aside>
  );
}
