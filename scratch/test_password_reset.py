import os
import sys
import django

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")
django.setup()

from rest_framework.test import APIClient
from accounts.models import User, PasswordResetOTP

def test_auth_and_password_reset_flow():
    print("--- 1. Testing Candidate Registration (No Role Input) ---")
    client = APIClient()
    reg_res = client.post("/api/auth/register/", {
        "username": "otp_candidate_2026",
        "email": "candidate@example.com",
        "password": "OldPassword123!",
        "phone_number": "+15550199"
    })
    print(f"Registration Status: {reg_res.status_code}")
    assert reg_res.status_code == 201, f"Registration failed: {reg_res.data}"

    user = User.objects.get(username="otp_candidate_2026")
    print(f"Verified Assigned User Role: {user.role}")
    assert user.role == User.Role.CANDIDATE

    print("\n--- 2. Testing Login with Initial Password ---")
    login_res = client.post("/api/auth/login/", {
        "username": "otp_candidate_2026",
        "password": "OldPassword123!"
    })
    print(f"Initial Login Status: {login_res.status_code}")
    assert login_res.status_code == 200

    print("\n--- 3. Testing Send OTP (Forgot Password) ---")
    send_otp_res = client.post("/api/auth/send-otp/", {
        "email": "candidate@example.com"
    })
    print(f"Send OTP Status: {send_otp_res.status_code}")
    print(f"Send OTP Message: {send_otp_res.data.get('message')}")
    assert send_otp_res.status_code == 200

    otp_record = PasswordResetOTP.objects.filter(user=user, is_used=False).order_by("-created_at").first()
    assert otp_record is not None
    otp_code = otp_record.otp_code
    print(f"Generated 6-Digit OTP in DB: {otp_code}")

    print("\n--- 4. Testing Invalid OTP Code Verification ---")
    invalid_verify_res = client.post("/api/auth/verify-otp/", {
        "email": "candidate@example.com",
        "otp": "000000"
    })
    print(f"Invalid OTP Verify Status: {invalid_verify_res.status_code}")
    print(f"Invalid OTP Response: {invalid_verify_res.data}")
    assert invalid_verify_res.status_code == 400

    print("\n--- 5. Testing Valid OTP Code Verification ---")
    valid_verify_res = client.post("/api/auth/verify-otp/", {
        "email": "candidate@example.com",
        "otp": otp_code
    })
    print(f"Valid OTP Verify Status: {valid_verify_res.status_code}")
    assert valid_verify_res.status_code == 200

    print("\n--- 6. Testing Password Reset with Mismatched Passwords ---")
    mismatch_res = client.post("/api/auth/reset-password/", {
        "email": "candidate@example.com",
        "otp": otp_code,
        "new_password": "NewSecretPassword123!",
        "confirm_password": "DifferentPassword123!"
    })
    print(f"Password Mismatch Status: {mismatch_res.status_code}")
    assert mismatch_res.status_code == 400

    print("\n--- 7. Testing Successful Password Reset ---")
    reset_res = client.post("/api/auth/reset-password/", {
        "email": "candidate@example.com",
        "otp": otp_code,
        "new_password": "NewSecretPassword123!",
        "confirm_password": "NewSecretPassword123!"
    })
    print(f"Reset Password Status: {reset_res.status_code}")
    print(f"Reset Password Message: {reset_res.data.get('message')}")
    assert reset_res.status_code == 200

    print("\n--- 8. Verifying Old Password NO LONGER Works ---")
    old_login_res = client.post("/api/auth/login/", {
        "username": "otp_candidate_2026",
        "password": "OldPassword123!"
    })
    print(f"Old Password Login Status: {old_login_res.status_code}")
    assert old_login_res.status_code == 400

    print("\n--- 9. Verifying New Password Works Immediately ---")
    new_login_res = client.post("/api/auth/login/", {
        "username": "otp_candidate_2026",
        "password": "NewSecretPassword123!"
    })
    print(f"New Password Login Status: {new_login_res.status_code}")
    assert new_login_res.status_code == 200
    assert "access" in new_login_res.data

    print("\n>>> AUTHENTICATION & OTP PASSWORD RESET TEST PASSED SUCCESSFULLY <<<")

if __name__ == "__main__":
    test_auth_and_password_reset_flow()
