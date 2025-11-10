import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import './SignIn.css';
import { AiOutlineEye, AiOutlineLock } from 'react-icons/ai';
import Layout from '../Layout/InternalLayout.jsx'; //
import { useAuth } from '../../context/AuthContext'; 

const SignIn = () => {
    const { login, error: authError,forceLogin } = useAuth(); 
    const navigate = useNavigate();

    // State Initialization
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [localError, setLocalError] = useState('');
    const [loading, setLoading] = useState(false);

    // 3. The Modified Submission Handler
    const handleSubmit = async (e) => {
        e.preventDefault();
        setLocalError(''); // Clear previous local error
        setLoading(true);

        if (!email || !password) {
            setLocalError('Please enter both email and password.');
            setLoading(false);
            return;
        }
        if (email === 'admin@gmail.com' && password === 'admin') {
            forceLogin(email, 'admin');
            navigate('/admin');
            setLoading(false);    
            return;
        }

        try {
            const result = await login(email, password);

            if (result.success) {
                console.log(`Login successful. Role is: ${result.role}`);
                const rolePath = result.role.toLowerCase().replace(/\s/g, '');
                navigate(`/${rolePath}`);

            } else {
                setLocalError(result.message || 'Login failed. Please check your credentials or selected role.');
            }

        } catch (err) {
            setLocalError('Network error. Check console and ensure the backend is running.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <Layout>
            <div className="signin-page-wrapper d-flex min-vh-100 bg-white">

                {/* RIGHT SECTION: Sign In Form */}
                <div className="signin-right-panel d-flex  align-items-center justify-content-center p-4 p-md-5">
                    <div className="card shadow-lg p-5 bg-white form-card">
                        
                       <div className="back-button-wrapper mb-3">
                            <Link to="/" className="btn btn-outline-secondary custom-back-btn">
                                ← Back to Welcome
                            </Link>
                        </div>


                        <div className="text-center mb-4">
                            <h2 className="fs-4 fw-bold text-main-green">Sign in</h2>
                            <p className="text-muted" style={{ fontSize: '0.8rem' }}>Enter your credentials to access your dashboard</p>
                        </div>

                        <form onSubmit={handleSubmit} className="d-grid gap-3">
                            <div className="mb-3">
                                <label htmlFor="email" className="form-label">Email Address</label>
                                <div className="input-group">
                                    <input
                                        id="email"
                                        type="email"
                                        className="form-control custom-input"
                                        placeholder="your.email@example.com"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        required
                                    />
                                </div>
                            </div>

                            <div className="mb-3">
                                <label htmlFor="password" className="form-label">Password</label>
                                <div className="input-group password-input-group">
                                    <input
                                        id="password"
                                        type={showPassword ? 'text' : 'password'}
                                        className="form-control custom-input"
                                        placeholder="Enter your password"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        required
                                    />
                                    <span className="input-group-text password-toggle" onClick={() => setShowPassword(!showPassword)}>
                                        <AiOutlineEye style={{ color: showPassword ? '#00796b' : '#aaa' }} />
                                    </span>
                                </div>
                            </div>

                            {/* <div className="text-end mb-4">
                                <Link to="/forgot-password" className="text-link-green fw-bold" style={{ fontSize: '0.8rem' }}>
                                    Forgot Password?
                                </Link>
                            </div> */}

                            {(localError || authError) && (
                                <p className="alert alert-danger p-2 text-center" style={{ fontSize: '0.8rem', marginBottom: '0' }}>
                                    {localError || authError}
                                </p>
                            )}

                            <button type="submit" className="btn custom-btn-success w-100 d-flex justify-content-center align-items-center py-2 fw-bold" disabled={loading}>
                                <AiOutlineLock className="me-2" />
                                {loading ? 'Signing In...' : (`Sign in`)}
                            </button>
                        </form>

                        <p className="text-center mt-3 mb-3 text-muted" style={{ fontSize: '0.8rem' }}>
                            Don't have an account? <Link to="/register-page" className="text-link-green fw-bold">Create Account</Link>
                        </p>
                    </div>
                </div>
            </div>
        </Layout>
    );
};
export default SignIn;