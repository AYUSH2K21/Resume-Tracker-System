import { useEffect, useState } from "react";
import api from "../services/api";
import { SkeletonRow } from "../components/LoadingSkeleton";

export default function Applications() {
  const [applications, setApplications] = useState([]);
  const [resumes, setResumes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [company, setCompany] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [jobUrl, setJobUrl] = useState("");
  const [resumeId, setResumeId] = useState("");

  const fetchApplications = async () => {
    try {
      const response = await api.get("resumes/applications/");
      setApplications(response.data);
    } catch (err) {
      console.error(err);
      setError("Failed to load applications.");
    }
  };

  const fetchResumes = async () => {
    try {
      const response = await api.get("resumes/");
      setResumes(response.data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    const init = async () => {
      await Promise.all([fetchApplications(), fetchResumes()]);
      setLoading(false);
    };
    init();
  }, []);

  const resetForm = () => {
    setCompany("");
    setJobTitle("");
    setJobUrl("");
    setResumeId("");
    setIsAdding(false);
    setEditingId(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const payload = {
      company,
      job_title: jobTitle,
      job_url: jobUrl || null,
      resume: resumeId ? parseInt(resumeId) : null,
    };

    try {
      if (editingId) {
        const res = await api.put(`resumes/applications/${editingId}/`, payload);
        setApplications((prev) =>
          prev.map((app) => (app.id === editingId ? res.data : app))
        );
      } else {
        const res = await api.post("resumes/applications/", payload);
        setApplications((prev) => [res.data, ...prev]);
      }
      resetForm();
    } catch (err) {
      console.error(err);
      setError("Failed to save application.");
    }
  };

  const startEdit = (app) => {
    setEditingId(app.id);
    setCompany(app.company);
    setJobTitle(app.job_title);
    setJobUrl(app.job_url || "");
    setResumeId(app.resume ? app.resume.toString() : "");
    setIsAdding(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this application log entry?")) return;
    try {
      await api.delete(`resumes/applications/${id}/`);
      setApplications((prev) => prev.filter((app) => app.id !== id));
    } catch (err) {
      console.error(err);
      alert("Failed to delete application.");
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 max-w-6xl mx-auto">
        <div className="flex justify-between items-center border-b border-slate-200 pb-3">
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">Applications Tracker</h1>
        </div>
        <div className="saas-card p-5 space-y-3">
          <SkeletonRow />
          <SkeletonRow />
          <SkeletonRow />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5 font-sans text-slate-800 max-w-6xl mx-auto">
      <div className="flex justify-between items-center border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Applications Tracker</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Keep a clean log of the companies and roles you have applied to.
          </p>
        </div>
        {!isAdding && (
          <button
            onClick={() => setIsAdding(true)}
            className="saas-button-primary text-xs py-2 px-4"
          >
            + Add Application
          </button>
        )}
      </div>

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 text-red-600 rounded-xl text-xs font-semibold">
          {error}
        </div>
      )}

      {isAdding && (
        <form onSubmit={handleSubmit} className="saas-card p-6 space-y-4">
          <h3 className="text-xs font-bold text-slate-900 border-b border-slate-100 pb-2 uppercase tracking-wider">
            {editingId ? "Edit Application Details" : "Log New Job Application"}
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                Company Name
              </label>
              <input
                type="text"
                placeholder="e.g. Stripe, Google"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                className="saas-input w-full"
                required
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                Job Title
              </label>
              <input
                type="text"
                placeholder="e.g. Software Developer"
                value={jobTitle}
                onChange={(e) => setJobTitle(e.target.value)}
                className="saas-input w-full"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                Submitted Resume
              </label>
              <select
                value={resumeId}
                onChange={(e) => setResumeId(e.target.value)}
                className="saas-input w-full font-semibold cursor-pointer"
              >
                <option value="">-- Unlinked --</option>
                {resumes.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                Posting URL
              </label>
              <input
                type="url"
                placeholder="https://company.com/careers/job"
                value={jobUrl}
                onChange={(e) => setJobUrl(e.target.value)}
                className="saas-input w-full"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={resetForm}
              className="saas-button-secondary text-xs py-2 px-4"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="saas-button-primary text-xs py-2 px-4 font-bold"
            >
              Save Application Log
            </button>
          </div>
        </form>
      )}

      <div className="saas-card overflow-hidden">
        {applications.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <div className="w-11 h-11 rounded-xl bg-orange-50 border border-orange-100 flex items-center justify-center text-[#F97316] mx-auto">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
            </div>
            <p className="text-xs font-bold text-slate-900">No Applications Logged</p>
            <p className="text-xs text-slate-500">
              Click "+ Add Application" to start logging your job applications.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-400 font-bold bg-slate-50 text-[10px] uppercase tracking-wider">
                  <th className="py-3 px-4">Company</th>
                  <th className="py-3 px-4">Role Title</th>
                  <th className="py-3 px-4">Linked Resume</th>
                  <th className="py-3 px-4">Date Applied</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {applications.map((app) => (
                  <tr key={app.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4 font-bold text-slate-900">
                      {app.job_url ? (
                        <a
                          href={app.job_url}
                          target="_blank"
                          rel="noreferrer"
                          className="hover:underline text-[#F97316]"
                        >
                          {app.company} ↗
                        </a>
                      ) : (
                        app.company
                      )}
                    </td>
                    <td className="py-3 px-4 text-slate-600 font-medium">{app.job_title}</td>
                    <td className="py-3 px-4 text-slate-500 font-medium">
                      {app.resume_title || <span className="text-slate-400 italic">None</span>}
                    </td>
                    <td className="py-3 px-4 text-slate-400 font-mono text-[11px]">{app.applied_date}</td>
                    <td className="py-3 px-4 text-right space-x-3">
                      <button
                        onClick={() => startEdit(app)}
                        className="text-[#F97316] hover:underline font-semibold text-xs cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(app.id)}
                        className="text-slate-400 hover:text-red-600 font-medium text-xs cursor-pointer"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}