async function test() {
  try {
    const loginRes = await fetch('http://localhost:5000/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role: 'Authority' })
    });
    const loginData = await loginRes.json();
    const token = loginData.token;

    const res = await fetch('http://localhost:5000/api/issues', {
      headers: { Authorization: `Bearer ${token}` }
    });
    const issues = await res.json();
    
    console.log(`Fetched ${issues.length} issues.`);
    issues.slice(0, 5).forEach((issue, idx) => {
      console.log(`Issue ${idx}: category=${issue.category}, location=${JSON.stringify(issue.location)}, image=${issue.image}`);
    });
  } catch (err) {
    console.error('API Error:', err.message);
  }
}

test();
