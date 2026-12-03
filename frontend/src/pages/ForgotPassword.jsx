import { Link, useNavigate } from 'react-router-dom';
import { PasswordCard } from '../components/PasswordUI';

export default function ForgotPassword() {
  const navigate = useNavigate();

  return (
    <div className="welcome-hero">
      <div className="auth-card !max-w-[440px]">
        <h1>Paperbacks</h1>

        <PasswordCard
          recover
          bare
          onDone={() => setTimeout(() => navigate('/welcome'), 1500)}
        />

        <p className="text-center text-sm mt-4">
          <Link to="/welcome" className="link">Back to Log In</Link>
        </p>
      </div>
    </div>
  );
}