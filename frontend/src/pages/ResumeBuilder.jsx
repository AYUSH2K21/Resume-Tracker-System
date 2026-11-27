import { useEffect, useState } from "react";
import api from "../services/api";

export default function ResumeBuilder() {
  const [drafts, setDrafts] = useState([]);
  const [selectedDraftId, setSelectedDraftId] = useState("");

  const [title, setTitle] = useState("");
  const [name, setName] = useState("");
  const [location, setLocation] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [website, setWebsite] = useState("");
  const [summary, setSummary] = useState("");

  const [skills, setSkills] = useState("");
  const [experienceHeading, setExperienceHeading] = useState("Projects");
  const [experience, setExperience] = useState([{ role: "", company: "", duration: "", description: "" }]);
  const [education, setEducation] = useState([{ school: "", degree: "", year: "", grade: "" }]);
  const [certifications, setCertifications] = useState("");

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const fetchDrafts = async () => {
    try {
      const response = await api.get("resumes/builder/");
      setDrafts(response.data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchDrafts();
  }, []);

  const clearForm = () => {
    setSelectedDraftId("");
    setTitle("");
    setName("");
    setLocation("");
    setEmail("");
    setPhone("");
    setWebsite("");
    setSummary("");
    setSkills("");
    setExperienceHeading("Projects");
    setExperience([{ role: "", company: "", duration: "", description: "" }]);
    setEducation([{ school: "", degree: "", year: "", grade: "" }]);
    setCertifications("");
  };

  const handleSelectDraft = (e) => {
    const draftId = e.target.value;
    setSelectedDraftId(draftId);
    if (!draftId) {
      clearForm();
      return;
    }
    const draft = drafts.find((d) => d.id.toString() === draftId);
    if (draft) {
      setTitle(draft.title || "");
      setName(draft.personal_info?.name || "");
      setLocation(draft.personal_info?.location || "");
      setEmail(draft.personal_info?.email || "");
      setPhone(draft.personal_info?.phone || "");
      setWebsite(draft.personal_info?.website || "");
      setSummary(draft.personal_info?.summary || "");
      setExperienceHeading(draft.personal_info?.experience_heading || "Projects");
      setCertifications(
        Array.isArray(draft.personal_info?.certifications)
          ? draft.personal_info.certifications.join("\n")
          : ""
      );
      setSkills(draft.skills ? draft.skills.join("\n") : "");
      setEducation(draft.education?.length ? draft.education : [{ school: "", degree: "", year: "", grade: "" }]);
      setExperience(draft.experience?.length ? draft.experience : [{ role: "", company: "", duration: "", description: "" }]);
    }
  };

  const handleAddEdu = () => {
    setEducation([...education, { school: "", degree: "", year: "", grade: "" }]);
  };

  const handleRemoveEdu = (index) => {
    setEducation(education.filter((_, i) => i !== index));
  };

  const handleEduChange = (index, field, value) => {
    setEducation(education.map((edu, i) => (i === index ? { ...edu, [field]: value } : edu)));
  };

  const handleAddExp = () => {
    setExperience([...experience, { role: "", company: "", duration: "", description: "" }]);
  };

  const handleRemoveExp = (index) => {
    setExperience(experience.filter((_, i) => i !== index));
  };

  const handleExpChange = (index, field, value) => {
    setExperience(experience.map((exp, i) => (i === index ? { ...exp, [field]: value } : exp)));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError("");
    setSuccessMsg("");
    setSaving(true);

    const parsedSkills = skills
      .split("\n")
      .map((s) => s.trim())
      .filter((s) => s.length > 0);

    const parsedCerts = certifications
      .split("\n")
      .map((c) => c.trim())
      .filter((c) => c.length > 0);

    const payload = {
      title: title || `${name}'s Resume`,
      personal_info: {
        name,
        location,
        email,
        phone,
        website,
        summary,
        experience_heading: experienceHeading,
        certifications: parsedCerts,
      },
      education: education.filter((edu) => edu.school || edu.degree),
      experience: experience.filter((exp) => exp.company || exp.role || exp.description),
      skills: parsedSkills,
    };

    try {
      if (selectedDraftId) {
        await api.put(`resumes/builder/${selectedDraftId}/`, payload);
        setSuccessMsg("Resume updated successfully!");
      } else {
        const response = await api.post("resumes/builder/", payload);
        const savedId = response.data.id;
        setSelectedDraftId(savedId.toString());
        setSuccessMsg("Resume created successfully!");
      }
      await fetchDrafts();
    } catch (err) {
      console.error(err);
      setError("Failed to save resume builder entry.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteDraft = async () => {
    if (!selectedDraftId) return;
    if (!window.confirm("Are you sure you want to delete this resume draft?")) return;

    setError("");
    setSuccessMsg("");
    try {
      await api.delete(`resumes/builder/${selectedDraftId}/`);
      clearForm();
      setSuccessMsg("Resume draft deleted successfully!");
      await fetchDrafts();
    } catch (err) {
      console.error(err);
      setError("Failed to delete resume draft.");
    }
  };

  const handleDownloadPDF = async () => {
    if (!selectedDraftId) {
      alert("Please save your resume first before downloading.");
      return;
    }
    try {
      const response = await api.get(`resumes/builder/${selectedDraftId}/download/`, {
        responseType: "blob",
      });

      if (response.data.type === "application/json") {
        const text = await response.data.text();
        const errJson = JSON.parse(text);
        alert(errJson.error || "Failed to generate PDF.");
        return;
      }

      const url = window.URL.createObjectURL(new Blob([response.data], { type: "application/pdf" }));
      const link = document.createElement("a");
      link.href = url;
      const downloadName = (title || "Resume").replace(/\s+/g, "_");
      link.setAttribute("download", `${downloadName}_Resume.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      console.error(err);
      alert("Failed to download PDF file.");
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 font-sans text-slate-800">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-200/80 pb-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Resume Builder</h1>
          <p className="text-xs text-slate-500 mt-1">
            Create and export a clean, classic single-column PDF resume.
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <select
            value={selectedDraftId}
            onChange={handleSelectDraft}
            className="saas-input py-1.5 px-3 text-xs cursor-pointer font-semibold"
          >
            <option value="">-- Select Saved Draft --</option>
            {drafts.map((d) => (
              <option key={d.id} value={d.id}>
                {d.title}
              </option>
            ))}
          </select>
          {selectedDraftId && (
            <>
              <button type="button" onClick={clearForm} className="saas-button-secondary py-1.5 px-3 text-xs">
                Start New
              </button>
              <button
                type="button"
                onClick={handleDeleteDraft}
                className="py-1.5 px-3 text-xs font-semibold text-red-600 bg-red-50 hover:bg-red-100 border border-red-200 rounded-xl transition-all cursor-pointer"
              >
                Delete Draft
              </button>
            </>
          )}
        </div>
      </div>

      {error && <div className="p-3 bg-red-50 border border-red-200 text-red-600 rounded-xl text-xs font-semibold">{error}</div>}
      {successMsg && <div className="p-3 bg-orange-50 border border-orange-200 text-orange-800 rounded-xl text-xs font-semibold">{successMsg}</div>}

      <form onSubmit={handleSave} className="space-y-5">
        {/* 1. Document Title */}
        <div className="saas-card p-6 space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 border-b border-slate-100 pb-2">
            1. Document Title
          </h3>
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Resume Title</label>
            <input
              type="text"
              placeholder="e.g. Software Developer Resume"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="saas-input w-full"
              required
            />
          </div>
        </div>

        {/* 2. Personal Details & Summary */}
        <div className="saas-card p-6 space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 border-b border-slate-100 pb-2">
            2. Personal Details & Summary
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Full Name</label>
              <input
                type="text"
                placeholder="John Doe"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="saas-input w-full"
                required
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Location</label>
              <input
                type="text"
                placeholder="City, State"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="saas-input w-full"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Phone Number</label>
              <input
                type="text"
                placeholder="+1 234 567 8900"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="saas-input w-full"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Email Address</label>
              <input
                type="email"
                placeholder="john@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="saas-input w-full"
                required
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1.5">LinkedIn / Portfolio URL</label>
              <input
                type="text"
                placeholder="https://linkedin.com/in/username"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                className="saas-input w-full"
              />
            </div>
          </div>
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Professional Summary</label>
            <textarea
              rows={3}
              placeholder="Write a 2-3 sentence summary highlighting your core stack and experience..."
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              className="saas-input w-full leading-relaxed"
            />
          </div>
        </div>

        {/* 3. Technical Skills */}
        <div className="saas-card p-6 space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 border-b border-slate-100 pb-2">
            3. Technical Skills (One category per line)
          </h3>
          <textarea
            rows={4}
            placeholder={"Languages: Python, JavaScript, SQL\nFrameworks: Django, React, FastAPI\nTools: Git, Docker, PostgreSQL"}
            value={skills}
            onChange={(e) => setSkills(e.target.value)}
            className="saas-input w-full leading-relaxed font-mono text-xs"
          />
        </div>

        {/* 4. Projects / Work Experience */}
        <div className="saas-card p-6 space-y-4">
          <div className="flex flex-wrap justify-between items-center gap-2 border-b border-slate-100 pb-2">
            <div className="flex items-center gap-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                4. {experienceHeading} ({experience.length})
              </h3>
              <select
                value={experienceHeading}
                onChange={(e) => setExperienceHeading(e.target.value)}
                className="saas-input py-1 px-2 text-xs font-semibold"
              >
                <option value="Projects">Section: Projects</option>
                <option value="Experience">Section: Experience</option>
              </select>
            </div>
            <button type="button" onClick={handleAddExp} className="saas-button-secondary text-xs py-1 px-2.5">
              + Add Entry
            </button>
          </div>

          {experience.map((exp, index) => (
            <div key={index} className="saas-card-subtle p-4 space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-xs font-bold text-slate-900">Entry #{index + 1}</span>
                {experience.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveExp(index)}
                    className="text-xs text-red-600 font-bold hover:underline cursor-pointer"
                  >
                    Remove
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                    Project Title / Job Role
                  </label>
                  <input
                    type="text"
                    value={exp.role}
                    onChange={(e) => handleExpChange(index, "role", e.target.value)}
                    className="saas-input w-full"
                    placeholder="E-Commerce Platform"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                    Tech Stack / Company
                  </label>
                  <input
                    type="text"
                    value={exp.company}
                    onChange={(e) => handleExpChange(index, "company", e.target.value)}
                    className="saas-input w-full"
                    placeholder="React, Django, PostgreSQL"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                    Date / Duration
                  </label>
                  <input
                    type="text"
                    value={exp.duration}
                    onChange={(e) => handleExpChange(index, "duration", e.target.value)}
                    className="saas-input w-full"
                    placeholder="Jul 2026"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                  Bullet Points (One per line)
                </label>
                <textarea
                  rows={3}
                  value={exp.description}
                  onChange={(e) => handleExpChange(index, "description", e.target.value)}
                  className="saas-input w-full leading-relaxed"
                  placeholder={"Designed REST APIs for user authentication and order processing.\nImproved query performance by 35% using database indexing."}
                />
              </div>
            </div>
          ))}
        </div>

        {/* 5. Education */}
        <div className="saas-card p-6 space-y-4">
          <div className="flex justify-between items-center border-b border-slate-100 pb-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
              5. Education ({education.length})
            </h3>
            <button type="button" onClick={handleAddEdu} className="saas-button-secondary text-xs py-1 px-2.5">
              + Add Institution
            </button>
          </div>

          {education.map((edu, index) => (
            <div key={index} className="saas-card-subtle p-4 space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-xs font-bold text-slate-900">Education #{index + 1}</span>
                {education.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveEdu(index)}
                    className="text-xs text-red-600 font-bold hover:underline cursor-pointer"
                  >
                    Remove
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">Institution</label>
                  <input
                    type="text"
                    value={edu.school}
                    onChange={(e) => handleEduChange(index, "school", e.target.value)}
                    className="saas-input w-full"
                    placeholder="State University"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">Duration / Year</label>
                  <input
                    type="text"
                    value={edu.year}
                    onChange={(e) => handleEduChange(index, "year", e.target.value)}
                    className="saas-input w-full"
                    placeholder="2022 - 2026"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">Degree / Major</label>
                  <input
                    type="text"
                    value={edu.degree}
                    onChange={(e) => handleEduChange(index, "degree", e.target.value)}
                    className="saas-input w-full"
                    placeholder="B.S. in Computer Science"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">CGPA / Percentage</label>
                  <input
                    type="text"
                    value={edu.grade || ""}
                    onChange={(e) => handleEduChange(index, "grade", e.target.value)}
                    className="saas-input w-full"
                    placeholder="CGPA: 8.5"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* 6. Certifications */}
        <div className="saas-card p-6 space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 border-b border-slate-100 pb-2">
            6. Certifications (One per line)
          </h3>
          <textarea
            rows={2}
            placeholder={"Cloud Practitioner Certification\nFull-Stack Web Development Specialization"}
            value={certifications}
            onChange={(e) => setCertifications(e.target.value)}
            className="saas-input w-full leading-relaxed"
          />
        </div>

        {/* Action Toolbar */}
        <div className="flex justify-end gap-3 pt-2">
          {selectedDraftId && (
            <button type="button" onClick={handleDownloadPDF} className="saas-button-secondary py-2 px-4 font-bold">
              Download PDF
            </button>
          )}
          <button type="submit" disabled={saving} className="saas-button-primary py-2 px-5 font-bold">
            {saving ? "Saving Draft..." : "Save Resume Draft"}
          </button>
        </div>
      </form>
    </div>
  );
}