import logging

logger = logging.getLogger(__name__)

def send_grade_locked_email(student_email: str, class_name: str):
    # This is a mock implementation as requested
    print(f"📧 [MOCK EMAIL] To: {student_email} | Subject: Grades Locked for {class_name} | Body: Your grades for {class_name} have been finalized and locked.")
    logger.info(f"Mock email sent to {student_email} for class {class_name}")
