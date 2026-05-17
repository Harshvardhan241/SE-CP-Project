import { useState, useContext } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';
import { API_BASE_URL } from '../config';
import { AuthContext } from '../context/AuthContext';
import { Building2, LogIn, ArrowLeft } from 'lucide-react';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  
  const navigate = useNavigate();
  const location = useLocation();
  const queryParams = new URLSearchParams(location.search);
  const role = queryParams.get('role') || 'Citizen';
  
  const { login } = useContext(AuthContext);

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await axios.post(`${API_BASE_URL}/api/auth/login`, { email, password, role });
      
      login(res.data);
      if (res.data.role === 'Citizen') navigate('/citizen-dashboard');
      else navigate('/admin-dashboard');
      
    } catch (err) {
      const detailedError = err.response?.data?.message || err.message || 'Authentication failed';
      setError(`Error: ${detailedError}`);
    } finally {
      setLoading(false);
    }
  };

  const handleLegacyLogin = async () => {
    setError('');
    setLoading(true);
    try {
      const res = await axios.post(`${API_BASE_URL}/api/auth/login/legacy`, { role });
      
      login(res.data);
      if (res.data.role === 'Citizen') navigate('/citizen-dashboard');
      else navigate('/admin-dashboard');
      
    } catch (err) {
      const detailedError = err.response?.data?.message || err.message || 'Legacy Authentication failed';
      setError(`Error: ${detailedError}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="official-layout login-page-bg">
      <header className="official-header">
        <div className="header-brand">
          <Building2 size={32} color="var(--text-light)" />
          <div>
            <h1>UrbanFix</h1>
            <p>Municipal Civic Issue Management System</p>
          </div>
        </div>
      </header>

      <main className="main-content flex items-center justify-center">
        <div className="card text-center" style={{ width: '100%', maxWidth: '450px', position: 'relative', padding: '3rem 2.5rem' }}>
          
          <button className="btn btn-ghost" style={{ position: 'absolute', top: '1rem', left: '1rem', padding: '8px' }} onClick={() => navigate('/')}>
            <ArrowLeft size={18} />
          </button>
          
          <div style={{ marginBottom: '2rem', display: 'flex', justifyContent: 'center' }}>
             <div style={{ background: 'var(--gov-secondary)', padding: '1.5rem', borderRadius: '50%' }}>
               <LogIn size={40} color="var(--gov-primary)" />
             </div>
          </div>
          
          <h2 style={{ marginBottom: '0.5rem', color: 'var(--gov-primary)' }}>{role} Authentication</h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: '2.5rem', fontSize: '0.95rem' }}>
            Enter your official credentials.
          </p>
          
          {error && <div style={{ color: '#856404', backgroundColor: '#fff3cd', borderColor: '#ffeeba', padding: '12px', borderRadius: '4px', marginBottom: '1.5rem', fontSize: '0.9rem', border: '1px solid', textAlign: 'left' }}>
            {error}
          </div>}

          <form onSubmit={handleLoginSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem', textAlign: 'left', marginBottom: '1rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '4px', fontWeight: 'bold' }}>Email Address</label>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required className="form-control" style={{ width: '100%', padding: '10px' }} />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '4px', fontWeight: 'bold' }}>Password</label>
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required className="form-control" style={{ width: '100%', padding: '10px' }} />
            </div>
            <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: '14px', fontSize: '1.05rem', justifyContent: 'center', marginTop: '10px' }} disabled={loading}>
              {loading ? 'Authenticating...' : `Log into existing account`}
            </button>
          </form>

          <button 
            className="btn btn-outline" 
            style={{ width: '100%', padding: '14px', fontSize: '1.05rem', justifyContent: 'center', borderColor: 'var(--gov-primary)', color: 'var(--gov-primary)' }} 
            onClick={() => navigate(`/register?role=${role}`)}
          >
            + Create New {role} Account
          </button>

          {role === 'Citizen' && (
            <button 
              className="btn btn-ghost" 
              style={{ width: '100%', padding: '14px', fontSize: '0.9rem', justifyContent: 'center', marginTop: '10px', color: 'var(--text-muted)', textDecoration: 'underline' }} 
              onClick={handleLegacyLogin}
              disabled={loading}
            >
              Continue to existing account (No Password)
            </button>
          )}

          <p style={{ marginTop: '2rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            By logging in, you agree to the municipal terms of service and acceptable use policy.
          </p>
        </div>
      </main>

      <footer className="official-footer">
        © 2026 Municipal Smart City Platform | UrbanFix Civic Reporting System
      </footer>
    </div>
  );
};

export default Login;
