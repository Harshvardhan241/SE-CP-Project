import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import RoleSelection from './pages/RoleSelection';
import Login from './pages/Login';
import Register from './pages/Register';
import CitizenDashboard from './pages/CitizenDashboard';
import AuthorityDashboard from './pages/AuthorityDashboard';
import ReportIssue from './pages/ReportIssue';
import BrowseIssues from './pages/BrowseIssues';
import IssueDetails from './pages/IssueDetails';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<RoleSelection />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/citizen-dashboard" element={<CitizenDashboard />} />
        <Route path="/report-issue" element={<ReportIssue />} />
        <Route path="/browse-issues" element={<BrowseIssues />} />
        <Route path="/issue/:issueId" element={<IssueDetails />} />
        <Route path="/admin-dashboard" element={<AuthorityDashboard />} />
      </Routes>
    </Router>
  );
}

export default App;
