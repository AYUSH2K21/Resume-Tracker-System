import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";
import { SkeletonCard } from "../components/LoadingSkeleton";

export default function ResumeList() {
  const [resumes, setResumes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchResumes = async () => {
      try {
        const response = await api.get("resumes/");
        setResumes(response.data);
      } catch (err) {
        console.error(err);
        setError("Failed to load resumes.");
      } finally {
        setLoading(false);
      }
    };
    fetchResumes();
  }, []);

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this resume?")) return;
    try {
      await api.delete(`resumes/${id}/delete/`);
      setResumes((prev) => prev.filter((r) => r.id !== id));
    } catch (err) {
      console.error(err);
      alert("Failed to delete resume.");
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 max-w-6xl mx-auto">
        <div className="flex justify-between items-center border-b border-slate-200/80 pb-3">
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">My Resumes</h1>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 font-sans text-slate-800 max-w-6xl mx-auto">
      <div className="border-b border-slate-200/80 pb-4">
        <span className="inline-block text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 bg-orange-50 text-[#F97316] border border-orange-200 rounded-md mb-1">
          Resume Library
        </span>
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">My Resumes</h1>
        <p className="text-xs text-slate-500 font-medium">Manage uploaded PDF resumes and run AI evaluations.</p>
      </div>

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 text-red-600 rounded-xl text-xs font-semibold">
          {error}
        </div>
      )}

      {resumes.length === 0 ? (
        <div className="max-w-lg mx-auto my-10 bg-gradient-to-b from-slate-50/70 to-white border border-dashed border-slate-300 rounded-3xl p-10 text-center space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-white border border-slate-200 shadow-xs flex items-center justify-center mx-auto text-[#F97316]">
            <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.6} d="M9 13h6m-3-3v6m5 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-bold text-slate-900 tracking-tight">
              Your resume library is empty
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed max-w-sm mx-auto">
              Upload an existing PDF resume or create one from scratch to run ATS checks, AI reviews, and job matching.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            <Link
              to="/upload"
              className="px-4 py-2 rounded-xl bg-[#F97316] hover:bg-[#ea580c] text-white text-xs font-semibold transition-colors shadow-xs"
            >
              Upload PDF Resume
            </Link>
            <Link
              to="/builder"
              className="px-4 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-semibold transition-colors"
            >
              Build from Scratch
            </Link>
          </div>

          <div className="pt-4 border-t border-slate-200/70 flex items-center justify-center gap-4 text-[11px] text-slate-400 font-medium">
            <span>PDF up to 5MB</span>
            <span>•</span>
            <span>Instant ATS Score</span>
            <span>•</span>
            <span>Private & Encrypted</span>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {resumes.map((resume) => (
            <div key={resume.id} className="saas-card p-5 flex flex-col justify-between space-y-4">
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="w-9 h-9 rounded-xl bg-orange-50 text-[#F97316] border border-orange-100 flex items-center justify-center">
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                  </div>
                  <span className="saas-badge saas-badge-teal text-[11px]">PDF</span>
                </div>
                <h3 className="text-sm font-bold text-slate-900 line-clamp-1">{resume.title}</h3>
                <p className="text-[11px] text-slate-400 font-mono">
                  Uploaded: {new Date(resume.uploaded_at).toLocaleDateString()}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 flex flex-col gap-2">
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    to={`/ats?resume_id=${resume.id}`}
                    className="saas-button-secondary text-xs py-1.5 text-center justify-center"
                  >
                    ATS Check
                  </Link>
                  <Link
                    to={`/analysis?resume_id=${resume.id}`}
                    className="saas-button-primary text-xs py-1.5 text-center justify-center"
                  >
                    AI Review
                  </Link>
                </div>

                <div className="flex justify-between items-center pt-1 text-[11px]">
                  <a
                    href={resume.resume_file}
                    target="_blank"
                    rel="noreferrer"
                    className="font-bold text-[#F97316] hover:underline transition-colors"
                  >
                    Download Original ↗
                  </a>
                  <button
                    onClick={() => handleDelete(resume.id)}
                    className="font-medium text-slate-400 hover:text-red-600 transition-colors cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}