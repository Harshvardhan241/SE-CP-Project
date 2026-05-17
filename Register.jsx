import { useState, useContext } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';
import { API_BASE_URL } from '../config';
import { AuthContext } from '../context/AuthContext';
import { Building2, UserPlus, ArrowLeft, Upload } from 'lucide-react';

const Register = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    mobile: ''
  });
  const [photo, setPhoto] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  
  const navigate = useNavigate();
  const location = useLocation();
  const queryParams = new URLSearchParams(location.search);
  const role = queryParams.get('role') || 'Citizen';
  
  const { login } = useContext(AuthContext);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handlePhotoChange = (e) => {
    if (e.target.files[0]) {
      setPhoto(e.target.files[0]);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const data = new FormData();
      data.append('name', formData.name);
      data.append('email', formData.email);
      data.append('password', formData.password);
      data.append('mobile', formData.mobile);
      data.append('role', role);
      if (photo) {
        data.append('photo', photo);
      }

      const res = await axios.post(`${API_BASE_URL}/api/auth/register`, data);
      
      login(res.data);
      if (role === 'Citizen') navigate('/citizen-dashboard');
      else navigate('/admin-dashboard');
      
    } catch (err) {
      const detailedError = err.response?.data?.message || err.message || 'Registration failed';
      setError(`Error: ${detailedError}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="official-layout login-page-bg" style={{ minHeight: '100vh', padding: '2rem 1rem' }}>
      <button className="btn btn-ghost" style={{ position: 'absolute', top: '2rem', left: '2rem', padding: '8px', zIndex: 10, backgroundColor: 'white' }} onClick={() => navigate(-1)}>
        <ArrowLeft size={18} /> Back
      </button>

      <main className="main-content flex items-center justify-center">
        <div className="card" style={{ width: '100%', maxWidth: '500px', padding: '3rem 2.5rem' }}>
          <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
             <Building2 size={40} color="var(--gov-primary)" style={{ margin: '0 auto 10px auto' }} />
             <h2 style={{ color: 'var(--gov-primary)' }}>New {role} Account</h2>
             <p style={{ color: 'var(--text-muted)' }}>Complete your official registration below.</p>
          </div>
          
          {error && <div style={{ color: '#856404', backgroundColor: '#fff3cd', borderColor: '#ffeeba', padding: '12px', borderRadius: '4px', marginBottom: '1.5rem', fontSize: '0.9rem', border: '1px solid' }}>
            {error}
          </div>}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '4px', fontWeight: 'bold' }}>Full Name *</label>
              <input type="text" name="name" className="form-control" style={{ width: '100%', padding: '10px' }} required value={formData.name} onChange={handleChange} />
            </div>
            
            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '4px', fontWeight: 'bold' }}>Email Address *</label>
              <input type="email" name="email" className="form-control" style={{ width: '100%', padding: '10px' }} required value={formData.email} onChange={handleChange} />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '4px', fontWeight: 'bold' }}>Mobile Number</label>
              <input type="tel" name="mobile" className="form-control" style={{ width: '100%', padding: '10px' }} value={formData.mobile} onChange={handleChange} />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '4px', fontWeight: 'bold' }}>Password *</label>
              <input type="password" name="password" className="form-control" style={{ width: '100%', padding: '10px' }} required value={formData.password} onChange={handleChange} />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '4px', fontWeight: 'bold' }}>Profile Photo (Optional)</label>
              <div style={{ border: '1px dashed var(--border-color)', padding: '1rem', borderRadius: '4px', textAlign: 'center', cursor: 'pointer', backgroundColor: '#f8fafc' }} onClick={() => document.getElementById('photo-upload').click()}>
                <Upload size={20} color="var(--text-muted)" style={{ margin: '0 auto 10px auto' }} />
                <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>{photo ? photo.name : 'Click to select image file'}</span>
                <input id="photo-upload" type="file" style={{ display: 'none' }} accept="image/*" onChange={handlePhotoChange} />
              </div>
            </div>
            
            <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: '14px', fontSize: '1.05rem', marginTop: '1rem' }} disabled={loading}>
              <UserPlus size={18} /> {loading ? 'Registering...' : 'Complete Registration'}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
};

export default Register;
