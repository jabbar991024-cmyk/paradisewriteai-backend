import React, { useState } from 'react';

export default function AdminPanel({ onBack }) {
    const [password, setPassword] = useState('');
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [users, setUsers] = useState([]);
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const handleLogin = async (e) => {
        e.preventDefault();
        try {
            setIsLoading(true);
            setError('');
            const API_BASE_URL = import.meta.env.VITE_BACKEND_URL || 'https://paradisewriteai-backend.onrender.com';
            const response = await fetch(`${API_BASE_URL}/api/admin/users`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ password })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || 'Failed to authenticate');
            }

            setUsers(data.users);
            setIsAuthenticated(true);
        } catch (err) {
            setError(err.message);
        } finally {
            setIsLoading(false);
        }
    };

    if (!isAuthenticated) {
        return (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '50px 20px', minHeight: '60vh' }}>
                <div style={{ background: 'white', padding: '40px', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.1)', width: '100%', maxWidth: '400px' }}>
                    <h2 style={{ textAlign: 'center', marginBottom: '20px', color: '#333' }}>Admin Support Panel</h2>
                    {error && <div style={{ color: 'red', marginBottom: '15px', textAlign: 'center', padding: '10px', background: '#ffebee', borderRadius: '4px' }}>{error}</div>}
                    <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                        <input
                            type="password"
                            placeholder="Enter Admin Password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                            style={{ padding: '12px', borderRadius: '6px', border: '1px solid #ddd', fontSize: '16px' }}
                        />
                        <button
                            type="submit"
                            disabled={isLoading}
                            style={{ padding: '12px', borderRadius: '6px', background: '#3f51b5', color: 'white', border: 'none', cursor: 'pointer', fontSize: '16px', fontWeight: 'bold' }}
                        >
                            {isLoading ? 'Authenticating...' : 'Access Admin Panel'}
                        </button>
                    </form>
                    <button onClick={onBack} style={{ marginTop: '20px', background: 'none', border: 'none', color: '#666', cursor: 'pointer', width: '100%', textDecoration: 'underline' }}>
                        Return to Dashboard
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div style={{ padding: '40px 20px', maxWidth: '1000px', margin: '0 auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
                <h1 style={{ color: '#333' }}>Admin Panel - Registered Users</h1>
                <button onClick={onBack} style={{ padding: '8px 16px', borderRadius: '6px', background: '#e0e0e0', border: '1px solid #ccc', cursor: 'pointer' }}>
                    Exit Admin Mode
                </button>
            </div>

            <div style={{ background: 'white', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.1)', overflow: 'hidden' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead>
                        <tr style={{ background: '#f5f5f5', borderBottom: '2px solid #ddd' }}>
                            <th style={{ padding: '15px', textAlign: 'left', color: '#555' }}>ID</th>
                            <th style={{ padding: '15px', textAlign: 'left', color: '#555' }}>Name</th>
                            <th style={{ padding: '15px', textAlign: 'left', color: '#555' }}>Email</th>
                            <th style={{ padding: '15px', textAlign: 'left', color: '#555' }}>Registration Date</th>
                        </tr>
                    </thead>
                    <tbody>
                        {users.map(user => (
                            <tr key={user.id} style={{ borderBottom: '1px solid #eee' }}>
                                <td style={{ padding: '15px', color: '#666' }}>#{user.id}</td>
                                <td style={{ padding: '15px', fontWeight: '500' }}>{user.name}</td>
                                <td style={{ padding: '15px', color: '#666' }}>{user.email}</td>
                                <td style={{ padding: '15px', color: '#666' }}>{new Date(user.created_at).toLocaleString()}</td>
                            </tr>
                        ))}
                        {users.length === 0 && (
                            <tr>
                                <td colSpan="4" style={{ padding: '30px', textAlign: 'center', color: '#999' }}>No users found in the database.</td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
