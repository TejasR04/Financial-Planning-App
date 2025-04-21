import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { GoogleLogin } from "@react-oauth/google";
import { jwtDecode } from "jwt-decode";
import axios from "axios";
import "../stylesheets/Login.css";

const Login = () => {
  const navigate = useNavigate();
  const [error, setError] = useState(null);

  const handleLoginSuccess = async (googleResponse) => {
    const token = googleResponse.credential;
    const decoded = jwtDecode(token);

    console.log("Decoded JWT:", decoded);
    let user = null;
    const response = await axios.post("http://localhost:8000/test/User", {
      name: decoded.name,
      email: decoded.email,
    });
    user = response.data;

    navigate("/home");
  };

  const handleLoginError = () => {
    setError("Google login failed. Please try again.");
  };

  const handleGuestLogin = () => {
    navigate("/home");
  };

  const handleRegisterRedirect = () => {
    navigate("/register");
  };

  return (
    <div className="login-container">
      <div className="login-card">
        <h2>Login to Your Account</h2>
        {error && <p className="error-message">{error}</p>}

        <div className="login-button-container">
          <GoogleLogin
            onSuccess={handleLoginSuccess}
            onError={handleLoginError}
            useOneTap
          />
        </div>

        <div className="or-divider">
          <hr />
          <span>or</span>
          <hr />
        </div>

        <button className="guest-login-btn" onClick={handleGuestLogin}>
          Continue as Guest
        </button>

        <p className="register-redirect">
          Don't have an account?{" "}
          <span onClick={handleRegisterRedirect} className="register-link">
            Register
          </span>
        </p>
      </div>
    </div>
  );
};

export default Login;
