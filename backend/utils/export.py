import csv
import io
from reportlab.lib.pagesizes import letter
from reportlab.pdfgen import canvas

def generate_csv(grades: list, users_map: dict) -> str:
    output = io.StringIO()
    writer = csv.writer(output)
    
    # Headers
    writer.writerow(["Student ID", "Student Name", "Midterm", "Final", "Sub1", "Sub2", "Sub3", "Locked"])
    
    for g in grades:
        student_id = g.get("student_id")
        student_name = users_map.get(student_id, "Unknown")
        scores = g.get("scores", {})
        writer.writerow([
            student_id,
            student_name,
            scores.get("midterm", ""),
            scores.get("final", ""),
            scores.get("sub1", ""),
            scores.get("sub2", ""),
            scores.get("sub3", ""),
            g.get("is_locked", False)
        ])
        
    return output.getvalue()

def generate_pdf(grades: list, class_info: dict, users_map: dict) -> bytes:
    buffer = io.BytesIO()
    p = canvas.Canvas(buffer, pagesize=letter)
    width, height = letter
    
    p.setFont("Helvetica-Bold", 16)
    p.drawString(50, height - 50, f"Grade Report: Class {class_info.get('name', 'Unknown')}")
    
    p.setFont("Helvetica", 10)
    y = height - 80
    
    headers = "Student Name | Midterm | Final | Sub1 | Sub2 | Sub3"
    p.drawString(50, y, headers)
    y -= 20
    
    for g in grades:
        if y < 50:
            p.showPage()
            y = height - 50
            p.setFont("Helvetica", 10)
            
        student_id = g.get("student_id")
        student_name = users_map.get(student_id, "Unknown")
        scores = g.get("scores", {})
        
        row = f"{student_name} | {scores.get('midterm','-')} | {scores.get('final','-')} | {scores.get('sub1','-')} | {scores.get('sub2','-')} | {scores.get('sub3','-')}"
        p.drawString(50, y, row)
        y -= 20
        
    p.save()
    pdf_bytes = buffer.getvalue()
    buffer.close()
    return pdf_bytes
import pandas as pd

def generate_excel(grades: list, class_info: dict, users_map: dict) -> bytes:
    data = []
    # Helper to calculate total (matching frontend logic)
    def calc_total(scores):
        mt = float(scores.get("midterm") or 0)
        fn = float(scores.get("final") or 0)
        sub_scores = [float(scores.get(f"sub{i}") or 0) for i in range(1, 4) if scores.get(f"sub{i}") is not None]
        process = sum(sub_scores) / len(sub_scores) if sub_scores else 0
        return round((process * 0.2) + (mt * 0.3) + (fn * 0.5), 1)

    for i, g in enumerate(grades):
        student_id = g.get("student_id")
        student_name = users_map.get(student_id, "Unknown")
        scores = g.get("scores", {})
        total = calc_total(scores)
        
        data.append({
            "STT": i + 1,
            "Mã SV": student_id,
            "Họ Tên": student_name,
            "Giữa Kỳ": scores.get("midterm", ""),
            "Cuối Kỳ": scores.get("final", ""),
            "Cột 1": scores.get("sub1", ""),
            "Cột 2": scores.get("sub2", ""),
            "Cột 3": scores.get("sub3", ""),
            "Tổng Kết": total
        })
    
    df = pd.DataFrame(data)
    output = io.BytesIO()
    
    # Use pandas ExcelWriter
    with pd.ExcelWriter(output, engine='openpyxl') as writer:
        df.to_excel(writer, index=False, sheet_name='Bảng điểm')
        
        # Access the openpyxl workbook and sheet to do some basic styling
        workbook = writer.book
        worksheet = writer.sheets['Bảng điểm']
        
        # Center columns
        from openpyxl.styles import Alignment
        for row in worksheet.iter_rows():
            for cell in row:
                cell.alignment = Alignment(horizontal='center')
                
    return output.getvalue()
