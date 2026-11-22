import { LogOut } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';

export function Navbar() {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);

  return (
    <header className="topbar">
      <div />
      
      <div className="topbar-actions">
        <div className="user-profile">
          <div className="avatar">
            {user?.name?.charAt(0) ?? 'R'}
          </div>
          <div className="user-info">
            <span className="user-name">{user?.name ?? 'Mayur'}</span>
            <span className="user-email">{user?.email ?? 'mayur@recallhub.dev'}</span>
          </div>
        </div>
        
        <button
          className="icon-button logout-btn"
          aria-label="Sign out"
          onClick={() => {
            logout();
            navigate('/login');
          }}
          title="Sign out"
        >
          <LogOut size={18} />
        </button>
      </div>
    </header>
  );
}
