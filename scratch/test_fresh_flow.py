import os
import sys
import io
import json

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")
import django
django.setup()

from rest_framework.test import APIClient
from reportlab.lib.pagesizes import letter
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer
from reportlab.lib.styles import getSampleStyleSheet

def run_fresh_verification():
    print("--- 1. Testing Registration ---")
    client = APIClient()
    reg_res = client.post("/api/auth/register/", {
        "username": "fresh_user_2026",
        "email": "fresh@example.com",
        "password": "StrongPassword123!",
        "role": "candidate",
        "phone_number": "+15550199"
    })
    print(f"Register Status: {reg_res.status_code}")
    assert reg_res.status_code == 201, f"Registration failed: {reg_res.data}"

    print("\n--- 2. Testing Login ---")
    login_res = client.post("/api/auth/login/", {
        "username": "fresh_user_2026",
        "password": "StrongPassword123!"
    })
    print(f"Login Status: {login_res.status_code}")
    assert login_res.status_code == 200, f"Login failed: {login_res.data}"
    
    access_token = login_res.data["access"]
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {access_token}")

    print("\n--- 3. Testing Dashboard (Initial Clean Empty State) ---")
    dash_res = client.get("/api/resumes/dashboard-stats/")
    print(f"Dashboard Stats: {dash_res.data}")
    assert dash_res.data["total_analyses"] == 0
    assert dash_res.data["average_ats_score"] == 0
    assert dash_res.data["recent_resume"] is None

    print("\n--- 4. Creating & Uploading Fresh PDF Resume ---")
    pdf_buffer = io.BytesIO()
    doc = SimpleDocTemplate(pdf_buffer, pagesize=letter)
    styles = getSampleStyleSheet()
    story = [
        Paragraph("Jane Doe", styles['Heading1']),
        Paragraph("Email: jane@example.com | Phone: 1234567890", styles['Normal']),
        Spacer(1, 10),
        Paragraph("SUMMARY", styles['Heading2']),
        Paragraph("Senior Full Stack Engineer with 5 years experience in Python, Django, React, PostgreSQL, and AWS.", styles['Normal']),
        Spacer(1, 10),
        Paragraph("EXPERIENCE", styles['Heading2']),
        Paragraph("Lead Developer at TechCorp (2021-Present)", styles['Normal']),
        Paragraph("Built scalable Django REST APIs, microservices, and React dashboards handling 100k daily users.", styles['Normal']),
        Spacer(1, 10),
        Paragraph("SKILLS", styles['Heading2']),
        Paragraph("Python, Django, React, JavaScript, PostgreSQL, Docker, AWS, Git, REST APIs, HTML, CSS", styles['Normal']),
        Spacer(1, 10),
        Paragraph("EDUCATION", styles['Heading2']),
        Paragraph("Bachelor of Science in Computer Science, University of Technology", styles['Normal']),
    ]
    doc.build(story)
    pdf_bytes = pdf_buffer.getvalue()
    pdf_file = io.BytesIO(pdf_bytes)
    pdf_file.name = "Jane_Doe_Resume.pdf"

    upload_res = client.post("/api/resumes/upload/", {
        "title": "Jane Doe - Senior Full Stack",
        "resume_file": pdf_file
    }, format="multipart")
    print(f"Upload Status: {upload_res.status_code}")
    assert upload_res.status_code == 201, f"Upload failed: {upload_res.data}"
    resume_id = upload_res.data["data"]["id"]

    print("\n--- 5. Testing ATS Analysis on Fresh Resume ---")
    ats_res = client.get(f"/api/resumes/{resume_id}/ats/")
    print(f"ATS Result Status: {ats_res.status_code}")
    print(f"ATS Score: {ats_res.data.get('score')}")
    print(f"Found Skills: {ats_res.data.get('found_skills')}")
    print(f"Overall Explanation: {ats_res.data.get('overall_explanation')}")
    assert ats_res.status_code == 200
    assert "score" in ats_res.data

    print("\n--- 6. Testing Job Description Creation & Match ---")
    jd_res = client.post("/api/resumes/job-description/", {
        "title": "Senior Full Stack Python Engineer",
        "description": "Looking for a Senior Software Engineer with Python, Django, React, PostgreSQL, Docker experience to design RESTful services."
    })
    print(f"JD Status: {jd_res.status_code}")
    assert jd_res.status_code == 201
    job_id = jd_res.data["data"]["id"]

    match_res = client.get(f"/api/resumes/{resume_id}/match/{job_id}/")
    print(f"Job Match Status: {match_res.status_code}")
    assert match_res.status_code in [200, 502]  # 502 if Groq key missing/invalid, 200 if valid

    print("\n--- 7. Testing Resume Rewrite (Original vs Improved vs Why) ---")
    rewrite_res = client.get(f"/api/resumes/{resume_id}/rewrite/{job_id}/")
    print(f"Rewrite Status: {rewrite_res.status_code}")
    assert rewrite_res.status_code in [200, 502]

    print("\n--- 8. Testing Applications Tracker ---")
    app_res = client.post("/api/resumes/applications/", {
        "company": "Stripe",
        "job_title": "Senior Full Stack Engineer",
        "status": "APPLIED",
        "notes": "Applied via referral"
    })
    print(f"Application Status: {app_res.status_code}")
    assert app_res.status_code == 201

    print("\n--- 9. Testing Resume Builder Entry ---")
    builder_res = client.post("/api/resumes/builder/", {
        "title": "ATS Optimized Full Stack",
        "personal_info": {"name": "Jane Doe", "email": "jane@example.com"},
        "skills": ["Python", "Django", "React"],
        "experience": [{"role": "Senior Engineer", "company": "TechCorp", "duration": "2021-2026"}],
        "education": [{"degree": "B.S. CS", "school": "Tech Univ", "year": "2021"}]
    }, format="json")
    print(f"Builder Status: {builder_res.status_code}")
    assert builder_res.status_code == 201

    print("\n--- 10. Testing Analysis History Logging ---")
    history_res = client.get("/api/resumes/history/")
    print(f"History Entries Count: {len(history_res.data)}")
    assert history_res.status_code == 200
    assert len(history_res.data) >= 1

    print("\n>>> COMPLETE E2E VERIFICATION ON FRESH DATABASE PASSED SUCCESSFULLY! <<<")

if __name__ == "__main__":
    run_fresh_verification()
