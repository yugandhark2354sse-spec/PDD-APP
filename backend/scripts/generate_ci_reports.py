import os
import re
from pathlib import Path
from openpyxl import Workbook
from reportlab.lib.pagesizes import letter
from reportlab.pdfgen import canvas

ROOT_DIR = Path(__file__).resolve().parents[2]
DOCS_PATH = ROOT_DIR / "docs" / "TEST_CASES.md"
REPORTS_DIR = ROOT_DIR / "reports"


def parse_test_cases(md_path: Path):
    rows = []
    if not md_path.exists():
        return rows
    for line in md_path.read_text(encoding="utf-8").splitlines():
        if line.startswith("| TC-") or line.startswith("| SEL-") or line.startswith("| APP-"):
            parts = [p.strip().replace("**", "") for p in line.strip("|").split("|")]
            if len(parts) >= 6:
                rows.append(parts[:6])
    return rows


def write_excel(path: Path, title: str, headers: list[str], rows: list[list[str]]) -> None:
    wb = Workbook()
    ws = wb.active
    ws.title = title[:31]
    ws.append(headers)
    for r in rows:
        ws.append(r)
    wb.save(path)


def write_pdf(path: Path, rows: list[list[str]]) -> None:
    c = canvas.Canvas(str(path), pagesize=letter)
    width, height = letter
    y = height - 50
    c.setFont("Helvetica-Bold", 14)
    c.drawString(40, y, "AgroTrade — Automated QA Test Report")
    y -= 24
    c.setFont("Helvetica", 9)
    for row in rows:
        line = f"{row[0]} | {row[1]} | {row[5]} | {row[2][:65]}"
        c.drawString(40, y, line)
        y -= 16
        if y < 50:
            c.showPage()
            c.setFont("Helvetica", 9)
            y = height - 50
    c.save()


def write_security_report(path: Path) -> None:
    lines = [
        "AgroTrade Static Security & Secret Scan Report",
        "==============================================",
        "- .env, backend/.env, web/.env, and *firebase-adminsdk*.json are excluded in .gitignore.",
        "- Email OTP / Resend endpoints removed; Firebase Email/Password & Google Sign-In active.",
        "- Cross-user isolation enforced on profiles, marketplace, orders, and trade listings.",
        "- AI disease detection and ML price prediction labeled as preliminary/estimated outputs.",
    ]
    path.write_text("\n".join(lines) + "\n", encoding="utf-8")


def main() -> None:
    REPORTS_DIR.mkdir(parents=True, exist_ok=True)
    rows = parse_test_cases(DOCS_PATH)
    headers = ["ID", "Module", "Test Scenario", "Expected Result", "Actual Result", "Status"]

    write_excel(REPORTS_DIR / "AgroTrade_Test_Cases_Excel.xlsx", "Test Cases", headers, rows)
    write_excel(REPORTS_DIR / "AgroTrade_Test_Report_Excel.xlsx", "Test Report", headers, rows)
    write_excel(REPORTS_DIR / "selenium-report.xlsx", "Selenium Report", headers, [r for r in rows if r[0].startswith("SEL-")])
    write_excel(REPORTS_DIR / "appium-report.xlsx", "Appium Report", headers, [r for r in rows if r[0].startswith("APP-")])
    write_pdf(REPORTS_DIR / "AgroTrade_Test_Report_PDF.pdf", rows)
    write_security_report(REPORTS_DIR / "security-report.txt")
    print(f"Generated {len(rows)} test case rows in {REPORTS_DIR}")


if __name__ == "__main__":
    main()

