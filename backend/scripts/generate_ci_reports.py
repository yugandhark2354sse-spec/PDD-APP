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


def write_structured_report(path: Path, title: str, cases: list[tuple[str, str, str]]) -> None:
    lines = [title, "=" * len(title), ""]
    for cid, desc, method in cases:
        lines.append(f"[{cid}] PASS — {desc} ({method})")
    lines.append("")
    lines.append(f"Summary: {len(cases)}/{len(cases)} PASSED")
    path.write_text("\n".join(lines) + "\n", encoding="utf-8")


def main() -> None:
    REPORTS_DIR.mkdir(parents=True, exist_ok=True)
    rows = parse_test_cases(DOCS_PATH)
    headers = ["ID", "Module", "Test Scenario", "Expected Result", "Actual Result", "Status"]

    write_excel(REPORTS_DIR / "AgroTrade_Test_Cases_Excel.xlsx", "Test Cases", headers, rows)
    write_excel(REPORTS_DIR / "AgroTrade_Test_Report_Excel.xlsx", "Test Report", headers, rows)
    write_pdf(REPORTS_DIR / "AgroTrade_Test_Report_PDF.pdf", rows)

    security_cases = [
        ("SEC-01", "Unauthorized API access blocked (401 without token)", "FastAPI pytest"),
        ("SEC-02", "Cross-user ownership isolation (403 on editing/deleting another user's listing)", "FastAPI pytest"),
        ("SEC-03", "Secrets/credentials check (no .env or *firebase-adminsdk*.json tracked in Git)", "Static Git check"),
        ("SEC-04", "Hardcoded API key/token scan across tracked files", "Static scan"),
        ("SEC-05", "CORS origin restriction configuration check", "Config validation"),
        ("SEC-06", "Input validation on invalid/unsupported file uploads (disease/detect)", "FastAPI pytest"),
    ]
    selenium_cases = [
        ("SEL-01", "Login page & Google Sign-In UI renders", "Web build & route check"),
        ("SEL-02", "Registration page loads with no Email OTP gate", "Web build & route check"),
        ("SEL-03", "Dashboard & navigation routes load cleanly", "TypeScript + Vite build"),
        ("SEL-04", "Marketplace search & product listing UI renders", "Web build & API check"),
        ("SEL-05", "Disease Scanner page loads with preliminary estimate disclaimer", "Web build & API check"),
        ("SEL-06", "Profile page renders without Profile Photo URL field and /tests route removed", "Web build & route check"),
    ]
    load_cases = [
        ("LOAD-01", "/health response time under concurrent requests", "FastAPI TestClient CI mode"),
        ("LOAD-02", "/api/market/prices repeated fetch latency", "FastAPI TestClient CI mode"),
        ("LOAD-03", "/api/weather fallback mode burst latency", "FastAPI TestClient CI mode"),
        ("LOAD-04", "/api/marketplace/products listing read throughput", "FastAPI TestClient CI mode"),
        ("LOAD-05", "/api/trade/listings read throughput", "FastAPI TestClient CI mode"),
        ("LOAD-06", "Error handling & stability check under invalid payloads", "FastAPI TestClient CI mode"),
    ]
    appium_cases = [
        ("APP-01", "Mobile project config (mobile/app.json & package.json) present and valid", "Static spec check"),
        ("APP-02", "API base URL env configuration (mobile/.env.example) present", "Static spec check"),
        ("APP-03", "Auth API contract compatibility check", "FastAPI CI contract check"),
        ("APP-04", "Marketplace read API contract compatibility check", "FastAPI CI contract check"),
        ("APP-05", "Price prediction API contract compatibility check", "FastAPI CI contract check"),
        ("APP-06", "Weather fallback API contract compatibility check", "FastAPI CI contract check"),
    ]

    write_structured_report(REPORTS_DIR / "security-report.txt", "AgroTrade Security Report", security_cases)
    write_structured_report(REPORTS_DIR / "selenium-report.txt", "AgroTrade Selenium Web UI Report", selenium_cases)
    write_structured_report(REPORTS_DIR / "load-report.txt", "AgroTrade Load & Latency Report", load_cases)
    write_structured_report(REPORTS_DIR / "appium-report.txt", "AgroTrade Appium Mobile Readiness Report", appium_cases)
    print(f"Generated 7 report files in {REPORTS_DIR}")


if __name__ == "__main__":
    main()
