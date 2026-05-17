import React, { useState, useEffect, useContext } from 'react';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorStr: '' };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, errorStr: String(error) };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: '40px', color: 'red', backgroundColor: '#fee' }}>
          <h2>React Crash</h2>
          <pre>{this.state.errorStr}</pre>
        </div>
      );
    }
    return this.props.children;
  }
}

import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { API_BASE_URL } from '../config';
import { AuthContext } from '../context/AuthContext';
import { LogOut, Filter, Map as MapIcon, Table, Building2, LayoutDashboard, Database, BarChart3, Users, Settings, Bell, Search, AlertTriangle, Eye, Trash2, CheckCircle, Clock } from 'lucide-react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Helper component for the modal
const Modal = ({ isOpen, onClose, children, title }) => {
  if (!isOpen) return null;
  return (
    <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(15, 23, 42, 0.75)', backdropFilter: 'blur(4px)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div className="card" style={{ width: '90%', maxWidth: '800px', maxHeight: '90vh', overflowY: 'auto', padding: 0, position: 'relative' }}>
        <div style={{ padding: '1.5rem', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'sticky', top: 0, backgroundColor: 'var(--bg-page)', zIndex: 10 }}>
          <h2 style={{ fontSize: '1.5rem', margin: 0 }}>{title}</h2>
          <button className="btn btn-ghost" style={{ padding: '8px', fontSize: '1.5rem', lineHeight: 1 }} onClick={onClose}>&times;</button>
        </div>
        <div style={{ padding: '2rem' }}>
          {children}
        </div>
      </div>
    </div>
  );
};

const AuthorityDashboard = () => {
  const [issues, setIssues] = useState([]);
  const [filteredIssues, setFilteredIssues] = useState([]);
  
  // Filters and Search
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterPriority, setFilterPriority] = useState('');
  
  // UI State
  const [activeTab, setActiveTab] = useState('dashboard');
  const [viewMode, setViewMode] = useState('table'); // 'map', 'table'
  const [notifications, setNotifications] = useState(0);
  const [usersList, setUsersList] = useState([]); // Dynamic users list state
  
  // Modal State
  const [selectedIssue, setSelectedIssue] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();

  const fetchUsersList = async () => {
    try {
      const res = await axios.get(`${API_BASE_URL}/api/auth/users`, {
        headers: { Authorization: `Bearer ${user?.token}` }
      });
      setUsersList(res.data);
    } catch (err) {
      console.error('Error fetching users', err);
    }
  };

  useEffect(() => {
    if (activeTab === 'users' && usersList.length === 0) {
      fetchUsersList();
    }
  }, [activeTab, user?.token]);

  useEffect(() => {
    if (!user || user.role !== 'Authority') {
      navigate('/login?role=Authority');
    } else {
      fetchAllIssues();
    }
  }, [user, navigate]);

  const fetchAllIssues = async () => {
    try {
      const res = await axios.get(`${API_BASE_URL}/api/issues`, {
        headers: { Authorization: `Bearer ${user?.token}` }
      });
      setIssues(res.data);
      
      // Calculate notifications: issues reported in last 24h
      const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
      const recent = res.data.filter(i => new Date(i.createdAt) > oneDayAgo);
      setNotifications(recent.length);
      
    } catch (err) {
      console.error('Error fetching issues', err);
    }
  };

  useEffect(() => {
    let result = [...issues];
    
    const priorityWeight = { 'Critical': 4, 'High': 3, 'Medium': 2, 'Low': 1 };

    // Text search (ID, Title, Desc, Location roughly)
    if (searchTerm) {
      const lower = searchTerm.toLowerCase();
      result = result.filter(i => 
        i.category.toLowerCase().includes(lower) || 
        i.description.toLowerCase().includes(lower) ||
        i._id.toLowerCase().includes(lower)
      );
    }
    
    if (filterCategory) result = result.filter(i => i.category === filterCategory);
    if (filterStatus) result = result.filter(i => i.status === filterStatus);
    if (filterPriority) result = result.filter(i => (i.priority || 'Medium') === filterPriority);
    
    result.sort((a, b) => {
      const upvotesA = a.upvotes || 0;
      const upvotesB = b.upvotes || 0;
      if (upvotesA !== upvotesB) return upvotesB - upvotesA;

      const pwA = priorityWeight[a.priority || 'Medium'] || 2;
      const pwB = priorityWeight[b.priority || 'Medium'] || 2;
      if (pwA !== pwB) return pwB - pwA;
      return new Date(b.createdAt) - new Date(a.createdAt);
    });

    setFilteredIssues(result);
  }, [searchTerm, filterCategory, filterStatus, filterPriority, issues]);

  const updateIssue = async (id, newStatus, newPriority) => {
    try {
      const payload = {};
      if (newStatus) payload.status = newStatus;
      if (newPriority) payload.priority = newPriority;

      await axios.patch(`${API_BASE_URL}/api/issues/${id}/status`, payload, {
        headers: { Authorization: `Bearer ${user?.token}` }
      });
      setIssues(issues.map(issue => issue._id === id ? { ...issue, ...payload } : issue));
      // Update selected issue if modal is open
      if (selectedIssue && selectedIssue._id === id) {
        setSelectedIssue({ ...selectedIssue, ...payload });
      }
    } catch (err) {
      console.error('Failed to update issue', err);
      alert('Failed to update issue.');
    }
  };

  const deleteIssue = async (id) => {
    if (!window.confirm("Are you sure you want to completely delete this official report record?")) return;
    try {
      await axios.delete(`${API_BASE_URL}/api/issues/${id}`, {
        headers: { Authorization: `Bearer ${user?.token}` }
      });
      setIssues(issues.filter(issue => issue._id !== id));
      setIsModalOpen(false);
    } catch (err) {
      console.error('Failed to delete issue', err);
      alert('Failed to delete issue.');
    }
  };

  const openIssueModal = (issue) => {
    setSelectedIssue(issue);
    setIsModalOpen(true);
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const getStatusBadgeClass = (status) => {
    switch (status) {
      case 'Pending': 
      case 'Reported': return 'badge-pending';
      case 'Under Review':
      case 'In Progress': return 'badge-progress';
      case 'Resolved': return 'badge-resolved';
      default: return 'badge-pending';
    }
  };
  
  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'Critical': return '#dc2626'; // red
      case 'High': return '#ea580c'; // orange
      case 'Medium': return '#eab308'; // yellow
      case 'Low': return '#22c55e'; // green
      default: return '#eab308';
    }
  };

  const mapCenter = [18.5204, 73.8567]; // Pune center

  const totalIssues = issues.length;
  const resolvedCount = issues.filter(i => i.status === 'Resolved').length;
  const pendingCount = issues.filter(i => ['Pending', 'Reported', 'Under Review'].includes(i.status)).length;
  const highPriorityCount = issues.filter(i => ['High', 'Critical'].includes(i.priority)).length;

  return (
    <ErrorBoundary>
    <div className="official-layout" style={{ backgroundColor: '#f1f5f9' }}>
      {/* Top Header */}
      <header className="official-header" style={{ position: 'sticky', top: 0, zIndex: 100 }}>
        <div className="header-brand">
          <Building2 size={32} color="var(--text-light)" />
          <div>
            <h1>UrbanFix Admin Portal</h1>
            <p>Authorized Municipal Dashboard</p>
          </div>
        </div>
        <div className="flex items-center gap-6">
          <div style={{ position: 'relative', cursor: 'pointer' }} title="Recent Reports">
            <Bell size={24} color="rgba(255,255,255,0.8)" />
            {notifications > 0 && (
              <span style={{ position: 'absolute', top: -5, right: -5, backgroundColor: '#dc2626', color: 'white', fontSize: '0.7rem', fontWeight: 'bold', padding: '2px 6px', borderRadius: '10px' }}>
                {notifications}
              </span>
            )}
          </div>
          <span style={{ fontSize: '0.9rem', color: 'rgba(255,255,255,0.8)', borderLeft: '1px solid rgba(255,255,255,0.2)', paddingLeft: '1.5rem' }}>
            ID: <strong>{user?.email}</strong>
          </span>
          <button className="btn btn-primary" style={{ padding: '8px 16px', fontSize: '0.9rem', backgroundColor: 'var(--gov-accent-hover)' }} onClick={handleLogout}>
            <LogOut size={16} /> Logout
          </button>
        </div>
      </header>

      <div className="dashboard-wrapper">
        {/* Navigation Sidebar */}
        <aside className="sidebar-nav" style={{ minHeight: 'calc(100vh - 72px)', backgroundColor: 'white' }}>
          <button className={activeTab === 'dashboard' ? 'active' : ''} onClick={() => { setActiveTab('dashboard'); setViewMode('table'); }}>
            <LayoutDashboard size={20} /> Dashboard
          </button>
          <button className={activeTab === 'reports' ? 'active' : ''} onClick={() => { setActiveTab('reports'); }}>
            <Database size={20} /> Reports
          </button>
          <button className={activeTab === 'map' ? 'active' : ''} onClick={() => { setActiveTab('map'); setViewMode('map'); }}>
            <MapIcon size={20} /> Geographic Map
          </button>
          
          <div style={{ padding: '1.5rem 1.5rem 0.5rem', marginTop: '1rem', borderTop: '1px solid var(--border-color)' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)' }}>Management</span>
          </div>
          
          <button className={activeTab === 'analytics' ? 'active' : ''} onClick={() => setActiveTab('analytics')}>
            <BarChart3 size={20} /> Analytics
          </button>
          <button className={activeTab === 'users' ? 'active' : ''} onClick={() => setActiveTab('users')}>
            <Users size={20} /> Users
          </button>
          <button className={activeTab === 'settings' ? 'active' : ''} onClick={() => setActiveTab('settings')}>
            <Settings size={20} /> Settings
          </button>
        </aside>

        {/* Main Content Area */}
        <main className="main-content" style={{ padding: '2rem' }}>
          
          {(activeTab === 'dashboard' || activeTab === 'reports' || activeTab === 'map') ? (
            <>
              {/* Overview Analytics Cards */}
              {activeTab === 'dashboard' && (
                <div style={{ marginBottom: '2rem' }}>
                  <h2 style={{ fontSize: '1.8rem', marginBottom: '1.5rem', color: 'var(--gov-primary)' }}>System Overview</h2>
                  <div className="summary-grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
                    <div className="summary-card" style={{ borderColor: 'var(--border-color)', borderLeft: '4px solid #3b82f6' }}>
                      <div className="summary-card-icon" style={{ backgroundColor: '#eff6ff', color: '#3b82f6' }}>
                        <Database size={28} />
                      </div>
                      <div className="summary-card-content">
                        <h3 style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>Total Reported Issues</h3>
                        <p style={{ fontSize: '2rem' }}>{totalIssues}</p>
                      </div>
                    </div>
                    
                    <div className="summary-card" style={{ borderLeft: '4px solid #22c55e' }}>
                      <div className="summary-card-icon" style={{ backgroundColor: '#f0fdf4', color: '#22c55e' }}>
                        <CheckCircle size={28} />
                      </div>
                      <div className="summary-card-content">
                        <h3 style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>Issues Resolved</h3>
                        <p style={{ fontSize: '2rem' }}>{resolvedCount}</p>
                      </div>
                    </div>
                    
                    <div className="summary-card" style={{ borderLeft: '4px solid #eab308' }}>
                      <div className="summary-card-icon" style={{ backgroundColor: '#fefce8', color: '#eab308' }}>
                        <Clock size={28} />
                      </div>
                      <div className="summary-card-content">
                        <h3 style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>Pending Issues</h3>
                        <p style={{ fontSize: '2rem' }}>{pendingCount}</p>
                      </div>
                    </div>
                    
                    <div className="summary-card" style={{ borderLeft: '4px solid #dc2626' }}>
                      <div className="summary-card-icon" style={{ backgroundColor: '#fef2f2', color: '#dc2626' }}>
                        <AlertTriangle size={28} />
                      </div>
                      <div className="summary-card-content">
                        <h3 style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>High Priority</h3>
                        <p style={{ fontSize: '2rem' }}>{highPriorityCount}</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Data Table View */}
              {(activeTab === 'dashboard' || activeTab === 'reports') && viewMode === 'table' && (
                <div className="card" style={{ padding: 0 }}>
                  
                  {/* Advanced Filters */}
                  <div style={{ padding: '1.5rem', borderBottom: '1px solid var(--border-color)', backgroundColor: 'white', borderRadius: '8px 8px 0 0' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                      <h3 style={{ fontSize: '1.3rem', color: 'var(--gov-primary)', margin: 0 }}>Reported Issues Database</h3>
                      <button className="btn btn-outline" style={{ fontSize: '0.85rem' }} onClick={fetchAllIssues}>Refresh Data</button>
                    </div>
                    
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr auto auto auto', gap: '1rem', alignItems: 'center' }}>
                      <div style={{ position: 'relative' }}>
                        <Search size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                        <input 
                          type="text" 
                          className="form-control" 
                          placeholder="Search issues by location, ID, or description..." 
                          style={{ paddingLeft: '40px', width: '100%', fontSize: '0.95rem' }}
                          value={searchTerm}
                          onChange={(e) => setSearchTerm(e.target.value)}
                        />
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <Filter size={16} color="var(--text-muted)"/>
                        <select className="form-control" value={filterCategory} onChange={e => setFilterCategory(e.target.value)}>
                          <option value="">All Types</option>
                          <option value="Pothole">Potholes</option>
                          <option value="Garbage">Garbage</option>
                          <option value="Streetlight">Streetlights</option>
                          <option value="Water Leakage">Water Leakage</option>
                          <option value="Illegal Dumping">Illegal Dumping</option>
                        </select>
                      </div>
                      
                      <select className="form-control" value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
                        <option value="">All Statuses</option>
                        <option value="Reported">Reported</option>
                        <option value="Pending">Pending</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Resolved">Resolved</option>
                      </select>
                      
                      <select className="form-control" value={filterPriority} onChange={e => setFilterPriority(e.target.value)}>
                        <option value="">All Priorities</option>
                        <option value="High">High</option>
                        <option value="Critical">Critical</option>
                        <option value="Medium">Medium</option>
                        <option value="Low">Low</option>
                      </select>
                    </div>
                  </div>

                  <div style={{ overflowX: 'auto', backgroundColor: 'white' }}>
                    <table className="official-table" style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                      <thead style={{ backgroundColor: '#f8fafc', borderBottom: '2px solid var(--border-color)', fontSize: '0.8rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                        <tr>
                          <th style={{ padding: '1rem' }}>Report ID</th>
                          <th style={{ padding: '1rem' }}>Issue Type</th>
                          <th style={{ padding: '1rem' }}>Description</th>
                          <th style={{ padding: '1rem' }}>Location</th>
                          <th style={{ padding: '1rem', textAlign: 'center' }}>Uploaded Image</th>
                          <th style={{ padding: '1rem' }}>Status</th>
                          <th style={{ padding: '1rem' }}>Priority</th>
                          <th style={{ padding: '1rem' }}>Date Reported</th>
                          <th style={{ padding: '1rem', textAlign: 'right' }}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredIssues.length === 0 ? (
                          <tr>
                            <td colSpan="9" style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
                              No records found matching current search criteria.
                            </td>
                          </tr>
                        ) : (
                          filteredIssues.map((issue) => (
                            <tr key={issue._id} style={{ borderBottom: '1px solid var(--border-color)', ":hover": { backgroundColor: '#f8fafc' } }}>
                              <td style={{ padding: '1rem', fontFamily: 'monospace', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                                CTZ-{issue._id.slice(-6).toUpperCase()}
                              </td>
                              <td style={{ padding: '1rem', fontWeight: '600', color: 'var(--gov-primary)' }}>{issue.category}</td>
                              <td style={{ padding: '1rem', maxWidth: '150px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', fontSize: '0.9rem' }} title={issue.description}>
                                {issue.description}
                              </td>
                              <td style={{ padding: '1rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                                {issue.location.lat.toFixed(4)}, {issue.location.lng.toFixed(4)}
                              </td>
                              <td style={{ padding: '1rem', textAlign: 'center' }}>
                                {issue.image ? (
                                  <div style={{ width: '40px', height: '40px', borderRadius: '6px', overflow: 'hidden', margin: '0 auto', border: '1px solid var(--border-color)', cursor: 'pointer' }} onClick={() => openIssueModal(issue)}>
                                    <img src={issue.image.startsWith?.('http') ? issue.image : `${API_BASE_URL}${issue.image}`} alt="Preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                  </div>
                                ) : (
                                  <span style={{ fontSize: '0.8rem', color: '#cbd5e1' }}>None</span>
                                )}
                              </td>
                              <td style={{ padding: '1rem' }}><span className={`badge ${getStatusBadgeClass(issue.status)}`}>{issue.status}</span></td>
                              <td style={{ padding: '1rem' }}>
                                <span style={{ 
                                  fontSize: '0.8rem', 
                                  fontWeight: 'bold', 
                                  backgroundColor: `${getPriorityColor(issue.priority || 'Medium')}15`, 
                                  color: getPriorityColor(issue.priority || 'Medium'),
                                  padding: '4px 8px', borderRadius: '4px' 
                                }}>
                                  {(issue.priority || 'Medium').toUpperCase()}
                                </span>
                              </td>
                              <td style={{ padding: '1rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>{new Date(issue.createdAt).toLocaleDateString()}</td>
                              <td style={{ padding: '1rem', textAlign: 'right' }}>
                                <div className="flex gap-2 justify-end">
                                  <button className="btn btn-outline" style={{ padding: '6px', backgroundColor: 'transparent', borderColor: 'var(--border-color)' }} onClick={() => openIssueModal(issue)} title="View Details">
                                    <Eye size={16} />
                                  </button>
                                  <select 
                                    className="form-control" 
                                    style={{ padding: '4px 8px', fontSize: '0.8rem', cursor: 'pointer', maxWidth: '100px' }}
                                    value={issue.status}
                                    onChange={(e) => updateIssue(issue._id, e.target.value, null)}
                                  >
                                    <option value="Reported">Reported</option>
                                    <option value="Pending">Pending</option>
                                    <option value="Under Review">Reviewing</option>
                                    <option value="In Progress">In Progress</option>
                                    <option value="Resolved">Resolved</option>
                                  </select>
                                  <select 
                                    className="form-control" 
                                    style={{ padding: '4px 8px', fontSize: '0.8rem', cursor: 'pointer', maxWidth: '100px' }}
                                    value={issue.priority || 'Medium'}
                                    onChange={(e) => updateIssue(issue._id, null, e.target.value)}
                                  >
                                    <option value="Low">Low</option>
                                    <option value="Medium">Medium</option>
                                    <option value="High">High</option>
                                    <option value="Critical">Critical</option>
                                  </select>
                                  <button className="btn btn-ghost" style={{ padding: '6px', color: '#dc2626' }} onClick={() => deleteIssue(issue._id)} title="Delete Record">
                                    <Trash2 size={16} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Map Visualization Tab */}
              {activeTab === 'map' && (
                <div style={{ marginBottom: '1rem' }}>
                  <h2 style={{ fontSize: '1.8rem', marginBottom: '1rem', color: 'var(--gov-primary)' }}>Geographic Infrastructure Map</h2>
                  <div className="card" style={{ padding: 0, overflow: 'hidden', height: 'calc(100vh - 220px)', border: '1px solid var(--border-color)', borderRadius: '12px' }}>
                     {filteredIssues.length > 0 ? (
                       <MapContainer 
                         center={mapCenter} zoom={12}
                         style={{ height: '100%', width: '100%' }}
                       >
                          <TileLayer
                            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a>'
                            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                          />
                        {filteredIssues.map((issue) => (
                          issue.location && !isNaN(issue.location.lat) && (
                            <Marker key={issue._id} position={[issue.location.lat, issue.location.lng]}>
                              <Popup>
                                <div style={{ fontFamily: 'var(--font-main)', width: '220px' }}>
                                  {issue.image && (
                                    <div style={{ width: '100%', height: '120px', borderRadius: '4px', overflow: 'hidden', marginBottom: '8px', cursor: 'pointer' }} onClick={() => openIssueModal(issue)}>
                                      <img src={issue.image.startsWith?.('http') ? issue.image : `${API_BASE_URL}${issue.image}`} alt="Preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                    </div>
                                  )}
                                  <strong style={{ color: 'var(--gov-primary)', fontSize: '1.1rem', display: 'block', marginBottom: '4px' }}>{issue.category}</strong>
                                  <p style={{ margin: '0 0 8px 0', fontSize: '0.9rem', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{issue.description}</p>
                                  <div className="flex justify-between items-center mt-2">
                                    <span className={`badge ${getStatusBadgeClass(issue.status)}`}>{issue.status}</span>
                                    <button className="btn btn-outline" style={{ padding: '2px 8px', fontSize: '0.7rem' }} onClick={() => openIssueModal(issue)}>View full</button>
                                  </div>
                                </div>
                              </Popup>
                            </Marker>
                          )
                        ))}
                      </MapContainer>
                     ) : (
                       <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
                         No issues to display on map
                       </div>
                     )}
                  </div>
                </div>
              )}
            </>
          ) : activeTab === 'analytics' ? (
            <div className="card" style={{ padding: '2rem', backgroundColor: 'white' }}>
              <h2 style={{ fontSize: '1.8rem', marginBottom: '1.5rem', color: 'var(--gov-primary)' }}>Analytics & Insights</h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)', gap: '2rem' }}>
                
                {/* Category Breakdown */}
                <div style={{ backgroundColor: '#f8fafc', padding: '1.5rem', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                  <h3 style={{ fontSize: '1.1rem', marginBottom: '1rem', color: 'var(--text-main)', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>Reports by Category</h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    {Object.entries(
                      issues.reduce((acc, issue) => {
                        acc[issue.category] = (acc[issue.category] || 0) + 1;
                        return acc;
                      }, {})
                    ).sort((a, b) => b[1] - a[1]).map(([cat, count]) => (
                      <div key={cat}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '4px' }}>
                          <span>{cat}</span>
                          <strong>{count}</strong>
                        </div>
                        <div style={{ width: '100%', backgroundColor: '#e2e8f0', borderRadius: '999px', height: '8px' }}>
                          <div style={{ width: `${(count / totalIssues) * 100}%`, backgroundColor: '#3b82f6', height: '100%', borderRadius: '999px' }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Status & Priority Stats */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
                  <div style={{ backgroundColor: '#f8fafc', padding: '1.5rem', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                    <h3 style={{ fontSize: '1.1rem', marginBottom: '1rem', color: 'var(--text-main)', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>Priority Distribution</h3>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0', height: '40px', width: '100%', overflow: 'hidden', borderRadius: '8px' }}>
                      {['Critical', 'High', 'Medium', 'Low'].map(prio => {
                        const count = issues.filter(i => (i.priority || 'Medium') === prio).length;
                        if (count === 0) return null;
                        const percentage = ((count / totalIssues) * 100);
                        return (
                          <div key={prio} title={`${prio}: ${count}`} style={{ width: `${percentage}%`, height: '100%', backgroundColor: getPriorityColor(prio), display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontSize: '0.8rem', fontWeight: 'bold' }}>
                            {percentage > 10 ? `${percentage.toFixed(0)}%` : ''}
                          </div>
                        );
                      })}
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '1rem', fontSize: '0.85rem' }}>
                      <span style={{ color: getPriorityColor('Critical') }}>● Critical</span>
                      <span style={{ color: getPriorityColor('High') }}>● High</span>
                      <span style={{ color: getPriorityColor('Medium') }}>● Medium</span>
                      <span style={{ color: getPriorityColor('Low') }}>● Low</span>
                    </div>
                  </div>

                  <div style={{ backgroundColor: '#f8fafc', padding: '1.5rem', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                    <h3 style={{ fontSize: '1.1rem', marginBottom: '1rem', color: 'var(--text-main)', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>Resolution Metrics</h3>
                     <div style={{ fontSize: '0.9rem', marginBottom: '0.5rem', display: 'flex', justifyContent: 'space-between' }}>
                       <span>Resolution Rate:</span>
                       <strong>{totalIssues > 0 ? ((resolvedCount / totalIssues) * 100).toFixed(1) : 0}%</strong>
                     </div>
                     <div style={{ width: '100%', backgroundColor: '#e2e8f0', borderRadius: '999px', height: '12px' }}>
                        <div style={{ width: `${totalIssues > 0 ? (resolvedCount / totalIssues) * 100 : 0}%`, backgroundColor: '#22c55e', height: '100%', borderRadius: '999px' }} />
                     </div>
                  </div>

                  {/* Community Engagement */}
                  <div style={{ backgroundColor: '#f8fafc', padding: '1.5rem', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                    <h3 style={{ fontSize: '1.1rem', marginBottom: '1rem', color: 'var(--text-main)', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>Community Engagement</h3>
                     <div style={{ fontSize: '0.9rem', display: 'flex', justifyContent: 'space-between' }}>
                       <span>Total Upvotes on Issues:</span>
                       <strong style={{ color: 'var(--gov-accent)', fontSize: '1.2rem' }}>{issues.reduce((acc, issue) => acc + (issue.upvotes || 0), 0)}</strong>
                     </div>
                  </div>
                </div>

              </div>
            </div>
          ) : activeTab === 'users' ? (
            <div className="card" style={{ padding: '2rem', backgroundColor: 'white' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                <h2 style={{ fontSize: '1.8rem', color: 'var(--gov-primary)', margin: 0 }}>Registered Users</h2>
                <button className="btn btn-outline" style={{ fontSize: '0.85rem' }} onClick={fetchUsersList}>Refresh Data</button>
              </div>
              <div style={{ overflowX: 'auto', backgroundColor: 'white', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                <table className="official-table" style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                  <thead style={{ backgroundColor: '#f8fafc', borderBottom: '2px solid var(--border-color)', fontSize: '0.8rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                    <tr>
                      <th style={{ padding: '1rem' }}>User ID</th>
                      <th style={{ padding: '1rem' }}>Name</th>
                      <th style={{ padding: '1rem' }}>Email & Mobile</th>
                      <th style={{ padding: '1rem' }}>Role</th>
                      <th style={{ padding: '1rem' }}>Registered Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {usersList.map(u => (
                      <tr key={u._id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                        <td style={{ padding: '1rem', fontFamily: 'monospace', color: 'var(--text-muted)', fontSize: '0.85rem' }}>{u._id}</td>
                        <td style={{ padding: '1rem', fontWeight: '600' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <div style={{ width: '32px', height: '32px', borderRadius: '50%', overflow: 'hidden', backgroundColor: 'var(--border-color)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                              {u.photo ? <img src={u.photo} alt={u.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <Users size={16} color="white" />}
                            </div>
                            {u.name}
                          </div>
                        </td>
                        <td style={{ padding: '1rem', color: 'var(--text-muted)' }}>
                          <div>{u.email}</div>
                          {u.mobile && <div style={{ fontSize: '0.8rem', color: 'var(--gov-primary)', marginTop: '2px' }}>{u.mobile}</div>}
                        </td>
                        <td style={{ padding: '1rem' }}>
                          <span style={{ fontSize: '0.8rem', fontWeight: 'bold', padding: '4px 8px', borderRadius: '4px', backgroundColor: u.role === 'Authority' ? '#1e40af20' : '#47556920', color: u.role === 'Authority' ? '#1e40af' : '#475569' }}>
                            {u.role.toUpperCase()}
                          </span>
                        </td>
                        <td style={{ padding: '1rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>{new Date(u.createdAt).toLocaleDateString()}</td>
                      </tr>
                    ))}
                    {usersList.length === 0 && (
                      <tr><td colSpan="5" style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>No users found.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          ) : activeTab === 'settings' ? (
            <div className="card" style={{ padding: '2rem', backgroundColor: 'white' }}>
              <h2 style={{ fontSize: '1.8rem', color: 'var(--gov-primary)', margin: '0 0 1.5rem 0' }}>Admin Portal Settings</h2>
              
              <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: '2rem' }}>
                <div style={{ border: '1px solid var(--border-color)', borderRadius: '8px', padding: '1.5rem' }}>
                  <h3 style={{ fontSize: '1.1rem', marginBottom: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>System Configurations</h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <div style={{ fontWeight: 'bold' }}>Automated Sorting</div>
                        <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Prioritize reports by upvote count</div>
                      </div>
                      <input type="checkbox" checked readOnly style={{ width: '20px', height: '20px' }} />
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <div style={{ fontWeight: 'bold' }}>Email Notifications</div>
                        <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Alert on new Critical reports</div>
                      </div>
                      <input type="checkbox" defaultChecked style={{ width: '20px', height: '20px' }} />
                    </div>
                  </div>
                </div>

                <div style={{ border: '1px solid var(--border-color)', borderRadius: '8px', padding: '1.5rem' }}>
                  <h3 style={{ fontSize: '1.1rem', marginBottom: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>Administrator Profile</h3>
                  <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'center' }}>
                    <div style={{ width: '80px', height: '80px', borderRadius: '50%', backgroundColor: 'var(--border-color)', overflow: 'hidden' }}>
                      {user?.photo ? <img src={user.photo} style={{ width: '100%', height: '100%', objectFit: 'cover' }} alt="Admin" /> : <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Users size={40} color="white" /></div>}
                    </div>
                    <div>
                      <div style={{ fontSize: '1.2rem', fontWeight: 'bold', color: 'var(--gov-primary)' }}>{user?.name}</div>
                      <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>{user?.email}</div>
                      <div style={{ color: 'var(--gov-accent)', fontSize: '0.85rem' }}>{user?.mobile}</div>
                    </div>
                  </div>
                  <button className="btn btn-outline" style={{ marginTop: '1.5rem', width: '100%' }}>Update Profile Picture</button>
                </div>
              </div>
            </div>
          ) : null}
        </main>
      </div>

      {/* FOOTER */}
      <footer className="official-footer">
        © 2026 Admin Portal Database System | UrbanFix Civic Reporting Architecture
      </footer>
      
      {/* ISSUE DETAIL MODAL */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={`Issue Details: CTZ-${selectedIssue?._id.slice(-6).toUpperCase()}`}>
        {selectedIssue && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 300px', gap: '2rem' }}>
            {/* Left Col - Image & Text */}
            <div>
              <div style={{ width: '100%', height: '300px', backgroundColor: '#f1f5f9', borderRadius: '8px', overflow: 'hidden', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid var(--border-color)' }}>
                {selectedIssue.image ? (
                  <img src={selectedIssue.image.startsWith?.('http') ? selectedIssue.image : `${API_BASE_URL}${selectedIssue.image}`} alt="Official Record" style={{ width: '100%', height: '100%', objectFit: 'contain', backgroundColor: '#0f172a' }} />
                ) : (
                  <span style={{ color: 'var(--text-muted)' }}>No Image Provided</span>
                )}
              </div>
              
              <h3 style={{ fontSize: '1.8rem', color: 'var(--gov-primary)', marginBottom: '0.5rem' }}>{selectedIssue.category}</h3>
              
              <div style={{ backgroundColor: '#f8fafc', padding: '1.5rem', borderRadius: '8px', border: '1px solid var(--border-color)', marginBottom: '1.5rem' }}>
                <h4 style={{ fontSize: '0.9rem', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>Full Description</h4>
                <p style={{ fontSize: '1.05rem', lineHeight: '1.6', color: 'var(--text-main)', whiteSpace: 'pre-wrap' }}>{selectedIssue.description}</p>
              </div>
            </div>
            
            {/* Right Col - Meta & Actions */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              
              <div className="card" style={{ padding: '1.25rem', backgroundColor: '#f8fafc' }}>
                <h4 style={{ fontSize: '0.9rem', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>Control Panel</h4>
                <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Status</label>
                <select 
                  className="form-control" 
                  style={{ width: '100%', fontSize: '0.95rem', padding: '10px', marginBottom: '10px' }}
                  value={selectedIssue.status}
                  onChange={(e) => updateIssue(selectedIssue._id, e.target.value, null)}
                >
                  <option value="Reported">Reported</option>
                  <option value="Pending">Pending</option>
                  <option value="Under Review">Under Review</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Resolved">Resolved</option>
                </select>

                <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Priority</label>
                <select 
                  className="form-control" 
                  style={{ width: '100%', fontSize: '0.95rem', padding: '10px' }}
                  value={selectedIssue.priority || 'Medium'}
                  onChange={(e) => updateIssue(selectedIssue._id, null, e.target.value)}
                >
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                  <option value="Critical">Critical</option>
                </select>
                
                <div style={{ marginTop: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span className={`badge ${getStatusBadgeClass(selectedIssue.status)}`}>{selectedIssue.status}</span>
                    <span style={{ 
                      fontSize: '0.8rem', fontWeight: 'bold', 
                      backgroundColor: `${getPriorityColor(selectedIssue.priority || 'Medium')}20`, 
                      color: getPriorityColor(selectedIssue.priority || 'Medium'),
                      padding: '4px 8px', borderRadius: '4px' 
                    }}>
                      {(selectedIssue.priority || 'Medium').toUpperCase()} PRIORITY
                    </span>
                </div>
              </div>

              <div className="card" style={{ padding: '1.25rem', backgroundColor: '#f8fafc' }}>
                 <h4 style={{ fontSize: '0.9rem', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>Location Data</h4>
                 <div style={{ fontSize: '0.9rem', marginBottom: '1rem' }}>
                    Lat: {selectedIssue.location.lat.toFixed(5)}<br/>
                    Lng: {selectedIssue.location.lng.toFixed(5)}
                 </div>
                 <a href={`https://www.google.com/maps/search/?api=1&query=${selectedIssue.location.lat},${selectedIssue.location.lng}`} target="_blank" rel="noreferrer" className="btn btn-outline" style={{ display: 'block', textAlign: 'center' }}>
                   Open in Google Maps
                 </a>
              </div>

              <div className="card" style={{ padding: '1.25rem', backgroundColor: '#f8fafc' }}>
                 <h4 style={{ fontSize: '0.9rem', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>Reporter Info</h4>
                 <div style={{ fontSize: '0.9rem' }}>
                   <strong style={{ display: 'block' }}>{selectedIssue.reporter?.name || 'Citizen'}</strong>
                   <span style={{ color: 'var(--text-muted)' }}>{selectedIssue.reporter?.email || 'N/A'}</span>
                 </div>
                 <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '1rem' }}>
                   Reported: {new Date(selectedIssue.createdAt).toLocaleString()}
                 </div>
              </div>
              
              <button className="btn" style={{ backgroundColor: 'white', color: '#dc2626', border: '1px solid #dc2626' }} onClick={() => deleteIssue(selectedIssue._id)}>
                 <Trash2 size={16} /> Delete Record
              </button>
            </div>
          </div>
        )}
      </Modal>

    </div>
    </ErrorBoundary>
  );
};

export default AuthorityDashboard;
