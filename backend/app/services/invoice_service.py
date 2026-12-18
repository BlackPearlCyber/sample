import os
from sqlalchemy.orm import Session
from sqlalchemy import func, and_
from app.models.customer import Customer
from app.models.milk_entry import MilkEntry
from app.models.invoice import Invoice, InvoiceType, InvoiceStatus
from app.models.payment import Payment
from app.models.settings import Settings
from datetime import date, timedelta
import random
import string
from io import BytesIO
from weasyprint import HTML

FONT_DIR = os.path.join(os.path.dirname(__file__), "..", "fonts")
FONT_PATH = os.path.join(FONT_DIR, "NotoSansTamil.ttf")
FONT_URL = f"file://{FONT_PATH}" if os.path.exists(FONT_PATH) else None
LOGO_PATH = os.path.join(FONT_DIR, "Logo.png")
LOGO_URL = f"file://{LOGO_PATH}" if os.path.exists(LOGO_PATH) else None

def generate_invoice_number(db: Session) -> str:
    prefix = "INV"
    year = date.today().year
    count = db.query(func.count(Invoice.id)).scalar() or 0
    return f"{prefix}-{year}-{count + 1:06d}"

def generate_invoice(db: Session, customer_id: int, invoice_type: str, period_start: date, period_end: date, gst_applicable: bool = False):
    customer = db.query(Customer).filter(Customer.id == customer_id).first()
    if not customer:
        return None

    settings = db.query(Settings).first()
    gst_percentage = settings.gst_percentage if settings else 0

    entries = db.query(MilkEntry).filter(
        MilkEntry.customer_id == customer_id,
        MilkEntry.entry_date >= period_start,
        MilkEntry.entry_date <= period_end
    ).all()

    total_amount = sum(e.amount for e in entries)

    gst_amount = 0
    total_with_gst = total_amount
    if gst_applicable and gst_percentage > 0:
        gst_amount = total_amount * (gst_percentage / 100)
        total_with_gst = total_amount + gst_amount

    invoice_number = generate_invoice_number(db)

    orphaned_payments = db.query(Payment).filter(
        Payment.customer_id == customer_id,
        Payment.invoice_id == None
    ).all()
    orphaned_total = sum(p.amount for p in orphaned_payments)
    initial_paid = min(orphaned_total, total_with_gst)

    if initial_paid >= total_with_gst and total_with_gst > 0:
        status = InvoiceStatus.PAID
    elif initial_paid > 0:
        status = InvoiceStatus.PARTIAL
    else:
        status = InvoiceStatus.PENDING

    invoice = Invoice(
        invoice_number=invoice_number,
        customer_id=customer_id,
        invoice_type=invoice_type,
        period_start=period_start,
        period_end=period_end,
        total_amount=total_amount,
        paid_amount=initial_paid,
        pending_amount=total_with_gst - initial_paid,
        status=status,
        gst_applicable=gst_applicable,
        gst_percentage=gst_percentage,
        gst_amount=gst_amount,
        total_with_gst=total_with_gst
    )
    db.add(invoice)
    db.flush()

    for p in orphaned_payments:
        p.invoice_id = invoice.id

    db.commit()
    db.refresh(invoice)
    return invoice

def auto_generate_daily_invoice(db: Session, customer_id: int, entry_date: date, gst_applicable: bool = False):
    existing = db.query(Invoice).filter(
        Invoice.customer_id == customer_id,
        Invoice.invoice_type == InvoiceType.DAILY,
        Invoice.period_start == entry_date,
        Invoice.period_end == entry_date
    ).first()
    if existing:
        return existing
    return generate_invoice(db, customer_id, "daily", entry_date, entry_date, gst_applicable)


def generate_monthly_invoices(db: Session, year: int, month: int, gst_applicable: bool = False):
    from app.models.customer import Customer
    from datetime import date
    period_start = date(year, month, 1)
    next_month = month + 1 if month < 12 else 1
    next_year = year if month < 12 else year + 1
    period_end = date(next_year, next_month, 1) - timedelta(days=1)

    customers = db.query(Customer).filter(Customer.is_active == True).all()
    created = []
    for customer in customers:
        existing = db.query(Invoice).filter(
            Invoice.customer_id == customer.id,
            Invoice.invoice_type == InvoiceType.MONTHLY,
            Invoice.period_start == period_start,
            Invoice.period_end == period_end
        ).first()
        if existing:
            continue
        invoice = generate_invoice(db, customer.id, "monthly", period_start, period_end, gst_applicable)
        if invoice:
            created.append(invoice)
    return created


def update_overdue_invoices(db: Session):
    from datetime import date
    invoices = db.query(Invoice).filter(
        Invoice.pending_amount > 0,
        Invoice.period_end < date.today(),
        Invoice.status.in_([InvoiceStatus.PENDING, InvoiceStatus.PARTIAL])
    ).all()
    for inv in invoices:
        inv.status = InvoiceStatus.OVERDUE
    db.commit()
    return len(invoices)


def _esc(s):
    if s is None:
        return ""
    return str(s).replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace('"', "&quot;")

def _invoice_pdf_html(db: Session, invoice: Invoice, page_break: bool = False) -> str:
    customer = db.query(Customer).filter(Customer.id == invoice.customer_id).first()
    settings = db.query(Settings).first()

    business_name = _esc(settings.business_name if settings and settings.business_name else "முத்து செல்வி பால் பண்ணை")
    address = _esc(settings.address) if settings and settings.address else ""
    phone = _esc(settings.phone) if settings and settings.phone else ""
    email = _esc(settings.email) if settings and settings.email else ""
    footer_text = _esc(settings.invoice_footer) if settings and settings.invoice_footer else ""

    cust_name = _esc(customer.name) if customer else ""
    cust_id = _esc(customer.customer_id) if customer else ""
    cust_mobile = _esc(customer.mobile) if customer else ""

    period_start = invoice.period_start
    period_end = invoice.period_end
    if hasattr(period_start, "strftime"):
        date_label = period_start.strftime("%d-%b-%Y")
    else:
        date_label = str(period_start)

    status_label = invoice.status.upper() if hasattr(invoice.status, "upper") else str(invoice.status)
    invoice_num = _esc(invoice.invoice_number)

    entries = db.query(MilkEntry).filter(
        MilkEntry.customer_id == invoice.customer_id,
        MilkEntry.entry_date >= invoice.period_start,
        MilkEntry.entry_date <= invoice.period_end
    ).all()

    rows_html = ""
    for e in entries:
        rows_html += f"""<tr>
          <td>{e.entry_date}</td>
          <td>{e.morning_quantity}</td>
          <td>{e.evening_quantity}</td>
          <td>{e.extra_quantity}</td>
          <td>{e.returned_quantity}</td>
          <td>{e.total_quantity}</td>
          <td>₹{e.amount:.2f}</td>
        </tr>"""

    summary_rows = f'<tr><td colspan="2">Total Amount</td><td>₹{invoice.total_amount:.2f}</td></tr>'
    if invoice.gst_applicable:
        summary_rows += f'<tr><td colspan="2">GST ({invoice.gst_percentage}%)</td><td>₹{invoice.gst_amount:.2f}</td></tr>'
        summary_rows += f'<tr class="total"><td colspan="2">Total with GST</td><td>₹{invoice.total_with_gst:.2f}</td></tr>'
    summary_rows += f'<tr><td colspan="2">Paid Amount</td><td>₹{invoice.paid_amount:.2f}</td></tr>'
    summary_rows += f'<tr class="pending"><td colspan="2">Pending Amount</td><td>₹{invoice.pending_amount:.2f}</td></tr>'

    contact_line = ""
    if phone or email:
        parts = []
        if phone:
            parts.append(f"📞 {phone}")
        if email:
            parts.append(f"✉ {email}")
        contact_line = f'<p class="subtitle">{" | ".join(parts)}</p>'

    page_break_style = "page-break-after: always;" if page_break else ""

    return f"""<div style="{page_break_style}">
<div class="header">
  {f'<img src="{LOGO_URL}" class="logo" alt="Logo" />' if LOGO_URL else ''}
  <h1><b>{business_name}</b></h1>
  {('<p class="subtitle">' + _esc(address) + '</p>') if address else ''}
  {contact_line}
</div>

<table class="meta">
  <tr><td>INVOICE</td><td>#{invoice_num}</td></tr>
  <tr><td>Date</td><td>{date_label}</td></tr>
  <tr><td>Status</td><td>{status_label}</td></tr>
</table>

<div class="bill-to">
  <h3>Bill To</h3>
  <p>{cust_name}<br>ID: {cust_id}<br>Mobile: {cust_mobile}<br>Period: {period_start} to {period_end}</p>
</div>

<table class="data">
  <thead>
    <tr>
      <th>Date</th><th>Morning</th><th>Evening</th><th>Extra</th><th>Returned</th><th>Total</th><th>Amount (₹)</th>
    </tr>
  </thead>
  <tbody>
    {rows_html}
  </tbody>
</table>

<table class="summary">
  {summary_rows}
</table>

{f'<div class="footer">{footer_text}</div>' if footer_text else ''}
</div>"""

def _pdf_base_html(body_html: str) -> str:
    font_face = ""
    if FONT_URL:
        font_face = f"""@font-face {{
  font-family: 'NotoSansTamil';
  src: url('{FONT_URL}') format('truetype');
  font-weight: normal;
  font-style: normal;
}}
@font-face {{
  font-family: 'NotoSansTamil';
  src: url('{FONT_URL}') format('truetype');
  font-weight: bold;
  font-style: normal;
}}"""

    return f"""<!DOCTYPE html>
<html lang="ta">
<head>
<meta charset="utf-8">
<style>
{font_face}
* {{ margin: 0; padding: 0; box-sizing: border-box; }}
body {{
  font-family: 'NotoSansTamil', 'Noto Sans Tamil', sans-serif;
  font-size: 10px;
  color: #1e293b;
  padding: 30px 40px;
}}
.header {{
  text-align: center;
  margin-bottom: 18px;
}}
.header .logo {{
  height: 50px;
  width: 50px;
  object-fit: cover;
  border-radius: 50%;
  margin-bottom: 6px;
}}
.header h1 {{
  font-size: 22px;
  color: #1e40af;
  margin-bottom: 2px;
}}
.header .subtitle {{
  font-size: 10px;
  color: #6b7280;
  margin-top: 2px;
}}
.meta {{ width: 100%; margin-bottom: 14px; }}
.meta td {{ padding: 2px 0; }}
.meta td:first-child {{ color: #6b7280; width: 80px; }}
.meta td:last-child {{ text-align: right; }}
.bill-to {{ margin-bottom: 16px; }}
.bill-to h3 {{ font-size: 11px; color: #1e40af; margin-bottom: 4px; }}
.bill-to p {{ font-size: 10px; line-height: 1.5; }}
table.data {{
  width: 100%;
  border-collapse: collapse;
  margin-bottom: 16px;
}}
table.data thead th {{
  background: #1e3a5f;
  color: #fff;
  font-size: 9px;
  padding: 8px 4px;
  text-align: center;
}}
table.data tbody td {{
  font-size: 8px;
  padding: 4px;
  text-align: center;
  border-bottom: 0.5px solid #cbd5e1;
}}
table.data tbody tr:nth-child(even) {{
  background: #f0f4ff;
}}
table.summary {{
  width: 60%;
  margin-left: auto;
  border-collapse: collapse;
}}
table.summary td {{
  padding: 5px 8px;
  font-size: 10px;
  text-align: right;
}}
table.summary td:first-child {{
  text-align: left;
}}
table.summary tr.total td {{
  font-weight: bold;
  color: #16a34a;
}}
table.summary tr.pending td {{
  font-weight: bold;
  color: #dc2626;
}}
table.summary tr:last-child td {{
  border-bottom: 2px solid #1e40af;
  padding-bottom: 8px;
}}
.footer {{
  margin-top: 30px;
  text-align: center;
  font-size: 8px;
  color: #9ca3af;
}}
</style>
</head>
<body>
{body_html}
</body>
</html>"""

def generate_pdf_invoice(db: Session, invoice_id: int) -> BytesIO:
    invoice = db.query(Invoice).filter(Invoice.id == invoice_id).first()
    if not invoice:
        return None

    body = _invoice_pdf_html(db, invoice, page_break=False)
    html_str = _pdf_base_html(body)
    buffer = BytesIO()
    HTML(string=html_str).write_pdf(buffer)
    buffer.seek(0)
    return buffer

def generate_bulk_pdf(db: Session, invoice_ids: list[int]) -> BytesIO:
    invoices = db.query(Invoice).filter(Invoice.id.in_(invoice_ids)).order_by(Invoice.generated_at).all()
    if not invoices:
        return None

    bodies = []
    for i, inv in enumerate(invoices):
        pb = i < len(invoices) - 1
        bodies.append(_invoice_pdf_html(db, inv, page_break=pb))

    html_str = _pdf_base_html("\n".join(bodies))
    buffer = BytesIO()
    HTML(string=html_str).write_pdf(buffer)
    buffer.seek(0)
    return buffer
