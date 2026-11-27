import { useEffect, useState, useRef } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import api from "../services/api";

export default function Navbar({ toggleSidebar }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  const getPageTitle = (path) => {
    const titleMap = {
      "/dashboard": "Overview",
      "/resumes": "My Resumes",
      "/upload": "Upload Resume",
      "/builder": "Resume Builder",
      "/rewrite": "Resume AI Rewrite",
      "/ats": "ATS Insights",
      "/analysis": "AI Resume Review",
      "/match": "Job Match",
      "/applications": "Applications",
      "/skill-gaps": "Skill Gaps",
      "/interview": "Interview Prep",
      "/cover-letter": "Cover Letter",
      "/history": "Analysis History",
    };
    return titleMap[path] || "ResumeTracker";
  };

  useEffect(() => {
    document.title = `${getPageTitle(location.pathname)} | ResumeTracker`;
  }, [location.pathname]);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const response = await api.get("auth/profile/");
        setUser(response.data);
      } catch (error) {
        console.error("Failed to load user profile", error);
      }
    };
    fetchProfile();
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("access");
    localStorage.removeItem("refresh");
    navigate("/");
  };

  const backendOrigin = (import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000/api/").replace(/\/api\/?$/, "");
  const avatarSrc = user?.profile_picture
    ? user.profile_picture.startsWith("http")
      ? user.profile_picture
      : `${backendOrigin}${user.profile_picture}`
    : null;

  return (
    <header className="bg-white/90 backdrop-blur-md border-b border-slate-200/70 h-14 px-6 flex items-center justify-between text-slate-800 sticky top-0 z-30">
      <div className="flex items-center gap-3">
        <button
          onClick={toggleSidebar}
          className="lg:hidden text-slate-500 hover:text-slate-900 p-1.5 rounded-xl border border-slate-200 bg-slate-50"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>

        <div className="flex items-center gap-2 text-xs">
          <span className="text-slate-400 font-medium hidden sm:inline">Workspace /</span>
          <h1 className="font-semibold text-xs text-slate-900 tracking-tight">{getPageTitle(location.pathname)}</h1>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <Link
          to="/upload"
          className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F97316] hover:bg-[#ea580c] text-white text-xs font-semibold transition-colors shadow-2xs"
        >
          + Upload Resume
        </Link>

        {/* Circular Profile Avatar + Click Dropdown */}
        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            title="Account"
            className="w-9 h-9 rounded-full bg-slate-900 text-white flex items-center justify-center text-xs font-bold border-2 border-slate-200 hover:border-[#F97316] transition-all overflow-hidden cursor-pointer focus:outline-none"
          >
            {avatarSrc ? (
              <img src={avatarSrc} alt="Profile" className="w-full h-full object-cover" />
            ) : (
              <span>{user?.username ? user.username.charAt(0).toUpperCase() : "U"}</span>
            )}
          </button>

          {menuOpen && (
            <div className="absolute right-0 mt-2 w-56 bg-white border border-slate-200 rounded-2xl shadow-lg py-2 z-50">
              <div className="px-4 py-2.5 border-b border-slate-100">
                <p className="text-xs font-bold text-slate-900 truncate">
                  {user?.username || "User"}
                </p>
                {user?.email && (
                  <p className="text-[11px] text-slate-400 truncate mt-0.5">
                    {user.email}
                  </p>
                )}
              </div>

              <div className="p-1.5">
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                >
                  Logout
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}