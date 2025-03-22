import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { GoogleOAuthProvider, GoogleLogin } from '@react-oauth/google';

const Login = () => {
  const navigate = useNavigate();
  const [error, setError] = useState(null);

  const clientId = "YOUR_GOOGLE_OAUTH_CLIENT_ID";

  const handleLoginSuccess = (response) => {
    console.log('Login Success:', response);
    navigate('/home');
  };

  const handleLoginFailure = (error) => {
    console.error('Login Failed:', error);
    setError('Google login failed. Please try again.');
  };

  const handleGuestLogin = () => {
    navigate('/home');
  };

  const handleRegisterRedirect = () => {
    navigate('/register');
  };

  return (
    <div className="login-container">
      <h2>Login to Your Account</h2>
      {error && <p className="error-message">{error}</p>}

      <GoogleLogin
        clientId={clientId}
        buttonText="Login with Google"
        onSuccess={handleLoginSuccess}
        onFailure={handleLoginFailure}
        cookiePolicy="single_host_origin"
        responseType="code,token"
      />

      <div className="or-divider">
        <span>or</span>
      </div>

      <button className="guest-login-btn" onClick={handleGuestLogin}>
        Continue as Guest
      </button>

      <p className="register-redirect">
        Don't have an account?{' '}
        <span onClick={handleRegisterRedirect} className="register-link">Register</span>
      </p>
    </div>
  );
};

export default Login;
