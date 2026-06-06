import { useState } from 'react'
import { SignIn, SignUp } from '@clerk/clerk-react'

export default function Login() {
  const [isSignIn, setIsSignIn] = useState(true)

  const appearanceProps = {
    variables: {
      colorPrimary: '#1a73e8',
      colorBackground: '#ffffff',
      colorInputBackground: '#f8f9fa',
      colorInputText: '#202124',
      colorTextSecondary: '#5f6368',
      colorText: '#202124',
      borderRadius: '8px',
    },
    elements: {
      rootBox: 'clerk-custom-rootbox',
      cardBox: 'clerk-custom-cardbox',
      card: 'clerk-custom-card',
      headerTitle: 'clerk-custom-title',
      headerSubtitle: 'clerk-custom-subtitle',
      footer: 'clerk-hidden-footer',
      scrollBox: 'clerk-custom-scrollbox'
    }
  }

  return (
    <div className="login-container">
      <div className="login-simple-card card-glow animate-fade-in">
        {/* Brand Logo and Title */}
        <div className="login-header">
          <img src="/icon.webp" alt="Elite Logo" className="login-logo-img" />
          <h2 className="login-brand-title">Elite Portal</h2>
          <p className="login-brand-subtitle">
            {isSignIn ? 'Sign in to access faculty registries' : 'Create an account to register'}
          </p>
        </div>

        {/* Clerk Sign In / Sign Up (placed directly under card wrapper, no double div wrapper) */}
        {isSignIn ? (
          <SignIn appearance={appearanceProps} />
        ) : (
          <SignUp appearance={appearanceProps} />
        )}
        
        {/* Custom Clean Toggle Footer */}
        <div className="auth-toggle-footer">
          {isSignIn ? (
            <p>
              New to the portal?{' '}
              <button onClick={() => setIsSignIn(false)} className="auth-toggle-link">
                Create an account
              </button>
            </p>
          ) : (
            <p>
              Already registered?{' '}
              <button onClick={() => setIsSignIn(true)} className="auth-toggle-link">
                Sign in here
              </button>
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
