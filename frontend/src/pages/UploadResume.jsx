import { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";

export default function UploadResume() {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const [title, setTitle] = useState("");
  const [file, setFile] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const validateAndSetFile = (selectedFile) => {
    if (!selectedFile) return;
    if (selectedFile.type === "application/pdf" || selectedFile.name.toLowerCase().endsWith(".pdf")) {
      setFile(selectedFile);
      setError("");
      if (!title) setTitle(selectedFile.name.replace(/\.pdf$/i, ""));
    } else {
      setFile(null);
      setError("Only PDF files are supported.");
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      validateAndSetFile(e.target.files[0]);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      validateAndSetFile(e.dataTransfer.files[0]);
    }
  };

  const handleRemoveFile = () => {
    setFile(null);
    setError("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) {
      setError("Please choose a resume file first.");
      return;
    }
    setError("");
    setLoading(true);
    const formData = new FormData();
    formData.append("title", title || file.name);
    formData.append("resume_file", file);

    try {
      await api.post("resumes/upload/", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      navigate("/resumes");
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.error || "Failed to upload resume.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6 py-4 font-sans text-slate-900">
      <div className="border-b border-slate-200/80 pb-4">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Upload Resume</h1>
        <p className="text-xs text-slate-500 mt-1">
          Upload a text-based PDF resume (max 5MB) to run ATS checks, AI reviews, and job matching.
        </p>
      </div>

      {error && (
        <div className="p-3.5 bg-red-50 border border-red-200 text-red-600 rounded-xl text-xs font-semibold">
          {error}
        </div>
      )}

      <form onSubmit={handleUpload} className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-xs space-y-5">
        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
            Resume Title
          </label>
          <input
            type="text"
            placeholder="e.g. Software Engineer Resume"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="saas-input w-full"
          />
        </div>

        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className="text-center py-9 px-5 space-y-3 border-2 border-dashed border-slate-300 hover:border-[#F97316] rounded-2xl bg-slate-50/60 hover:bg-orange-50/20 transition-colors cursor-pointer"
        >
          <div className="w-11 h-11 rounded-xl bg-white border border-slate-200 text-[#F97316] flex items-center justify-center mx-auto shadow-2xs">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
            </svg>
          </div>
          <div>
            <p className="text-xs text-slate-900 font-semibold">
              Drag & drop your PDF here, or click to browse
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5">
              PDF format only • Maximum size 5MB
            </p>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              fileInputRef.current?.click();
            }}
            className="saas-button-secondary text-xs py-1.5 px-4"
          >
            Browse PDF
          </button>

          <input
            ref={fileInputRef}
            type="file"
            onChange={handleFileChange}
            accept="application/pdf"
            className="hidden"
          />
        </div>

        {file && (
          <div className="p-3 bg-orange-50/70 border border-orange-200 text-slate-800 rounded-xl text-xs font-medium flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 truncate">
              <span className="truncate font-semibold">{file.name}</span>
              <span className="text-[11px] text-slate-500">({(file.size / 1024).toFixed(1)} KB)</span>
            </div>
            <button
              type="button"
              onClick={handleRemoveFile}
              className="text-red-600 hover:text-red-700 font-semibold text-xs flex-shrink-0 cursor-pointer"
            >
              Remove
            </button>
          </div>
        )}

        <div className="flex justify-end pt-1">
          <button
            type="submit"
            disabled={loading}
            className="saas-button-primary text-xs py-2.5 px-6"
          >
            {loading ? "Uploading..." : "Upload Resume"}
          </button>
        </div>
      </form>
    </div>
  );
}