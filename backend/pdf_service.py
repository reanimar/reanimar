"""PDF invoice generation using ReportLab."""
import io
import os
from pathlib import Path
from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, HRFlowable, Image
)
from reportlab.lib.enums import TA_LEFT, TA_RIGHT


BRAND_BLUE = colors.HexColor("#0052FF")
DARK = colors.HexColor("#0A101D")
MUTED = colors.HexColor("#475569")
BORDER = colors.HexColor("#E2E8F0")
BG_LIGHT = colors.HexColor("#F8F9FA")

LOGO_PATH = str(Path(__file__).parent / "assets" / "logo-icon-light.png")


def generate_invoice_pdf(invoice: dict) -> bytes:
    """Generate PDF bytes for a given invoice dict.

    invoice keys: invoice_number, issue_date, status, customer{name,email,phone,address},
                  service_center{name,address,contact}, items[{name,qty,price,total}],
                  subtotal, tax_rate, tax, discount, total, notes
    """
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer, pagesize=A4,
        leftMargin=18 * mm, rightMargin=18 * mm,
        topMargin=18 * mm, bottomMargin=18 * mm,
        title=f"Invoice {invoice.get('invoice_number', '')}",
    )
    styles = getSampleStyleSheet()
    h_style = ParagraphStyle("h", parent=styles["Heading1"], textColor=DARK, fontSize=22, leading=26, spaceAfter=4)
    s_style = ParagraphStyle("s", parent=styles["Normal"], textColor=MUTED, fontSize=9, leading=12)
    b_style = ParagraphStyle("b", parent=styles["Normal"], textColor=DARK, fontSize=10, leading=14)
    right_style = ParagraphStyle("r", parent=b_style, alignment=TA_RIGHT)
    label_right = ParagraphStyle("lr", parent=s_style, alignment=TA_RIGHT)
    brand_style = ParagraphStyle("brand", parent=styles["Heading1"], textColor=BRAND_BLUE, fontSize=26, leading=28, spaceAfter=0)

    story = []

    # Header row: brand logo + wordmark + invoice meta
    brand_cell = []
    if os.path.exists(LOGO_PATH):
        try:
            brand_cell.append(Image(LOGO_PATH, width=20 * mm, height=12 * mm))
        except Exception:
            pass
    brand_cell.append(Paragraph("REANIMAR", brand_style))
    brand_cell.append(Paragraph("Mobile Service Platform", s_style))

    header_tbl = Table([
        [
            brand_cell,
            Paragraph(
                "<b>INVOICE</b><br/><br/>"
                f"<font color='#475569'>No.</font> <b>{invoice.get('invoice_number','')}</b><br/>"
                f"<font color='#475569'>Date:</font> {invoice.get('issue_date','')}<br/>"
                f"<font color='#475569'>Status:</font> {invoice.get('status','PAID').upper()}",
                label_right,
            ),
        ],
    ], colWidths=[90 * mm, 84 * mm])
    header_tbl.setStyle(TableStyle([
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 2),
    ]))
    story.append(header_tbl)
    story.append(Spacer(1, 8))
    story.append(HRFlowable(width="100%", thickness=1, color=BORDER))
    story.append(Spacer(1, 14))

    # Bill To and From
    cust = invoice.get("customer", {})
    sc = invoice.get("service_center", {}) or {}
    bill_tbl = Table([
        [
            Paragraph("<b>BILL TO</b>", s_style),
            Paragraph("<b>FROM</b>", s_style),
        ],
        [
            Paragraph(
                f"<b>{cust.get('name','')}</b><br/>"
                f"{cust.get('email','')}<br/>"
                f"{cust.get('phone','')}<br/>"
                f"{cust.get('address','')}",
                b_style,
            ),
            Paragraph(
                f"<b>{sc.get('name','REANIMAR Service Center')}</b><br/>"
                f"{sc.get('address','')}<br/>"
                f"{sc.get('contact','')}",
                b_style,
            ),
        ],
    ], colWidths=[87 * mm, 87 * mm])
    bill_tbl.setStyle(TableStyle([
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("BOTTOMPADDING", (0, 0), (-1, 0), 6),
    ]))
    story.append(bill_tbl)
    story.append(Spacer(1, 18))

    # Items table
    data = [["#", "Description", "Qty", "Price", "Amount"]]
    for idx, it in enumerate(invoice.get("items", []), start=1):
        data.append([
            str(idx),
            it.get("name", ""),
            str(it.get("qty", 1)),
            f"₹{it.get('price', 0):.2f}",
            f"₹{it.get('total', 0):.2f}",
        ])
    items_tbl = Table(data, colWidths=[12 * mm, 92 * mm, 16 * mm, 26 * mm, 28 * mm])
    items_tbl.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), BRAND_BLUE),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("FONTSIZE", (0, 0), (-1, 0), 10),
        ("ALIGN", (2, 0), (-1, -1), "RIGHT"),
        ("ALIGN", (0, 0), (0, -1), "CENTER"),
        ("FONTSIZE", (0, 1), (-1, -1), 10),
        ("TEXTCOLOR", (0, 1), (-1, -1), DARK),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, BG_LIGHT]),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
        ("TOPPADDING", (0, 0), (-1, -1), 8),
        ("LINEBELOW", (0, 0), (-1, -1), 0.5, BORDER),
    ]))
    story.append(items_tbl)
    story.append(Spacer(1, 14))

    # Totals
    tot_data = [
        ["Subtotal", f"₹{invoice.get('subtotal', 0):.2f}"],
        [f"Tax ({invoice.get('tax_rate', 0)}%)", f"₹{invoice.get('tax', 0):.2f}"],
        ["Discount", f"-₹{invoice.get('discount', 0):.2f}"],
        ["Total", f"₹{invoice.get('total', 0):.2f}"],
    ]
    tot_tbl = Table(tot_data, colWidths=[40 * mm, 34 * mm], hAlign="RIGHT")
    tot_tbl.setStyle(TableStyle([
        ("ALIGN", (0, 0), (-1, -1), "RIGHT"),
        ("FONTNAME", (0, 3), (-1, 3), "Helvetica-Bold"),
        ("FONTSIZE", (0, 0), (-1, -1), 10),
        ("FONTSIZE", (0, 3), (-1, 3), 12),
        ("TEXTCOLOR", (0, 3), (-1, 3), BRAND_BLUE),
        ("LINEABOVE", (0, 3), (-1, 3), 1, BORDER),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
    ]))
    story.append(tot_tbl)
    story.append(Spacer(1, 24))

    notes = invoice.get("notes", "")
    if notes:
        story.append(Paragraph("<b>Notes</b>", s_style))
        story.append(Spacer(1, 4))
        story.append(Paragraph(notes, b_style))
        story.append(Spacer(1, 16))

    story.append(HRFlowable(width="100%", thickness=0.5, color=BORDER))
    story.append(Spacer(1, 8))
    story.append(Paragraph(
        "Thank you for choosing REANIMAR. For questions, reply to this invoice or contact support.",
        s_style,
    ))

    doc.build(story)
    return buffer.getvalue()
