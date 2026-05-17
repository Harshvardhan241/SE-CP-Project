import { useState, useContext, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { API_BASE_URL } from '../config';
import { AuthContext } from '../context/AuthContext';
import { ArrowLeft, MapPin, Building2, AlertTriangle, LocateFixed, Camera, X } from 'lucide-react';
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from 'react-leaflet';
import Webcam from 'react-webcam';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

const LocationPicker = ({ position, setPosition }) => {
  useMapEvents({
    click(e) {
      setPosition(e.latlng);
    },
  });
  return position === null ? null : (
    <Marker position={position}></Marker>
  );
};

const MapUpdater = ({ position }) => {
  const map = useMap();
  useEffect(() => {
    if (position) {
      map.flyTo(position, map.getZoom());
    }
  }, [position, map]);
  return null;
};

const ReportIssue = () => {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();

  const [category, setCategory] = useState('Pothole');
  const [description, setDescription] = useState('');
  const [position, setPosition] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [loading, setLoading] = useState(false);
  const [locationLoading, setLocationLoading] = useState(false);
  const [showCamera, setShowCamera] = useState(false);
  const webcamRef = useRef(null);
  const [error, setError] = useState('');

  const defaultCenter = [18.5204, 73.8567]; // Pune center

  useEffect(() => {
    if (!user || user.role !== 'Citizen') {
      navigate('/login?role=Citizen');
    }
  }, [user, navigate]);

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        setError('Image must be less than 5MB');
        setImageFile(null);
        setImagePreview('');
        return;
      }
      setError('');
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
      setShowCamera(false);
    }
  };

  const capturePhoto = useCallback(async () => {
    const imageSrc = webcamRef.current.getScreenshot();
    if (imageSrc) {
      let areaName = 'Location: Not available';
      if (position) {
        try {
          const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${position.lat}&lon=${position.lng}`);
          const data = await res.json();
          areaName = data.display_name ? `Location: ${data.display_name.split(',').slice(0, 3).join(',')} (${position.lat.toFixed(4)}, ${position.lng.toFixed(4)})` : `Location: ${position.lat.toFixed(5)}, ${position.lng.toFixed(5)}`;
        } catch (e) {
          areaName = `Location: ${position.lat.toFixed(5)}, ${position.lng.toFixed(5)}`;
        }
      }

      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        
        // Draw original image
        ctx.drawImage(img, 0, 0);

        // Configure watermark style
        ctx.fillStyle = 'rgba(0, 0, 0, 0.6)'; // Semi-transparent black background
        ctx.fillRect(0, canvas.height - 60, canvas.width, 60);

        ctx.font = '16px Arial';
        ctx.fillStyle = 'white';
        ctx.textAlign = 'left';

        // Add Timestamp
        const dateStr = new Date().toLocaleString();
        ctx.fillText(`Date: ${dateStr}`, 15, canvas.height - 35);

        // Add Area Name (or GPS)
        ctx.fillText(areaName, 15, canvas.height - 15);

        // Convert canvas back to image
        const watermarkedDataUrl = canvas.toDataURL('image/jpeg', 0.9);
        
        fetch(watermarkedDataUrl)
          .then(res => res.blob())
          .then(blob => {
            const file = new File([blob], "camera-capture.jpg", { type: "image/jpeg" });
            setImageFile(file);
            setImagePreview(watermarkedDataUrl);
            setShowCamera(false);
          });
      };
      img.src = imageSrc;
    }
  }, [webcamRef, position]);

  const handleGetLocation = () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser');
      return;
    }
    setLocationLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setPosition({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setLocationLoading(false);
        setError('');
      },
      (err) => {
        setError('Unable to retrieve your location. Please ensure location permissions are granted.');
        setLocationLoading(false);
      }
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!position) {
      setError('A precise location must be mapped to submit an official report.');
      return;
    }
    setError('');
    setLoading(true);

    try {
      const formData = new FormData();
      formData.append('category', category);
      formData.append('description', description);
      formData.append('lat', position.lat);
      formData.append('lng', position.lng);
      if (imageFile) {
        formData.append('image', imageFile);
      }

      await axios.post(
        `${API_BASE_URL}/api/issues`,
        formData,
        {
          headers: { 
            Authorization: `Bearer ${user.token}`,
            'Content-Type': 'multipart/form-data'
          }
        }
      );
      navigate('/citizen-dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Submission failed. Please try again.');
    } finally {
      setLoading(false);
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
      </header>

      <main className="main-content flex justify-center" style={{ backgroundColor: 'var(--bg-page)' }}>
        <div className="card" style={{ width: '100%', maxWidth: '850px', padding: '2.5rem' }}>
          
          <button className="btn btn-ghost" style={{ marginBottom: '1.5rem', paddingLeft: 0 }} onClick={() => navigate('/citizen-dashboard')}>
            <ArrowLeft size={18} /> Back to Dashboard
          </button>

          <div style={{ borderBottom: '2px solid var(--border-color)', paddingBottom: '1.5rem', marginBottom: '2rem' }}>
            <h2 style={{ fontSize: '2rem', color: 'var(--gov-primary)', display: 'flex', alignItems: 'center', gap: '10px' }}>
              <AlertTriangle size={28} color="var(--gov-primary)"/> File Official Report
            </h2>
            <p style={{ color: 'var(--text-muted)', marginTop: '0.5rem' }}>
              Please provide accurate issue details and pinpoint the exact map location for municipal authorities to process the request.
            </p>
          </div>

          {error && <div style={{ color: '#856404', backgroundColor: '#fff3cd', borderColor: '#ffeeba', padding: '12px', borderRadius: '4px', marginBottom: '1.5rem', border: '1px solid' }}>
            {error}
          </div>}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Issue Category</label>
              <select 
                className="form-control" 
                value={category} 
                onChange={(e) => setCategory(e.target.value)}
              >
                <option value="Pothole">Pothole (Roadway)</option>
                <option value="Garbage">Garbage / Illegal Dumping</option>
                <option value="Streetlight">Streetlight Maintenance</option>
                <option value="Flooding">Flooding / Drainage</option>
                <option value="Road Damage">Severe Road Damage</option>
                <option value="Other">Other Civic Issue</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Detailed Description</label>
              <textarea 
                className="form-control" 
                placeholder="Please describe the issue, landmarks, or any noticeable hazards..." 
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={5}
                required 
              />
            </div>

            <div className="form-group">
              <label className="form-label">Evidence Photo (Optional)</label>
              <div className="flex gap-2" style={{ marginBottom: '1rem' }}>
                <input 
                  type="file" 
                  id="image-upload"
                  style={{ display: 'none' }}
                  accept="image/jpeg, image/png, image/jpg"
                  onChange={handleImageChange}
                />
                <button 
                  type="button" 
                  className="btn btn-outline flex-1 flex items-center justify-center gap-2" 
                  style={{ borderColor: 'var(--gov-primary)', color: 'var(--gov-primary)' }}
                  onClick={() => {
                    handleGetLocation();
                    setShowCamera(true);
                    setImagePreview('');
                  }}
                >
                  <Camera size={18} /> Open Camera
                </button>
                <button 
                  type="button" 
                  className="btn btn-outline flex-1" 
                  style={{ borderColor: 'var(--border-color)' }}
                  onClick={() => {
                    setShowCamera(false);
                    document.getElementById('image-upload').click();
                  }}
                >
                  Upload from Gallery
                </button>
              </div>

              {showCamera && (
                <div style={{ position: 'relative', borderRadius: '4px', overflow: 'hidden', border: '1px solid var(--border-color)', marginBottom: '1rem', backgroundColor: '#000' }}>
                  <Webcam
                    audio={false}
                    ref={webcamRef}
                    screenshotFormat="image/jpeg"
                    videoConstraints={{ facingMode: "environment" }}
                    style={{ width: '100%', height: 'auto', maxHeight: '300px', objectFit: 'cover' }}
                  />
                  <div style={{ position: 'absolute', bottom: '10px', left: '0', right: '0', display: 'flex', justifyContent: 'center', gap: '10px' }}>
                     <button type="button" className="btn btn-primary" onClick={capturePhoto} style={{ padding: '8px 20px', borderRadius: '20px' }}>
                       Capture
                     </button>
                     <button type="button" className="btn btn-ghost" onClick={() => setShowCamera(false)} style={{ backgroundColor: 'rgba(0,0,0,0.5)', color: 'white', padding: '8px 15px', borderRadius: '20px' }}>
                       <X size={16} /> Cancel
                     </button>
                  </div>
                </div>
              )}

              {imagePreview && !showCamera && (
                <div style={{ position: 'relative', borderRadius: '4px', overflow: 'hidden', border: '1px solid var(--border-color)', height: '200px' }}>
                  <img src={imagePreview} alt="Preview" style={{ width: '100%', height: '100%', objectFit: 'contain', backgroundColor: 'var(--gov-secondary)' }} />
                  <button type="button" onClick={() => { setImagePreview(''); setImageFile(null); }} style={{ position: 'absolute', top: '5px', right: '5px', backgroundColor: 'rgba(0,0,0,0.5)', color: 'white', border: 'none', borderRadius: '50%', padding: '5px', cursor: 'pointer' }}>
                    <X size={16} />
                  </button>
                </div>
              )}
            </div>

            <div className="form-group">
              <div className="flex justify-between items-center mb-2">
                <label className="form-label flex items-center gap-2 mb-0" style={{ marginBottom: 0 }}>
                  <MapPin size={18} color="var(--gov-accent)" /> 
                  Geographic Location 
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 'normal' }}>(Click map or tracking)</span>
                </label>
                <button 
                  type="button" 
                  className="btn btn-outline flex items-center gap-2" 
                  style={{ padding: '0.25rem 0.75rem', fontSize: '0.85rem' }}
                  onClick={handleGetLocation}
                  disabled={locationLoading}
                >
                  <LocateFixed size={16} /> {locationLoading ? 'Locating...' : 'Use Live Location'}
                </button>
              </div>
              
              <div style={{ height: '400px', width: '100%', borderRadius: '4px', overflow: 'hidden', border: '1px solid var(--border-color)', boxShadow: 'var(--shadow-sm)' }}>
                <MapContainer center={defaultCenter} zoom={13} style={{ height: '100%', width: '100%' }}>
                  <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a>'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  />
                  <LocationPicker position={position} setPosition={setPosition} />
                  <MapUpdater position={position} />
                </MapContainer>
              </div>
              
              {position && (
                <div style={{ marginTop: '0.75rem', padding: '0.5rem', backgroundColor: 'var(--gov-secondary)', borderLeft: '3px solid var(--gov-accent)', fontSize: '0.9rem', color: 'var(--text-main)' }}>
                  <strong>Logged Coordinates:</strong> {position.lat.toFixed(5)}, {position.lng.toFixed(5)}
                </div>
              )}
            </div>

            <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '1.5rem', marginTop: '1.5rem', display: 'flex', justifyContent: 'flex-end', gap: '1rem' }}>
              <button type="button" className="btn btn-outline" onClick={() => navigate('/citizen-dashboard')}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" style={{ minWidth: '150px' }} disabled={loading}>
                {loading ? 'Processing...' : 'Submit Official Report'}
              </button>
            </div>
          </form>
        </div>
      </main>

      <footer className="official-footer">
        © 2026 Municipal Smart City Platform | UrbanFix Civic Reporting System
      </footer>
    </div>
  );
};

export default ReportIssue;
