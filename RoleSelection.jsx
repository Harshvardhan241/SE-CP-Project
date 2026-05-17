import { useNavigate } from 'react-router-dom';
import { Users, Shield, Building2 } from 'lucide-react';

const RoleSelection = () => {
  const navigate = useNavigate();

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

      <main className="main-content" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center', marginBottom: '3rem', maxWidth: '800px' }}>
          <h2 style={{ fontSize: '2.5rem', marginBottom: '1rem', color: 'var(--gov-primary)' }}>Official Urban Infrastructure Reporting Portal</h2>
          <p style={{ fontSize: '1.2rem', color: 'var(--text-muted)' }}>
            Please select your appropriate portal to access the secure reporting system.
          </p>
        </div>

        <div className="flex gap-6 justify-center" style={{ flexWrap: 'wrap', width: '100%', maxWidth: '900px' }}>
          
          <div className="card text-center" style={{ flex: '1', minWidth: '300px', padding: '3rem 2rem' }}>
            <Users size={56} color="var(--gov-accent)" style={{ margin: '0 auto 1.5rem auto' }} />
            <h3 style={{ fontSize: '1.5rem', marginBottom: '1rem' }}>Citizen Portal</h3>
            <p style={{ color: 'var(--text-muted)', marginBottom: '2rem', minHeight: '48px' }}>
              Report local infrastructure issues and track their municipal resolution progress.
            </p>
            <button className="btn btn-primary" style={{ width: '100%', padding: '12px' }} onClick={() => navigate('/login?role=Citizen')}>
              Access Citizen Portal
            </button>
          </div>

          <div className="card text-center" style={{ flex: '1', minWidth: '300px', padding: '3rem 2rem' }}>
            <Shield size={56} color="var(--gov-primary)" style={{ margin: '0 auto 1.5rem auto' }} />
            <h3 style={{ fontSize: '1.5rem', marginBottom: '1rem' }}>Authority Portal</h3>
            <p style={{ color: 'var(--text-muted)', marginBottom: '2rem', minHeight: '48px' }}>
              Secure management console for municipal staff to update and resolve reported civic issues.
            </p>
            <button className="btn btn-outline" style={{ width: '100%', padding: '12px', borderColor: 'var(--gov-primary)', color: 'var(--gov-primary)', backgroundColor: 'var(--gov-secondary)' }} onClick={() => navigate('/login?role=Authority')}>
              Access Authority Portal
            </button>
          </div>

        </div>
      </main>

      <footer className="official-footer">
        © 2026 Municipal Smart City Platform | UrbanFix Civic Reporting System
      </footer>
    </div>
  );
};

export default RoleSelection;
