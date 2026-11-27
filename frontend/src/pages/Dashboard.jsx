import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [applications, setApplications] = useState([]);
  const [resumes, setResumes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [username, setUsername] = useState("");
  const [activeTab, setActiveTab] = useState("resumes"); // "resumes" | "applications"

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [statsRes, appsRes, resumesRes, profileRes] = await Promise.all([
          api.get("resumes/dashboard-stats/"),
          api.get("resumes/applications/"),
          api.get("resumes/").catch(() => ({ data: [] })),
          api.get("auth/profile/").catch(() => null),
        ]);
        setStats(statsRes.data);
        setApplications(appsRes.data || []);
        setResumes(resumesRes.data || []);
        if (profileRes?.data?.username) {
          setUsername(profileRes.data.username);
        }
      } catch (error) {
        console.error("Error loading dashboard statistics", error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good Morning";
    if (hour < 17) return "Good Afternoon";
    return "Good Evening";
  };

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto space-y-6 animate-pulse">
        <div className="space-y-2">
          <div className="h-8 bg-slate-200 rounded-xl w-64"></div>
          <div className="h-4 bg-slate-100 rounded-lg w-80"></div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="h-48 bg-slate-100 rounded-2xl"></div>
          <div className="h-48 bg-slate-100 rounded-2xl"></div>
          <div className="h-48 bg-slate-100 rounded-2xl"></div>
        </div>
        <div className="h-64 bg-slate-100 rounded-2xl"></div>
      </div>
    );
  }

  const totalApplications = applications.length;
  const interviewing = applications.filter(
    (a) => a.status === "INTERVIEWING" || a.status === "PHONE_SCREEN"
  ).length;
  const totalAnalyses = stats?.total_analyses || 0;
  const avgAtsScore = stats?.average_ats_score || 0;
  const scoreHistory = stats?.ats_score_history || [];

  const statusBadges = {
    APPLIED: "bg-slate-100 text-slate-600",
    PHONE_SCREEN: "bg-amber-50 text-amber-700 border border-amber-200",
    INTERVIEWING: "bg-orange-50 text-orange-700 border border-orange-200",
    OFFER: "bg-emerald-50 text-emerald-700 border border-emerald-200",
    REJECTED: "bg-red-50 text-red-600 border border-red-200",
    ACCEPTED: "bg-emerald-50 text-emerald-700 border border-emerald-200",
  };

  const renderChart = () => {
    if (scoreHistory.length === 0) {
      return (
        <div className="h-36 flex items-center justify-center text-slate-400 text-xs font-medium">
          Run an ATS check on any resume to see your score trend here.
        </div>
      );
    }

    const width = 500;
    const height = 140;
    const paddingX = 28;
    const paddingY = 20;

    const points = scoreHistory.map((item, index) => {
      const x =
        scoreHistory.length > 1
          ? paddingX + (index / (scoreHistory.length - 1)) * (width - paddingX * 2)
          : width / 2;
      const y = height - paddingY - (item.score / 100) * (height - paddingY * 2);
      return { x, y, score: item.score, date: item.date };
    });

    const pathD =
      points.length > 0
        ? `M ${points[0].x} ${points[0].y} ` +
          points.slice(1).map((p) => `L ${p.x} ${p.y}`).join(" ")
        : "";

    const areaD =
      points.length > 0
        ? `M ${points[0].x} ${height - paddingY} ` +
          points.map((p) => `L ${p.x} ${p.y}`).join(" ") +
          ` L ${points[points.length - 1].x} ${height - paddingY} Z`
        : "";

    return (
      <div className="relative w-full overflow-x-auto pt-1">
        <svg className="w-full min-w-[360px] h-36" viewBox={`0 0 ${width} ${height}`}>
          <defs>
            <linearGradient id="formaOrangeArea" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#F97316" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#F97316" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          <line x1={paddingX} y1={paddingY} x2={width - paddingX} y2={paddingY} stroke="#f1f5f9" strokeDasharray="3 3" />
          <line x1={paddingX} y1={height / 2} x2={width - paddingX} y2={height / 2} stroke="#f1f5f9" strokeDasharray="3 3" />
          <line x1={paddingX} y1={height - paddingY} x2={width - paddingX} y2={height - paddingY} stroke="#e2e8f0" />

          {areaD && <path d={areaD} fill="url(#formaOrangeArea)" />}

          {pathD && (
            <path
              d={pathD}
              fill="none"
              stroke="#F97316"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          )}

          {points.map((p, i) => (
            <g key={i} className="group cursor-pointer">
              <circle
                cx={p.x}
                cy={p.y}
                r="4"
                fill="#ffffff"
                stroke="#F97316"
                strokeWidth="2.5"
                className="transition-all"
              />
              <text
                x={p.x}
                y={p.y - 10}
                textAnchor="middle"
                className="text-[10px] font-bold fill-slate-800 opacity-0 group-hover:opacity-100 transition-opacity"
              >
                {p.score}%
              </text>
            </g>
          ))}
        </svg>
      </div>
    );
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8 font-sans text-slate-900">
      {/* Greeting Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            {getGreeting()}, {username || "there"}!
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            A new day, a new opportunity! Let's build something interview-ready together.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to="/ats"
            className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors"
          >
            Run ATS Check
          </Link>
          <Link
            to="/builder"
            className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors"
          >
            + Create Resume
          </Link>
        </div>
      </div>

      {/* 3 AI Quick-Action Cards (Forma Style) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Card 1: Build Resume */}
        <Link
          to="/builder"
          className="group relative bg-gradient-to-b from-slate-50/90 to-white border border-slate-200/80 rounded-2xl p-5 hover:border-orange-300 hover:shadow-md transition-all overflow-hidden flex flex-col justify-between min-h-[195px]"
        >
          <div className="space-y-1 relative z-10">
            <h2 className="text-sm font-bold text-slate-900 group-hover:text-[#F97316] transition-colors">
              Help me build my resume
            </h2>
            <p className="text-xs text-slate-500">
              Start fresh or export a clean, ATS-ready PDF layout.
            </p>
          </div>

          <div className="mt-5 flex justify-center relative">
            <div className="w-40 h-24 bg-white border border-slate-200 rounded-t-xl shadow-xs p-3 space-y-2 translate-y-2 group-hover:translate-y-0 transition-transform">
              <div className="flex items-center justify-between">
                <div className="w-16 h-2 bg-slate-800 rounded-full"></div>
                <span className="text-[#F97316] text-xs font-bold">✦</span>
              </div>
              <div className="w-24 h-1.5 bg-slate-200 rounded-full"></div>
              <div className="w-full h-1.5 bg-slate-100 rounded-full"></div>
              <div className="w-5/6 h-1.5 bg-slate-100 rounded-full"></div>
            </div>
          </div>
        </Link>

        {/* Card 2: Cover Letter */}
        <Link
          to="/cover-letter"
          className="group relative bg-gradient-to-b from-slate-50/90 to-white border border-slate-200/80 rounded-2xl p-5 hover:border-orange-300 hover:shadow-md transition-all overflow-hidden flex flex-col justify-between min-h-[195px]"
        >
          <div className="space-y-1 relative z-10">
            <h2 className="text-sm font-bold text-slate-900 group-hover:text-[#F97316] transition-colors">
              Help me craft a cover letter
            </h2>
            <p className="text-xs text-slate-500">
              AI will generate a personalized cover letter instantly.
            </p>
          </div>

          <div className="mt-5 flex justify-center relative">
            <div className="w-40 h-24 bg-white border border-slate-200 rounded-t-xl shadow-xs p-3 space-y-2 translate-y-2 group-hover:translate-y-0 transition-transform relative">
              <span className="inline-block text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-orange-50 text-[#F97316] border border-orange-200">
                Cover Letter
              </span>
              <div className="w-28 h-1.5 bg-slate-200 rounded-full"></div>
              <div className="w-full h-1.5 bg-slate-100 rounded-full"></div>
              <div className="w-4/5 h-1.5 bg-slate-100 rounded-full"></div>
            </div>
          </div>
        </Link>

        {/* Card 3: Job Match */}
        <Link
          to="/match"
          className="group relative bg-gradient-to-b from-slate-50/90 to-white border border-slate-200/80 rounded-2xl p-5 hover:border-orange-300 hover:shadow-md transition-all overflow-hidden flex flex-col justify-between min-h-[195px]"
        >
          <div className="space-y-1 relative z-10">
            <h2 className="text-sm font-bold text-slate-900 group-hover:text-[#F97316] transition-colors">
              Help me find the right job match
            </h2>
            <p className="text-xs text-slate-500">
              See how well your resume fits a target job description.
            </p>
          </div>

          <div className="mt-5 flex justify-center relative">
            <div className="w-40 h-24 bg-white border border-slate-200 rounded-t-xl shadow-xs p-3 space-y-2 translate-y-2 group-hover:translate-y-0 transition-transform">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-slate-700">Match Score</span>
                <span className="text-[10px] font-bold text-[#F97316]">92%</span>
              </div>
              <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                <div className="w-[92%] h-full bg-[#F97316] rounded-full"></div>
              </div>
              <div className="w-3/4 h-1.5 bg-slate-100 rounded-full"></div>
              <div className="w-1/2 h-1.5 bg-slate-100 rounded-full"></div>
            </div>
          </div>
        </Link>
      </div>

      {/* Live Metrics + ATS Trend Strip */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-4 grid grid-cols-2 gap-3.5">
          <div className="bg-white border border-slate-200/80 rounded-2xl p-4 flex flex-col justify-between">
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Avg ATS Score</span>
            <div className="text-2xl font-extrabold text-[#F97316] mt-2">{avgAtsScore}%</div>
          </div>
          <div className="bg-white border border-slate-200/80 rounded-2xl p-4 flex flex-col justify-between">
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">AI Reviews</span>
            <div className="text-2xl font-extrabold text-slate-900 mt-2">{totalAnalyses}</div>
          </div>
          <div className="bg-white border border-slate-200/80 rounded-2xl p-4 flex flex-col justify-between">
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Applications</span>
            <div className="text-2xl font-extrabold text-slate-900 mt-2">{totalApplications}</div>
          </div>
          <div className="bg-white border border-slate-200/80 rounded-2xl p-4 flex flex-col justify-between">
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Interviewing</span>
            <div className="text-2xl font-extrabold text-slate-900 mt-2">{interviewing}</div>
          </div>
        </div>

        <div className="lg:col-span-8 bg-white border border-slate-200/80 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">ATS Score Trend</h3>
            <span className="text-[11px] font-semibold text-slate-400">{scoreHistory.length} evaluations</span>
          </div>
          {renderChart()}
        </div>
      </div>

      {/* Tabbed Section: Recently Opened Resumes (Thumbnails) / Application Pipeline */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200/80 pb-3">
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => setActiveTab("resumes")}
              className={`text-sm font-semibold pb-1 transition-colors cursor-pointer ${
                activeTab === "resumes"
                  ? "text-slate-900 border-b-2 border-[#F97316]"
                  : "text-slate-400 hover:text-slate-700"
              }`}
            >
              Recently Uploaded ({resumes.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("applications")}
              className={`text-sm font-semibold pb-1 transition-colors cursor-pointer ${
                activeTab === "applications"
                  ? "text-slate-900 border-b-2 border-[#F97316]"
                  : "text-slate-400 hover:text-slate-700"
              }`}
            >
              Application Pipeline ({applications.length})
            </button>
          </div>

          <Link
            to={activeTab === "resumes" ? "/resumes" : "/applications"}
            className="text-xs font-semibold text-slate-500 hover:text-[#F97316] transition-colors"
          >
            View All →
          </Link>
        </div>

        {activeTab === "resumes" ? (
          resumes.length === 0 ? (
            <div className="bg-slate-50/70 border border-dashed border-slate-200 rounded-2xl p-10 text-center space-y-3">
              <p className="text-xs font-medium text-slate-500">No resumes uploaded yet.</p>
              <Link
                to="/upload"
                className="inline-flex px-4 py-2 rounded-xl bg-[#F97316] text-white text-xs font-semibold hover:bg-[#ea580c] transition-colors"
              >
                + Upload Your First PDF
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {resumes.slice(0, 4).map((resume, idx) => (
                <div
                  key={resume.id}
                  className="group bg-white border border-slate-200/80 rounded-2xl p-3 hover:border-orange-300 hover:shadow-md transition-all flex flex-col justify-between"
                >
                  {/* Miniature Resume Thumbnail Preview */}
                  <div className="h-36 bg-slate-50 border border-slate-100 rounded-xl p-3 mb-3 overflow-hidden relative flex gap-2">
                    <div className={`w-1/3 rounded-lg p-1.5 space-y-1.5 ${idx % 2 === 0 ? "bg-orange-50" : "bg-slate-200/60"}`}>
                      <div className="w-6 h-6 rounded-full bg-white border border-slate-200 mx-auto"></div>
                      <div className="h-1 bg-slate-300 rounded w-full"></div>
                      <div className="h-1 bg-slate-300 rounded w-3/4"></div>
                    </div>
                    <div className="flex-1 space-y-2 py-1">
                      <div className="h-2 bg-slate-800 rounded w-3/4"></div>
                      <div className="h-1 bg-slate-300 rounded w-full"></div>
                      <div className="h-1 bg-slate-200 rounded w-5/6"></div>
                      <div className="h-1 bg-slate-200 rounded w-full"></div>
                      <div className="h-1 bg-slate-200 rounded w-2/3"></div>
                    </div>

                    <div className="absolute inset-x-2 bottom-2 flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Link
                        to={`/ats?resume_id=${resume.id}`}
                        className="flex-1 text-center py-1 rounded-lg bg-white border border-slate-200 text-[10px] font-bold text-slate-800 hover:bg-slate-50 shadow-xs"
                      >
                        ATS
                      </Link>
                      <Link
                        to={`/analysis?resume_id=${resume.id}`}
                        className="flex-1 text-center py-1 rounded-lg bg-[#F97316] text-[10px] font-bold text-white hover:bg-[#ea580c] shadow-xs"
                      >
                        AI Review
                      </Link>
                    </div>
                  </div>

                  <div className="px-1">
                    <h4 className="text-xs font-bold text-slate-900 truncate">{resume.title}</h4>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Uploaded {new Date(resume.uploaded_at).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )
        ) : applications.length === 0 ? (
          <div className="bg-slate-50/70 border border-dashed border-slate-200 rounded-2xl p-10 text-center space-y-3">
            <p className="text-xs font-medium text-slate-500">No job applications logged yet.</p>
            <Link
              to="/applications"
              className="inline-flex px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors"
            >
              + Log Application
            </Link>
          </div>
        ) : (
          <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-400 font-bold text-[10px] tracking-wider uppercase bg-slate-50/80">
                    <th className="py-3 px-4">Company</th>
                    <th className="py-3 px-4">Job Title</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Applied Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {applications.slice(0, 6).map((app) => (
                    <tr key={app.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-4 font-bold text-slate-900">{app.company}</td>
                      <td className="py-3.5 px-4 text-slate-600 font-medium">{app.job_title}</td>
                      <td className="py-3.5 px-4">
                        <span className={`inline-flex px-2.5 py-1 rounded-lg text-[11px] font-semibold ${statusBadges[app.status] || "bg-slate-100 text-slate-600"}`}>
                          {app.status.replace(/_/g, " ")}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right text-slate-400 font-mono text-[11px]">
                        {app.applied_date}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}