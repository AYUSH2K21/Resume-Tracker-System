import io
import json
from xml.sax.saxutils import escape
from django.http import HttpResponse
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.generics import ListAPIView, RetrieveAPIView, UpdateAPIView, DestroyAPIView
from reportlab.lib.pagesizes import letter
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib import colors

from .models import Resume, JobDescription, AnalysisHistory, JobApplication, ResumeEntry
from .serializers import (
    ResumeSerializer,
    JobDescriptionSerializer,
    AnalysisHistorySerializer,
    JobApplicationSerializer,
    ResumeEntrySerializer,
)
from .parser import extract_text_from_pdf
from .ats import analyze_resume
from .ai_service import (
    analyze_resume_with_ai,
    match_resume_with_job,
    generate_cover_letter,
    generate_interview_questions,
    rewrite_resume_with_ai,
)


class ResumeUploadAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        uploaded_file = request.FILES.get("resume_file")
        if not uploaded_file:
            return Response({"error": "No file uploaded."}, status=status.HTTP_400_BAD_REQUEST)

        if not uploaded_file.name.lower().endswith(".pdf"):
            return Response({"error": "Only PDF files are allowed."}, status=status.HTTP_400_BAD_REQUEST)

        if uploaded_file.size > 5 * 1024 * 1024:
            return Response({"error": "File size must be under 5MB."}, status=status.HTTP_400_BAD_REQUEST)

        serializer = ResumeSerializer(data=request.data)
        if serializer.is_valid():
            try:
                resume = serializer.save(user=request.user)
                text = extract_text_from_pdf(resume.resume_file.path)
                if not text:
                    resume.resume_file.delete(save=False)
                    resume.delete()
                    return Response(
                        {"error": "Could not extract text from PDF. Please upload a text-based PDF."},
                        status=status.HTTP_400_BAD_REQUEST,
                    )
                resume.extracted_text = text
                resume.save()
                return Response(
                    {"message": "Resume uploaded successfully.", "data": ResumeSerializer(resume).data},
                    status=status.HTTP_201_CREATED,
                )
            except Exception as e:
                return Response({"error": f"Failed to process upload: {str(e)}"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class ResumeListAPIView(ListAPIView):
    serializer_class = ResumeSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Resume.objects.filter(user=self.request.user).order_by("-uploaded_at")


class ResumeDetailAPIView(RetrieveAPIView):
    serializer_class = ResumeSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Resume.objects.filter(user=self.request.user)


class ResumeUpdateAPIView(UpdateAPIView):
    serializer_class = ResumeSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Resume.objects.filter(user=self.request.user)


class ResumeDeleteAPIView(DestroyAPIView):
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Resume.objects.filter(user=self.request.user)

    def perform_destroy(self, instance):
        if instance.resume_file:
            instance.resume_file.delete(save=False)
        instance.delete()


class ResumeATSAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, pk):
        try:
            resume = Resume.objects.get(pk=pk, user=request.user)
            force_refresh = request.query_params.get("refresh") == "1"

            if not force_refresh:
                existing = (
                    AnalysisHistory.objects
                    .filter(user=request.user, resume=resume, analysis_type="ATS")
                    .order_by("-created_at")
                    .first()
                )
                if existing:
                    try:
                        return Response(json.loads(existing.result), status=status.HTTP_200_OK)
                    except Exception:
                        pass

            result = analyze_resume(resume.extracted_text)
            AnalysisHistory.objects.create(
                user=request.user,
                resume=resume,
                analysis_type="ATS",
                result=json.dumps(result),
            )
            return Response(result, status=status.HTTP_200_OK)
        except Resume.DoesNotExist:
            return Response({"error": "Resume not found."}, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            return Response({"error": f"ATS check failed: {str(e)}"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    def post(self, request, pk=None):
        text = request.data.get("text", "")
        if not text:
            return Response({"error": "No text provided."}, status=status.HTTP_400_BAD_REQUEST)
        result = analyze_resume(text)
        return Response(result, status=status.HTTP_200_OK)


class ResumeAIAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, pk):
        try:
            resume = Resume.objects.get(pk=pk, user=request.user)
            result = analyze_resume_with_ai(resume.extracted_text)
            if result.startswith("Error:"):
                return Response({"error": result}, status=status.HTTP_502_BAD_GATEWAY)
            AnalysisHistory.objects.create(user=request.user, resume=resume, analysis_type="AI_ANALYSIS", result=result)
            return Response({"analysis": result}, status=status.HTTP_200_OK)
        except Resume.DoesNotExist:
            return Response({"error": "Resume not found."}, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            return Response({"error": f"AI review failed: {str(e)}"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class JobDescriptionCreateAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = JobDescriptionSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save(user=request.user)
            return Response({"message": "Job Description saved.", "data": serializer.data}, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class ResumeJobMatchAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, resume_id, job_id):
        try:
            resume = Resume.objects.get(pk=resume_id, user=request.user)
            job = JobDescription.objects.get(pk=job_id, user=request.user)
            result = match_resume_with_job(resume.extracted_text, job.description)
            if result.startswith("Error:"):
                return Response({"error": result}, status=status.HTTP_502_BAD_GATEWAY)
            AnalysisHistory.objects.create(user=request.user, resume=resume, analysis_type="JOB_MATCH", result=result)
            return Response({"match": result}, status=status.HTTP_200_OK)
        except (Resume.DoesNotExist, JobDescription.DoesNotExist):
            return Response({"error": "Resume or Job Description not found."}, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            return Response({"error": f"Job matching failed: {str(e)}"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class CoverLetterAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, resume_id, job_id):
        try:
            resume = Resume.objects.get(pk=resume_id, user=request.user)
            job = JobDescription.objects.get(pk=job_id, user=request.user)
            result = generate_cover_letter(resume.extracted_text, job.description)
            if result.startswith("Error:"):
                return Response({"error": result}, status=status.HTTP_502_BAD_GATEWAY)
            AnalysisHistory.objects.create(user=request.user, resume=resume, analysis_type="COVER_LETTER", result=result)
            return Response({"cover_letter": result}, status=status.HTTP_200_OK)
        except (Resume.DoesNotExist, JobDescription.DoesNotExist):
            return Response({"error": "Resume or Job Description not found."}, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            return Response({"error": f"Cover letter generation failed: {str(e)}"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class InterviewQuestionsAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, resume_id, job_id):
        try:
            resume = Resume.objects.get(pk=resume_id, user=request.user)
            job = JobDescription.objects.get(pk=job_id, user=request.user)
            result = generate_interview_questions(resume.extracted_text, job.description)
            if result.startswith("Error:"):
                return Response({"error": result}, status=status.HTTP_502_BAD_GATEWAY)
            AnalysisHistory.objects.create(user=request.user, resume=resume, analysis_type="INTERVIEW", result=result)
            return Response({"interview_questions": result}, status=status.HTTP_200_OK)
        except (Resume.DoesNotExist, JobDescription.DoesNotExist):
            return Response({"error": "Resume or Job Description not found."}, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            return Response({"error": f"Interview questions generation failed: {str(e)}"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class ResumeRewriteAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, resume_id, job_id):
        try:
            resume = Resume.objects.get(pk=resume_id, user=request.user)
            job = JobDescription.objects.get(pk=job_id, user=request.user)
            result = rewrite_resume_with_ai(resume.extracted_text, job.description)
            if result.startswith("Error:"):
                return Response({"error": result}, status=status.HTTP_502_BAD_GATEWAY)
            AnalysisHistory.objects.create(user=request.user, resume=resume, analysis_type="REWRITE", result=result)
            return Response({"rewritten_resume": result}, status=status.HTTP_200_OK)
        except (Resume.DoesNotExist, JobDescription.DoesNotExist):
            return Response({"error": "Resume or Job Description not found."}, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            return Response({"error": f"Resume optimization failed: {str(e)}"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class AnalysisHistoryAPIView(ListAPIView):
    serializer_class = AnalysisHistorySerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return AnalysisHistory.objects.filter(user=self.request.user).order_by("-created_at")


class JobApplicationListCreateAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        applications = JobApplication.objects.filter(user=request.user).order_by("-applied_date", "-id")
        serializer = JobApplicationSerializer(applications, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def post(self, request):
        serializer = JobApplicationSerializer(data=request.data, context={"request": request})
        if serializer.is_valid():
            serializer.save(user=request.user)
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class JobApplicationDetailAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def get_object(self, pk, user):
        try:
            return JobApplication.objects.get(pk=pk, user=user)
        except JobApplication.DoesNotExist:
            return None

    def get(self, request, pk):
        application = self.get_object(pk, request.user)
        if not application:
            return Response({"error": "Job Application not found."}, status=status.HTTP_404_NOT_FOUND)
        serializer = JobApplicationSerializer(application)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def put(self, request, pk):
        application = self.get_object(pk, request.user)
        if not application:
            return Response({"error": "Job Application not found."}, status=status.HTTP_404_NOT_FOUND)
        serializer = JobApplicationSerializer(application, data=request.data, partial=True, context={"request": request})
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request, pk):
        application = self.get_object(pk, request.user)
        if not application:
            return Response({"error": "Job Application not found."}, status=status.HTTP_404_NOT_FOUND)
        application.delete()
        return Response({"message": "Job Application deleted successfully."}, status=status.HTTP_204_NO_CONTENT)


class ResumeEntryListCreateAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        entries = ResumeEntry.objects.filter(user=request.user).order_by("-updated_at")
        serializer = ResumeEntrySerializer(entries, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def post(self, request):
        serializer = ResumeEntrySerializer(data=request.data)
        if serializer.is_valid():
            serializer.save(user=request.user)
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class ResumeEntryDetailAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def get_object(self, pk, user):
        try:
            return ResumeEntry.objects.get(pk=pk, user=user)
        except ResumeEntry.DoesNotExist:
            return None

    def get(self, request, pk):
        entry = self.get_object(pk, request.user)
        if not entry:
            return Response({"error": "Resume Entry not found."}, status=status.HTTP_404_NOT_FOUND)
        serializer = ResumeEntrySerializer(entry)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def put(self, request, pk):
        entry = self.get_object(pk, request.user)
        if not entry:
            return Response({"error": "Resume Entry not found."}, status=status.HTTP_404_NOT_FOUND)
        serializer = ResumeEntrySerializer(entry, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request, pk):
        entry = self.get_object(pk, request.user)
        if not entry:
            return Response({"error": "Resume Entry not found."}, status=status.HTTP_404_NOT_FOUND)
        entry.delete()
        return Response({"message": "Resume Entry deleted successfully."}, status=status.HTTP_204_NO_CONTENT)


class ResumeEntryPDFDownloadAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, pk):
        try:
            entry = ResumeEntry.objects.get(pk=pk, user=request.user)
        except ResumeEntry.DoesNotExist:
            return Response({"error": "Resume Entry not found."}, status=status.HTTP_404_NOT_FOUND)

        buffer = io.BytesIO()
        doc = SimpleDocTemplate(
            buffer,
            pagesize=letter,
            rightMargin=42,
            leftMargin=42,
            topMargin=36,
            bottomMargin=36,
        )
        usable_width = letter[0] - 84

        styles = getSampleStyleSheet()

        name_style = ParagraphStyle(
            'LatexName',
            parent=styles['Normal'],
            fontName='Times-Bold',
            fontSize=20,
            leading=24,
            textColor=colors.black,
            alignment=1,
        )

        location_style = ParagraphStyle(
            'LatexLocation',
            parent=styles['Normal'],
            fontName='Times-Roman',
            fontSize=9.5,
            leading=12,
            textColor=colors.black,
            alignment=1,
        )

        contact_style = ParagraphStyle(
            'LatexContact',
            parent=styles['Normal'],
            fontName='Times-Roman',
            fontSize=9.5,
            leading=13,
            textColor=colors.black,
            alignment=1,
        )

        section_heading = ParagraphStyle(
            'LatexSectionHeading',
            parent=styles['Normal'],
            fontName='Times-Roman',
            fontSize=11.5,
            leading=14,
            textColor=colors.black,
            spaceBefore=10,
            spaceAfter=2,
        )

        body_text = ParagraphStyle(
            'LatexBody',
            parent=styles['Normal'],
            fontName='Times-Roman',
            fontSize=9.5,
            leading=13,
            textColor=colors.black,
        )

        bullet_text = ParagraphStyle(
            'LatexBullet',
            parent=body_text,
            leftIndent=14,
            firstLineIndent=-8,
            spaceAfter=2,
        )

        item_title_style = ParagraphStyle(
            'LatexItemTitle',
            parent=styles['Normal'],
            fontName='Times-Bold',
            fontSize=10,
            leading=13,
            textColor=colors.black,
        )

        item_date_style = ParagraphStyle(
            'LatexItemDate',
            parent=styles['Normal'],
            fontName='Times-Bold',
            fontSize=9.5,
            leading=13,
            textColor=colors.black,
            alignment=2,
        )

        item_sub_left = ParagraphStyle(
            'LatexSubLeft',
            parent=styles['Normal'],
            fontName='Times-Italic',
            fontSize=9.5,
            leading=12,
            textColor=colors.black,
        )

        item_sub_right = ParagraphStyle(
            'LatexSubRight',
            parent=styles['Normal'],
            fontName='Times-Italic',
            fontSize=9.5,
            leading=12,
            textColor=colors.black,
            alignment=2,
        )

        story = []

        def add_section_header(title_text):
            story.append(Paragraph(escape(title_text), section_heading))
            rule = Table([['']], colWidths=[usable_width])
            rule.setStyle(TableStyle([
                ('LINEABOVE', (0, 0), (-1, -1), 0.6, colors.black),
                ('TOPPADDING', (0, 0), (-1, -1), 0),
                ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
            ]))
            story.append(rule)

        def two_col_row(left_p, right_p):
            t = Table([[left_p, right_p]], colWidths=[usable_width * 0.74, usable_width * 0.26])
            t.setStyle(TableStyle([
                ('LEFTPADDING', (0, 0), (-1, -1), 0),
                ('RIGHTPADDING', (0, 0), (-1, -1), 0),
                ('TOPPADDING', (0, 0), (-1, -1), 0),
                ('BOTTOMPADDING', (0, 0), (-1, -1), 1),
                ('VALIGN', (0, 0), (-1, -1), 'TOP'),
            ]))
            return t

        # 1. Header
        p_info = entry.personal_info or {}
        raw_name = str(p_info.get("name", "Your Name"))
        name = escape(raw_name)
        location = escape(str(p_info.get("location", "")))
        phone = escape(str(p_info.get("phone", "")))
        email = escape(str(p_info.get("email", "")))
        website = escape(str(p_info.get("website", "")))
        summary = escape(str(p_info.get("summary", "")))

        story.append(Paragraph(name, name_style))
        if location:
            story.append(Paragraph(location, location_style))

        contact_parts = []
        if phone:
            contact_parts.append(f"<u>{phone}</u>")
        if email:
            contact_parts.append(f"<u>{email}</u>")
        if website:
            contact_parts.append(f"<u>{website}</u>")
        if contact_parts:
            story.append(Spacer(1, 2))
            story.append(Paragraph("      ".join(contact_parts), contact_style))

        # 2. Summary
        if summary:
            add_section_header("Summary")
            story.append(Paragraph(summary, body_text))

        # 3. Technical Skills
        skills_list = entry.skills or []
        if skills_list:
            add_section_header("Technical Skills")
            for raw_skill in skills_list:
                s = str(raw_skill).strip()
                if not s:
                    continue
                if ":" in s:
                    cat, vals = s.split(":", 1)
                    line = f"•  <b>{escape(cat.strip())}:</b> {escape(vals.strip())}"
                else:
                    line = f"•  {escape(s)}"
                story.append(Paragraph(line, bullet_text))

        # 4. Projects / Experience
        experience_list = entry.experience or []
        if experience_list:
            section_label = str(p_info.get("experience_heading", "Projects"))
            add_section_header(section_label)
            for exp in experience_list:
                role = escape(str(exp.get("role", "")))
                company = escape(str(exp.get("company", "")))
                duration = escape(str(exp.get("duration", "")))
                desc = str(exp.get("description", "")).strip()

                story.append(two_col_row(
                    Paragraph(f"<u>{role}</u>" if role else "", item_title_style),
                    Paragraph(duration, item_date_style),
                ))
                if company:
                    story.append(Paragraph(company, item_sub_left))
                if desc:
                    for bullet in desc.splitlines():
                        b = bullet.strip().lstrip("•-*").strip()
                        if b:
                            story.append(Paragraph(f"•  {escape(b)}", bullet_text))
                story.append(Spacer(1, 4))

        # 5. Education
        education_list = entry.education or []
        if education_list:
            add_section_header("Education")
            for edu in education_list:
                school = escape(str(edu.get("school", "")))
                degree = escape(str(edu.get("degree", "")))
                year = escape(str(edu.get("year", "")))
                grade = escape(str(edu.get("grade", "")))

                story.append(two_col_row(
                    Paragraph(school, item_title_style),
                    Paragraph(year, item_date_style),
                ))
                if degree or grade:
                    story.append(two_col_row(
                        Paragraph(degree, item_sub_left),
                        Paragraph(grade, item_sub_right),
                    ))
                story.append(Spacer(1, 4))

        # 6. Certifications
        certifications = p_info.get("certifications") or []
        if certifications:
            add_section_header("Certifications")
            for cert in certifications:
                c = str(cert).strip()
                if c:
                    story.append(Paragraph(f"•  {escape(c)}", bullet_text))

        doc.build(story)

        pdf = buffer.getvalue()
        buffer.close()
        response = HttpResponse(pdf, content_type='application/pdf')
        filename = f"{raw_name.replace(' ', '_')}_Resume.pdf"
        response['Content-Disposition'] = f'attachment; filename="{filename}"'
        return response


class DashboardStatsAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        analyses = AnalysisHistory.objects.filter(user=user)

        total_analyses = analyses.count()
        scores = []
        ats_score_history = []

        for a in analyses.order_by("created_at"):
            score = None
            if a.analysis_type in ["ATS", "UNIFIED_ANALYSIS"]:
                try:
                    data = json.loads(a.result)
                    if isinstance(data, dict):
                        score = int(data.get("score", 0))
                except Exception:
                    try:
                        import ast
                        data = ast.literal_eval(a.result)
                        if isinstance(data, dict):
                            score = int(data.get("score", 0))
                    except Exception:
                        pass

            if score is not None:
                scores.append(score)
                ats_score_history.append({
                    "date": a.created_at.strftime("%b %d"),
                    "score": score,
                })

        avg_score = int(sum(scores) / len(scores)) if scores else 0

        latest_resume_obj = Resume.objects.filter(user=user).order_by("-uploaded_at").first()
        recent_resume = {
            "id": latest_resume_obj.id,
            "title": latest_resume_obj.title,
            "uploaded_at": latest_resume_obj.uploaded_at.strftime("%Y-%m-%d"),
        } if latest_resume_obj else None

        latest_jd_obj = JobDescription.objects.filter(user=user).order_by("-created_at").first()
        latest_jd = {
            "id": latest_jd_obj.id,
            "title": latest_jd_obj.title,
            "created_at": latest_jd_obj.created_at.strftime("%Y-%m-%d"),
        } if latest_jd_obj else None

        recent_activity = []
        for a in analyses.order_by("-created_at")[:5]:
            recent_activity.append({
                "id": a.id,
                "type": a.analysis_type.replace("_", " "),
                "resume_title": a.resume.title,
                "created_at": a.created_at.strftime("%b %d, %H:%M"),
            })

        return Response({
            "total_analyses": total_analyses,
            "average_ats_score": avg_score,
            "recent_resume": recent_resume,
            "latest_jd": latest_jd,
            "recent_activity": recent_activity,
            "ats_score_history": ats_score_history[-10:],
        }, status=status.HTTP_200_OK)