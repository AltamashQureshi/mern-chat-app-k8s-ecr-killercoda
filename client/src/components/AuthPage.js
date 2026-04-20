import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';

export default function AuthPage() {
  const { login, register } = useAuth();
  const [isLogin, setIsLogin] = useState(true);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError]     = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError(''); setLoading(true);
    try {
      isLogin ? await login(username, password) : await register(username, password);
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong');
    } finally { setLoading(false); }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <div className="auth-brand">
          <div className="brand-icon">⚡</div>
          <h1>Volt Chat</h1>
          <p>Real-time messaging, electrified</p>
        </div>

        <div className="auth-tabs">
          <button className={`tab${isLogin ? ' active' : ''}`}
            onClick={() => { setIsLogin(true); setError(''); }}>Sign In</button>
          <button className={`tab${!isLogin ? ' active' : ''}`}
            onClick={() => { setIsLogin(false); setError(''); }}>Register</button>
        </div>

        <form onSubmit={submit} className="auth-form">
          <div className="input-group">
            <label>Username</label>
            <input value={username} onChange={e => setUsername(e.target.value)}
              placeholder="Enter username" required minLength={3} maxLength={20}
              autoComplete="username" />
          </div>
          <div className="input-group">
            <label>Password</label>
            <input type="password" value={password} onChange={e => setPassword(e.target.value)}
              placeholder="Enter password" required minLength={6}
              autoComplete={isLogin ? 'current-password' : 'new-password'} />
          </div>

          {error && <div className="auth-error">{error}</div>}

          <button type="submit" className="auth-submit" disabled={loading}>
            {loading ? '...' : isLogin ? 'Sign In' : 'Create Account'}
          </button>
        </form>

        <p className="auth-switch">
          {isLogin ? "Don't have an account? " : 'Already have an account? '}
          <button className="link-btn" onClick={() => { setIsLogin(!isLogin); setError(''); }}>
            {isLogin ? 'Register' : 'Sign In'}
          </button>
        </p>
      </div>
    </div>
  );
}
