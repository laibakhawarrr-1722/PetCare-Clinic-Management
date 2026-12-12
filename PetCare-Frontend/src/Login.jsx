import React, { useState } from "react";
import { PawPrint, Eye, EyeOff, Heart, ShieldCheck } from "lucide-react";
import "./Login.css";

export default function Login({ onLogin }) {
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch(
        `${import.meta.env.VITE_API_BASE_URL || "http://localhost:5000"}/api/auth/login`,
        {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Invalid email or password");
      }

      if (onLogin) onLogin(data);
    } catch (err) {
      setError(err.message || "Unable to connect to server.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <section className="login-visual">
        <div className="brand-group">
          <div className="brand">
            <div className="brand-icon">
              <PawPrint size={27} />
            </div>
            <span>
              PetCare<span className="brand-dot">.</span>
            </span>
          </div>

          <div className="brand-tagline">
            <h3>Every little life deserves loving care.</h3>
            <p>Compassionate care for happier, healthier pets.</p>
          </div>
        </div>

        <div className="visual-content">
          <span className="welcome-tag">CARE THAT COMES FROM THE HEART</span>
          <h1>
            Because every pet deserves a <em>healthy, happy life.</em>
          </h1>
          <p>
            Your trusted companion in veterinary care.
            Manage your clinic, care for your patients,
            and make every little tail wag.
          </p>

          <div className="pet-image animated-pet-image">
            <img
              src="/petcare-animals.png"
              alt="Cute dog, cat, rabbit, frog and bird"
            />
            <div className="image-caption">
              <Heart size={17} fill="currentColor" />
              <span>Every paw matters</span>
            </div>
          </div>

          <div className="visual-footer">
            <ShieldCheck size={17} />
            <span>Dedicated to better pet healthcare</span>
          </div>
        </div>
      </section>

      <section className="login-form-section">
        <div className="form-wrapper">
          <div className="mobile-brand">
            <PawPrint size={25} /> PetCare
          </div>

          <div className="form-heading">
            <span className="form-label">WELCOME BACK</span>
            <h2>Sign in to your account</h2>
            <p>Enter your details to access your clinic dashboard.</p>
          </div>

          <form onSubmit={handleLogin}>
            <label htmlFor="email">Email address</label>
            <input
              id="email"
              type="email"
              placeholder="name@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <div className="password-label">
              <label htmlFor="password">Password</label>
              <button
                type="button"
                className="forgot-link"
                onClick={() =>
                  setError("Please contact your clinic administrator to reset your password.")
                }
              >
                Forgot password?
              </button>
            </div>

            <div className="password-input">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label="Toggle password visibility"
              >
                {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
              </button>
            </div>

            <label className="remember-row">
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
              />
              Remember me
            </label>

            {error && <div className="login-error">{error}</div>}

            <button className="login-button" type="submit" disabled={loading}>
              {loading ? "Signing in..." : "Sign In to PetCare"}
            </button>
          </form>

          <div className="secure-note">
            <ShieldCheck size={17} />
            <span>Your clinic information is protected.</span>
          </div>

          <p className="form-bottom">
            © 2026 PetCare Veterinary Clinic. All rights reserved.
          </p>
        </div>
      </section>
    </div>
  );
}
