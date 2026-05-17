import { useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { API_BASE_URL } from '../config';
import { AuthContext } from '../context/AuthContext';
import { Plus, LogOut, MapPin, Building2, LayoutDashboard, AlertTriangle, List, Settings, User } from 'lucide-react';

const CitizenDashboard = () => {
  const [issues, setIssues] = useState([]);
  const [activeTab, setActiveTab] = useState('dashboard');
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();

  useEffect(() => {
    if (!user || user.role !== 'Citizen') {
      navigate('/login?role=Citizen');
    } else {
      fetchMyIssues();
    }
  }, [user, navigate]);

  const fetchMyIssues = async () => {
    try {
      const res = await axios.get(`${API_BASE_URL}/api/issues/me`, {
        headers: { Authorization: `Bearer ${user?.token}` }
      });
      setIssues(res.data);
    } catch (err) {
      console.error('Error fetching issues', err);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const getStatusBadgeClass = (status) => {
    switch (status) {
      case 'Pending': return 'badge-pending';
      case 'In Progress': return 'badge-progress';
      case 'Resolved': return 'badge-resolved';
      default: return '';
    }
  };

  return (
    <div className="official-layout">
      {/* Official Header */}
      <header className="official-header">
        <div className="header-brand">
          <Building2 size={32} color="var(--text-light)" />
          <div>
            <h1>UrbanFix</h1>
            <p>Citizen Reporting Portal</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <span style={{ fontSize: '0.9rem', color: 'rgba(255,255,255,0.8)' }}>
            Welcome, <strong>{user?.name}</strong>
          </span>
          <button className="btn btn-primary" style={{ padding: '8px 16px', fontSize: '0.9rem', backgroundColor: 'var(--gov-accent-hover)' }} onClick={handleLogout}>
            <LogOut size={16} /> Logout
          </button>
        </div>
      </header>

      <div className="dashboard-wrapper">
        {/* Persistent Sidebar */}
        <aside className="sidebar-nav">
          <button className={activeTab === 'dashboard' ? 'active' : ''} onClick={() => { setActiveTab('dashboard'); navigate('/citizen-dashboard'); }}>
            <LayoutDashboard size={20} /> My Dashboard
          </button>
          <button onClick={() => navigate('/report-issue')}>
            <AlertTriangle size={20} /> Report New Issue
          </button>
          <button onClick={() => navigate('/browse-issues')}>
            <List size={20} /> Browse Issues
          </button>
          <button className={activeTab === 'settings' ? 'active' : ''} onClick={() => setActiveTab('settings')}>
            <Settings size={20} /> Settings & Profile
          </button>
        </aside>

        {/* Main Content Area */}
        <main className="main-content">
          {activeTab === 'dashboard' ? (
            <>
              <div className="flex justify-between items-center" style={{ marginBottom: '2rem', paddingBottom: '1rem', borderBottom: '1px solid var(--border-color)' }}>
            <div>
              <h2 style={{ fontSize: '1.8rem', color: 'var(--gov-primary)' }}>Reported Infrastructure Issues</h2>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem' }}>Track the resolution status of your reported requests.</p>
            </div>
            <button className="btn btn-primary" onClick={() => navigate('/report-issue')}>
              <Plus size={18} /> File New Report
            </button>
          </div>

          <div className="flex-col gap-4">
            {issues.length === 0 ? (
              <div className="card text-center" style={{ padding: '4rem 2rem' }}>
                <p style={{ color: 'var(--text-muted)', fontSize: '1.1rem', marginBottom: '1.5rem' }}>
                  You have not submitted any civic reports yet.
                </p>
                <button className="btn btn-primary" onClick={() => navigate('/report-issue')}>
                  Report Your First Issue
                </button>
              </div>
            ) : (
              <div className="table-container">
                <table className="official-table">
                  <thead>
                    <tr>
                      <th>Ref ID</th>
                      <th>Category</th>
                      <th>Description</th>
                      <th>Reported On</th>
                      <th>Location Focus</th>
                      <th>Status</th>
                      <th style={{ textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {issues.map((issue) => (
                      <tr key={issue._id}>
                        <td style={{ color: 'var(--text-muted)', fontFamily: 'monospace' }}>
                          ...{issue._id.slice(-6)}
                        </td>
                        <td style={{ fontWeight: '500' }}>{issue.category}</td>
                        <td style={{ maxWidth: '300px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {issue.description}
                        </td>
                        <td>{new Date(issue.createdAt).toLocaleDateString()}</td>
                        <td>
                          <div className="flex items-center gap-2" style={{ color: 'var(--gov-accent)', fontSize: '0.85rem' }}>
                            <MapPin size={14} /> 
                            {issue.location.lat.toFixed(4)}, {issue.location.lng.toFixed(4)}
                          </div>
                        </td>
                        <td>
                          <span className={`badge ${getStatusBadgeClass(issue.status)}`}>
                            {issue.status}
                          </span>
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <button className="btn btn-outline" style={{ padding: '6px 12px', fontSize: '0.85rem' }} onClick={() => navigate(`/issue/${issue._id}`)}>
                            View Details
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
            </>
          ) : activeTab === 'settings' ? (
            <div className="card" style={{ padding: '2rem' }}>
              <h2 style={{ fontSize: '1.8rem', color: 'var(--gov-primary)', marginBottom: '1.5rem' }}>Profile & Settings</h2>
              
              <div style={{ display: 'flex', gap: '2rem', alignItems: 'flex-start' }}>
                <div style={{ width: '150px', height: '150px', borderRadius: '8px', border: '1px solid var(--border-color)', overflow: 'hidden', backgroundColor: '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {user?.photo ? (
                    <img src={user.photo} alt="Profile" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : (
                    <User size={64} color="var(--text-muted)" />
                  )}
                </div>
                
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
                    <div>
                      <label style={{ fontSize: '0.85rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 'bold' }}>Full Name</label>
                      <div style={{ fontSize: '1.1rem', marginTop: '4px' }}>{user?.name}</div>
                    </div>
                    <div>
                      <label style={{ fontSize: '0.85rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 'bold' }}>Email Address</label>
                      <div style={{ fontSize: '1.1rem', marginTop: '4px' }}>{user?.email}</div>
                    </div>
                    <div>
                      <label style={{ fontSize: '0.85rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 'bold' }}>Mobile Number</label>
                      <div style={{ fontSize: '1.1rem', marginTop: '4px' }}>{user?.mobile || 'Not provided'}</div>
                    </div>
                    <div>
                      <label style={{ fontSize: '0.85rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 'bold' }}>Account Role</label>
                      <div style={{ fontSize: '1.1rem', marginTop: '4px' }}>{user?.role}</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : null}
        </main>
      </div>

      <footer className="official-footer">
        © 2026 Municipal Smart City Platform | UrbanFix Civic Reporting System
      </footer>
    </div>
  );
};

export default CitizenDashboard;
