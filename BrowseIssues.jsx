import { useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { API_BASE_URL } from '../config';
import { AuthContext } from '../context/AuthContext';
import { Building2, LayoutDashboard, AlertTriangle, List, Search, MapPin, ThumbsUp, Calendar, ChevronRight } from 'lucide-react';

const BrowseIssues = () => {
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [sortBy, setSortBy] = useState('recent'); // recent, upvotes

  useEffect(() => {
    if (!user || user.role !== 'Citizen') {
      navigate('/login?role=Citizen');
    } else {
      fetchIssues();
    }
  }, [user, navigate]);

  const fetchIssues = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${API_BASE_URL}/api/issues`, {
        headers: { Authorization: `Bearer ${user?.token}` }
      });
      setIssues(res.data);
    } catch (err) {
      console.error('Error fetching issues', err);
    } finally {
      setLoading(false);
    }
  };

  const handleUpvote = async (issueId) => {
    try {
      const res = await axios.post(`${API_BASE_URL}/api/issues/${issueId}/upvote`, {}, {
        headers: { Authorization: `Bearer ${user?.token}` }
      });
      
      // Update local state
      setIssues(issues.map(issue => {
        if (issue._id === issueId) {
          return { ...issue, upvotes: res.data.upvotes, upvotedBy: res.data.upvotedBy };
        }
        return issue;
      }));
    } catch (err) {
      console.error('Error upvoting issue', err);
    }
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

  // Filter and Sort Logic
  const filteredIssues = issues.filter(issue => {
    const matchesSearch = issue.category.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          issue.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = categoryFilter ? issue.category === categoryFilter : true;
    const matchesStatus = statusFilter ? issue.status === statusFilter : true;
    return matchesSearch && matchesCategory && matchesStatus;
  }).sort((a, b) => {
    if (sortBy === 'recent') {
      return new Date(b.createdAt) - new Date(a.createdAt);
    } else if (sortBy === 'upvotes') {
      return (b.upvotes || 0) - (a.upvotes || 0);
    }
    return 0;
  });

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
          <button className="active" onClick={() => navigate('/browse-issues')}>
            <List size={20} /> Browse Issues
          </button>
        </aside>

        {/* Main Content Area */}
        <main className="main-content">
          <div style={{ marginBottom: '2rem', paddingBottom: '1rem', borderBottom: '1px solid var(--border-color)' }}>
            <h2 style={{ fontSize: '1.8rem', color: 'var(--gov-primary)' }}>Community Issues Feed</h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem' }}>View and support publicly reported infrastructure issues in the city.</p>
          </div>

          {/* Top Search & Filters Section */}
          <div className="card" style={{ marginBottom: '2rem', display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'flex-end' }}>
            <div style={{ flex: '1', minWidth: '250px' }}>
              <label className="form-label" style={{ fontSize: '0.85rem' }}>Search</label>
              <div style={{ position: 'relative' }}>
                <Search size={18} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                <input 
                  type="text" 
                  className="form-control" 
                  placeholder="Search issues by title, description, or location..." 
                  style={{ paddingLeft: '2.5rem' }}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </div>
            
            <div style={{ width: '180px' }}>
              <label className="form-label" style={{ fontSize: '0.85rem' }}>Issue Category</label>
              <select className="form-control" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
                <option value="">All Categories</option>
                <option value="Pothole">Pothole</option>
                <option value="Garbage">Garbage</option>
                <option value="Streetlight">Streetlight</option>
                <option value="Water Leakage">Water Leakage</option>
                <option value="Illegal Dumping">Illegal Dumping</option>
                <option value="Road Damage">Road Damage</option>
                <option value="Flooding">Flooding</option>
                <option value="Other">Others</option>
              </select>
            </div>

            <div style={{ width: '180px' }}>
              <label className="form-label" style={{ fontSize: '0.85rem' }}>Status</label>
              <select className="form-control" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                <option value="">All Statuses</option>
                <option value="Reported">Reported</option>
                <option value="Pending">Pending</option>
                <option value="Under Review">Under Review</option>
                <option value="In Progress">In Progress</option>
                <option value="Resolved">Resolved</option>
              </select>
            </div>

            <div style={{ width: '160px' }}>
              <label className="form-label" style={{ fontSize: '0.85rem' }}>Sort By</label>
              <select className="form-control" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
                <option value="recent">Most Recent</option>
                <option value="upvotes">Most Upvoted</option>
              </select>
            </div>
          </div>

          {/* Issues Display Layout */}
          {loading ? (
            <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>Loading community issues...</div>
          ) : filteredIssues.length === 0 ? (
            <div className="card text-center" style={{ padding: '4rem 2rem' }}>
              <p style={{ color: 'var(--text-muted)', fontSize: '1.1rem' }}>No issues found matching your criteria.</p>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '1.5rem' }}>
              {filteredIssues.map((issue) => {
                const isUpvoted = issue.upvotedBy?.includes(user?._id);
                return (
                  <div 
                    key={issue._id} 
                    className="card issue-card" 
                    style={{ padding: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column', transition: 'transform 0.2s, box-shadow 0.2s', cursor: 'pointer' }}
                    onClick={() => navigate(`/issue/${issue._id}`)}
                  >
                    {/* Placeholder for Image */}
                    <div style={{ height: '160px', backgroundColor: 'var(--gov-secondary)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
                      {issue.image ? <img src={issue.image} alt={issue.category} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <span>No Image Provided</span>}
                    </div>
                    
                    <div style={{ padding: '1.25rem', flex: 1, display: 'flex', flexDirection: 'column' }}>
                      <div className="flex justify-between items-start" style={{ marginBottom: '0.5rem' }}>
                        <span className={`badge ${getStatusBadgeClass(issue.status)}`}>{issue.status}</span>
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <Calendar size={12} /> {new Date(issue.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      
                      <h3 style={{ fontSize: '1.1rem', marginBottom: '0.5rem', marginTop: '0.5rem' }}>{issue.category} Issue</h3>
                      
                      <p style={{ color: 'var(--text-main)', fontSize: '0.9rem', marginBottom: '1rem', flex: 1, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                        {issue.description}
                      </p>
                      
                      <div className="flex justify-between items-center" style={{ fontSize: '0.85rem', color: 'var(--text-muted)', borderTop: '1px solid var(--border-color)', paddingTop: '1rem' }}>
                        <div className="flex items-center gap-1" style={{ color: 'var(--gov-accent)' }}>
                          <MapPin size={14} /> View Map
                        </div>
                        
                        <button 
                          type="button"
                          className="btn btn-ghost"
                          style={{ padding: '4px 8px', fontSize: '0.85rem', color: isUpvoted ? 'var(--gov-accent)' : 'var(--text-muted)', backgroundColor: isUpvoted ? 'rgba(0, 86, 179, 0.1)' : 'transparent', zIndex: 10, position: 'relative' }}
                          onClick={(e) => { 
                            e.preventDefault();
                            e.stopPropagation(); 
                            handleUpvote(issue._id); 
                          }}
                        >
                          <ThumbsUp size={16} fill={isUpvoted ? "currentColor" : "none"} /> {issue.upvotes || 0}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default BrowseIssues;
