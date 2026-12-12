import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext.jsx';

const link = ({ isActive }) =>
  `rounded-md px-3 py-1.5 text-sm font-bold ${isActive ? 'bg-lime text-ink' : 'text-white/80 hover:text-white'}`;

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  return (
    <header className="bg-ink">
      <nav className="mx-auto flex max-w-6xl flex-wrap items-center gap-1 px-4 py-3">
        <NavLink to="/" className="mr-4 font-display text-2xl font-extrabold tracking-tight text-white">
          Stubby
        </NavLink>
        {user && (
          <>
            <NavLink to="/" end className={link}>Events</NavLink>
            <NavLink to="/bookings" className={link}>My bookings</NavLink>
            {user.role === 'admin' && <NavLink to="/admin" className={link}>Manage events</NavLink>}
          </>
        )}
        <div className="ml-auto flex items-center gap-3">
          {user ? (
            <>
              <span className="hidden text-sm text-white/70 sm:inline">{user.name}</span>
              <button className="btn-ghost !py-1" onClick={() => { logout(); navigate('/login'); }}>Log out</button>
            </>
          ) : (
            <>
              <NavLink to="/login" className={link}>Log in</NavLink>
              <NavLink to="/register" className={link}>Sign up</NavLink>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
