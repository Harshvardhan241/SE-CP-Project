import { useState, useEffect, useContext } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { API_BASE_URL } from '../config';
import { AuthContext } from '../context/AuthContext';
import { Building2, LayoutDashboard, AlertTriangle, List, ArrowLeft, MapPin, ThumbsUp, Calendar, ExternalLink, Share2, Tag, Hash, Clock } from 'lucide-react';
import { MapContainer, TileLayer, Marker } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

const STAGES = ['Reported', 'Under Review', 'In Progress', 'Resolved'];

const IssueDetails = () => {
  const { issueId } = useParams();
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);

  const [issue, setIssue] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!user || user.role !== 'Citizen') {
      navigate('/login?role=Citizen');
    } else {
      fetchIssueDetails();
    }
  }, [user, navigate, issueId]);

  const fetchIssueDetails = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${API_BASE_URL}/api/issues/${issueId}`, {
        headers: { Authorization: `Bearer ${user?.token}` }
      });
      setIssue(res.data);
    } catch (err) {
      console.error('Error fetching issue', err);
      setError('Failed to load issue details. The issue may have been removed.');
    } finally {
      setLoading(false);
    }
  };

  const handleUpvote = async () => {
    try {
      const res = await axios.post(`${API_BASE_URL}/api/issues/${issueId}/upvote`, {}, {
        headers: { Authorization: `Bearer ${user?.token}` }
      });
      setIssue({ ...issue, upvotes: res.data.upvotes, upvotedBy: res.data.upvotedBy });
    } catch (err) {
      console.error('Error upvoting issue', err);
    }
  };

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const getStatusBadgeClass = (status) => {
    switch (status) {
      case 'Reported':
      case 'Pending': return 'badge-pending';
      case 'Under Review':
      case 'In Progress': return 'badge-progress';
      case 'Resolved': return 'badge-resolved';
      default: return 'badge-pending';
    }
  };

  if (loading) {
    return <div className="official-layout"><div style={{ padding: '3rem', textAlign: 'center' }}>Loading Issue Details...</div></div>;
  }

  if (error || !issue) {
    return (
      <div className="official-layout">
        <div style={{ padding: '4rem', textAlign: 'center' }}>
          <h2 style={{ color: 'var(--gov-primary)', marginBottom: '1rem' }}>Data Unavailable</h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: '2rem' }}>{error}</p>
          <button className="btn btn-primary" onClick={() => navigate('/browse-issues')}>Return to Feed</button>
        </div>
      </div>
    );
  }

  const isUpvoted = issue.upvotedBy?.includes(user?._id);
  const currentStageIndex = STAGES.indexOf(issue.status);
  
  // Maps specific exact status to stages correctly:
  let visualStageIndex = 0;
  if (['Pending', 'Reported'].includes(issue.status)) visualStageIndex = 0;
  else if (issue.status === 'Under Review') visualStageIndex = 1;
  else if (issue.status === 'In Progress') visualStageIndex = 2;
  else if (issue.status === 'Resolved') visualStageIndex = 3;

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
      </header>

      <div className="dashboard-wrapper">
        {/* Persistent Sidebar */}
        <aside className="sidebar-nav">
          <button onClick={() => navigate('/citizen-dashboard')}>
            <LayoutDashboard size={20} /> My Dashboard
          </button>
          <button onClick={() => navigate('/report-issue')}>
            <AlertTriangle size={20} /> Report New Issue
          </button>
          <button onClick={() => navigate('/browse-issues')}>
            <List size={20} /> Browse Issues
          </button>
        </aside>

        {/* Main Content Area */}
        <main className="main-content" style={{ backgroundColor: 'var(--bg-page)' }}>
          
          <button className="btn btn-ghost" style={{ marginBottom: '1.5rem', paddingLeft: 0 }} onClick={() => navigate('/browse-issues')}>
            <ArrowLeft size={18} /> Back to Community Feed
          </button>

          <div style={{ display: 'flex', gap: '2rem', flexWrap: 'wrap' }}>
            
            {/* Left Section: Details & Map */}
            <div style={{ flex: '1 1 60%', minWidth: '350px', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              
              <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                <div style={{ width: '100%', height: '300px', backgroundColor: 'var(--gov-secondary)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
                  {issue.image ? <img src={issue.image} alt={issue.category} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <span>No User Submitted Image</span>}
                </div>
                
                <div style={{ padding: '2rem' }}>
                  <div className="flex items-center gap-3" style={{ marginBottom: '1rem' }}>
                    <span className={`badge ${getStatusBadgeClass(issue.status)}`}>{issue.status}</span>
                    <span className="badge" style={{ backgroundColor: 'var(--gov-secondary)', color: 'var(--gov-primary)', border: '1px solid var(--border-color)' }}>
                      {issue.category}
                    </span>
                  </div>
                  
                  <h2 style={{ fontSize: '2rem', marginBottom: '1rem', color: 'var(--text-main)', lineHeight: '1.3' }}>
                    {issue.category} Incident Report
                  </h2>
                  
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
                    <MapPin size={20} style={{ color: 'var(--gov-accent)', flexShrink: 0, marginTop: '2px' }} />
                    <span style={{ fontSize: '1rem' }}>Reported at Coordinates: {issue.location.lat.toFixed(5)}, {issue.location.lng.toFixed(5)}</span>
                  </div>
                  
                  <div>
                    <h3 style={{ fontSize: '1.1rem', marginBottom: '0.75rem', color: 'var(--text-main)' }}>Official Description</h3>
                    <p style={{ color: 'var(--text-main)', fontSize: '1.05rem', lineHeight: '1.7', whiteSpace: 'pre-wrap' }}>
                      {issue.description}
                    </p>
                  </div>
                </div>
              </div>

              {/* Map Interaction */}
              <div className="card" style={{ padding: '1.5rem' }}>
                <div className="flex justify-between items-center" style={{ marginBottom: '1rem' }}>
                  <h3 style={{ fontSize: '1.2rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <MapPin size={20} color="var(--gov-primary)" /> Geographic Location verified
                  </h3>
                  <a 
                    href={`https://www.google.com/maps/search/?api=1&query=${issue.location.lat},${issue.location.lng}`} 
                    target="_blank" 
                    rel="noreferrer"
                    className="btn btn-outline"
                    style={{ padding: '6px 12px', fontSize: '0.85rem' }}
                  >
                    Open in Google Maps <ExternalLink size={14} />
                  </a>
                </div>
                <div style={{ height: '350px', width: '100%', borderRadius: '4px', overflow: 'hidden', border: '1px solid var(--border-color)', zIndex: 0 }}>
                  <MapContainer center={[issue.location.lat, issue.location.lng]} zoom={15} style={{ height: '100%', width: '100%' }}>
                    <TileLayer
                      attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a>'
                      url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    />
                    <Marker position={[issue.location.lat, issue.location.lng]} />
                  </MapContainer>
                </div>
              </div>
            </div>

            {/* Right Section: Community & Status Panel */}
            <div style={{ flex: '0 1 350px', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              
              {/* Community Actions */}
              <div className="card" style={{ padding: '1.5rem', textAlign: 'center' }}>
                <h3 style={{ fontSize: '1.2rem', marginBottom: '1.5rem' }}>Community Support</h3>
                
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: '1.5rem' }}>
                  <span style={{ fontSize: '3rem', fontWeight: '700', color: 'var(--gov-accent)', lineHeight: '1' }}>{issue.upvotes || 0}</span>
                  <span style={{ color: 'var(--text-muted)', textTransform: 'uppercase', fontSize: '0.8rem', letterSpacing: '1px', marginTop: '4px' }}>Citizen Upvotes</span>
                </div>
                
                <button 
                  className={`btn ${isUpvoted ? 'btn-outline' : 'btn-primary'}`} 
                  style={{ width: '100%', marginBottom: '1rem', backgroundColor: isUpvoted ? 'rgba(0, 86, 179, 0.1)' : '', borderColor: isUpvoted ? 'var(--gov-accent)' : '', color: isUpvoted ? 'var(--gov-accent)' : '' }}
                  onClick={handleUpvote}
                >
                  <ThumbsUp size={18} fill={isUpvoted ? "currentColor" : "none"} /> 
                  {isUpvoted ? 'Upvoted' : 'Upvote This Issue'}
                </button>

                <button className="btn btn-outline" style={{ width: '100%' }} onClick={handleShare}>
                  <Share2 size={18} /> {copied ? 'Link Copied!' : 'Share Issue'}
                </button>
              </div>

              {/* Status Timeline */}
              <div className="card" style={{ padding: '1.5rem' }}>
                <h3 style={{ fontSize: '1.1rem', marginBottom: '1.5rem', paddingBottom: '0.75rem', borderBottom: '1px solid var(--border-color)' }}>Resolution Progress</h3>
                
                <div style={{ position: 'relative', paddingLeft: '20px', marginLeft: '10px' }}>
                  <div style={{ position: 'absolute', top: 0, bottom: 0, left: 0, width: '2px', backgroundColor: 'var(--border-color)', zIndex: 1 }}></div>
                  
                  {STAGES.map((stage, index) => {
                    const isCompleted = index <= visualStageIndex;
                    const isActive = index === visualStageIndex;
                    
                    return (
                      <div key={stage} style={{ position: 'relative', paddingBottom: index === STAGES.length - 1 ? '0' : '2rem', opacity: isCompleted ? 1 : 0.5 }}>
                        <div style={{ 
                          position: 'absolute', 
                          left: '-25px', 
                          width: '12px', 
                          height: '12px', 
                          borderRadius: '50%', 
                          backgroundColor: isActive ? 'var(--gov-accent)' : (isCompleted ? '#28a745' : 'var(--border-color)'),
                          border: isActive ? '3px solid #cce5ff' : 'none',
                          zIndex: 2,
                          transform: isActive ? 'translateX(-1.5px) translateY(-1.5px)' : ''
                        }}></div>
                        
                        <div style={{ fontWeight: isActive ? '700' : (isCompleted ? '600' : '400'), color: isActive ? 'var(--gov-accent)' : 'var(--text-main)', fontSize: '0.95rem' }}>
                          {stage}
                        </div>
                        {isActive && (
                          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '4px' }}>Current active stage</div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Information Metadata */}
              <div className="card" style={{ padding: '1.5rem' }}>
                <h3 style={{ fontSize: '1.1rem', marginBottom: '1rem', paddingBottom: '0.75rem', borderBottom: '1px solid var(--border-color)' }}>Official Record</h3>
                
                <div className="flex-col gap-4">
                  <div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '2px', display: 'flex', alignItems: 'center', gap: '6px' }}><Hash size={12}/> Report ID</div>
                    <div style={{ fontFamily: 'monospace', fontSize: '0.9rem' }}>{issue._id}</div>
                  </div>
                  
                  <div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '2px', display: 'flex', alignItems: 'center', gap: '6px' }}><Calendar size={12}/> Reported On</div>
                    <div style={{ fontSize: '0.95rem' }}>{new Date(issue.createdAt).toLocaleString()}</div>
                  </div>

                  <div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '2px', display: 'flex', alignItems: 'center', gap: '6px' }}><Clock size={12}/> Last Updated</div>
                    <div style={{ fontSize: '0.95rem' }}>{new Date(issue.updatedAt).toLocaleString()}</div>
                  </div>
                  
                  <div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '2px', display: 'flex', alignItems: 'center', gap: '6px' }}><Tag size={12}/> Category</div>
                    <div style={{ fontSize: '0.95rem' }}>{issue.category}</div>
                  </div>
                </div>
              </div>

            </div>
          </div>
        </main>
      </div>

      <footer className="official-footer">
        © 2026 Municipal Smart City Platform | UrbanFix Civic Reporting System
      </footer>
    </div>
  );
};

export default IssueDetails;
