import json
import os
import shutil
import sys
from datetime import datetime
from pathlib import Path

from PIL import Image
import docx
import openpyxl
import pypdf

sys.stdout.reconfigure(encoding="utf-8")

ROOT_DIR = Path(r"D:\abomaleka")
PUBLIC_ASSETS = ROOT_DIR / "public" / "assets"
OPTIMIZED_DIR = PUBLIC_ASSETS / "optimized"
THUMBS_DIR = PUBLIC_ASSETS / "thumbs"
DOCS_DIR = PUBLIC_ASSETS / "docs"
OUTPUT_JSON = ROOT_DIR / "src" / "data" / "portfolioData.json"

DOMAINS = [
    {
        "id": "traits-form",
        "folder": "استمارة السمات",
        "title": "استمارة السمات",
        "subtitle": "مقاييس السمات الشخصية والناتج الإبداعي للطلاب المرشحين",
        "icon": "ClipboardCheck",
        "color": "#1E40AF",
    },
    {
        "id": "gifted-classes",
        "folder": "افتتاح فصول الموهبة",
        "title": "افتتاح فصول الموهبة",
        "subtitle": "تجهيز وتدشين فصول رعاية الموهوبين والدافعية للابتكار",
        "icon": "Sparkles",
        "color": "#B45309",
    },
    {
        "id": "robotics-olympiad",
        "folder": "الاولمبياد الدولية للروبوت",
        "title": "الأولمبياد الدولية للروبوت",
        "subtitle": "مشاركات الطلاب الموهوبين ومشاريع الروبوت في الأولمبياد العالمي",
        "icon": "Trophy",
        "color": "#0F766E",
    },
    {
        "id": "plan-training",
        "folder": "الخطة والتدريب",
        "title": "الخطة والتدريب",
        "subtitle": "الخطة التشغيلية وبرامج التوعية بالمهن والحصة الصفية المميزة",
        "icon": "BookOpenCheck",
        "color": "#4338CA",
    },
    {
        "id": "gifted-programs",
        "folder": "برامج متنوعة للموهوبين",
        "title": "برامج متنوعة للموهوبين",
        "subtitle": "برامج الإثراء والابتكار والدافعية للتعلم والتعريف بالمهن",
        "icon": "Layers",
        "color": "#7C2D12",
    },
    {
        "id": "honoring-photos",
        "folder": "صور التكريم",
        "title": "صور التكريم",
        "subtitle": "توثيق تكريم الطلاب الموهوبين والمتميزين على مستوى المنطقة والمدرسة",
        "icon": "Award",
        "color": "#C89B3C",
    },
    {
        "id": "mawhiba-bebras",
        "folder": "مقياس موهبة وبيبراس",
        "title": "مقياس موهبة وبيبراس",
        "subtitle": "سجلات المرشحين ونتائج مقياس موهبة ومسابقة بيبراس للتفكير الإبداعي",
        "icon": "BrainCircuit",
        "color": "#0369A1",
    },
    {
        "id": "robotics-club",
        "folder": "نادي الروبوت",
        "title": "نادي الروبوت",
        "subtitle": "تدشين نادي الروبوت وتعزيز مهارات STEM والبرمجة التطبيقية",
        "icon": "Bot",
        "color": "#15803D",
    },
]

IMAGE_EXTS = {".jpg", ".jpeg", ".png", ".webp", ".gif", ".bmp"}
PDF_EXTS = {".pdf"}
DOCX_EXTS = {".docx"}
EXCEL_EXTS = {".xlsx", ".xls"}


def clean_title(filename: str) -> str:
    stem = Path(filename).stem
    # Remove invisible RTL/LTR marks and extra whitespace
    for ch in ("\u200f", "\u200e", "\ufeff"):
        stem = stem.replace(ch, "")
    stem = stem.replace("_", " ").replace("  ", " ").strip()
    # Clean trailing .jpeg in names like "المهنة 1.jpeg2"
    stem = stem.replace(".jpeg", " ").strip()
    return stem


def process_image(src_path: Path, domain_id: str, index: int) -> dict:
    opt_dir = OPTIMIZED_DIR / domain_id
    thumb_dir = THUMBS_DIR / domain_id
    opt_dir.mkdir(parents=True, exist_ok=True)
    thumb_dir.mkdir(parents=True, exist_ok=True)

    opt_name = f"img-{index:03d}.webp"
    thumb_name = f"thumb-{index:03d}.webp"
    opt_path = opt_dir / opt_name
    thumb_path = thumb_dir / thumb_name

    with Image.open(src_path) as img:
        img = img.convert("RGB")
        orig_w, orig_h = img.size

        # Optimized full view (max 1400px)
        full_img = img.copy()
        full_img.thumbnail((1400, 1400), Image.Resampling.LANCZOS)
        full_img.save(opt_path, "WEBP", quality=82, method=4)

        # Thumbnail (max 480px)
        thumb_img = img.copy()
        thumb_img.thumbnail((480, 480), Image.Resampling.LANCZOS)
        thumb_img.save(thumb_path, "WEBP", quality=76, method=4)

    return {
        "fileType": "image",
        "assetUrl": f"/assets/optimized/{domain_id}/{opt_name}",
        "thumbUrl": f"/assets/thumbs/{domain_id}/{thumb_name}",
        "dimensions": f"{orig_w}×{orig_h}",
        "optimizedBytes": opt_path.stat().st_size,
    }


def process_pdf(src_path: Path, domain_id: str, index: int) -> dict:
    doc_dir = DOCS_DIR / domain_id
    doc_dir.mkdir(parents=True, exist_ok=True)
    dest_name = f"doc-{index:03d}.pdf"
    dest_path = doc_dir / dest_name
    shutil.copy2(src_path, dest_path)

    page_count = 0
    extracted_text = ""
    try:
        reader = pypdf.PdfReader(str(src_path))
        page_count = len(reader.pages)
        chunks = []
        for page in reader.pages[:5]:
            txt = (page.extract_text() or "").strip()
            if txt:
                chunks.append(txt)
        extracted_text = "\n\n".join(chunks)[:3500]
    except Exception as exc:
        extracted_text = f"تعذر استخراج النص من ملف PDF: {exc}"

    return {
        "fileType": "pdf",
        "assetUrl": f"/assets/docs/{domain_id}/{dest_name}",
        "pageCount": page_count,
        "extractedText": extracted_text,
    }


def process_docx(src_path: Path, domain_id: str, index: int) -> dict:
    doc_dir = DOCS_DIR / domain_id
    doc_dir.mkdir(parents=True, exist_ok=True)
    dest_name = f"doc-{index:03d}.docx"
    dest_path = doc_dir / dest_name
    shutil.copy2(src_path, dest_path)

    paragraphs = []
    tables = []
    try:
        doc = docx.Document(str(src_path))
        paragraphs = [p.text.strip() for p in doc.paragraphs if p.text.strip()]
        for table in doc.tables:
            rows = []
            for row in table.rows:
                row_vals = [c.text.strip().replace("\n", " ") for c in row.cells]
                if any(row_vals):
                    rows.append(row_vals)
            if rows:
                tables.append(rows)
    except Exception as exc:
        paragraphs = [f"تعذر قراءة مستند Word: {exc}"]

    return {
        "fileType": "docx",
        "assetUrl": f"/assets/docs/{domain_id}/{dest_name}",
        "extractedText": "\n".join(paragraphs)[:4000],
        "extractedTables": tables,
    }


def process_excel(src_path: Path, domain_id: str, index: int) -> dict:
    doc_dir = DOCS_DIR / domain_id
    doc_dir.mkdir(parents=True, exist_ok=True)
    ext = src_path.suffix.lower()
    dest_name = f"sheet-{index:03d}{ext}"
    dest_path = doc_dir / dest_name
    shutil.copy2(src_path, dest_path)

    tables = []
    summary_lines = []
    try:
        wb = openpyxl.load_workbook(str(src_path), data_only=True)
        for sheet_name in wb.sheetnames[:3]:
            ws = wb[sheet_name]
            rows = []
            for row in ws.iter_rows(values_only=True):
                vals = ["" if v is None else str(v).strip() for v in row]
                if any(vals):
                    rows.append(vals)
            if rows:
                tables.append(rows[:60])
                summary_lines.append(f"ورقة: {sheet_name} ({len(rows)} صف)")
    except Exception as exc:
        summary_lines.append(f"تعذر قراءة ملف Excel: {exc}")

    return {
        "fileType": "excel",
        "assetUrl": f"/assets/docs/{domain_id}/{dest_name}",
        "extractedText": "\n".join(summary_lines),
        "extractedTables": tables,
    }


def extract_student_rosters() -> dict:
    docx_path = ROOT_DIR / "مقياس موهبة وبيبراس" / "ملف_إنجاز_منسق_الموهوبين.docx"
    bebras_students = []
    mawhiba_students = []

    if docx_path.exists():
        doc = docx.Document(str(docx_path))
        for table in doc.tables:
            if not table.rows:
                continue
            headers = [c.text.strip() for c in table.rows[0].cells]
            joined = " ".join(headers)
            if "مسابقة بيبراس" in joined:
                for row in table.rows[1:]:
                    vals = [c.text.strip() for c in row.cells]
                    if len(vals) >= 4 and vals[1]:
                        bebras_students.append({
                            "index": vals[0],
                            "name": vals[1],
                            "grade": vals[2],
                            "track": vals[3].rstrip(" )"),
                        })
            elif "مقياس موهبة" in joined:
                for row in table.rows[1:]:
                    vals = [c.text.strip() for c in row.cells]
                    if len(vals) >= 4 and vals[1]:
                        mawhiba_students.append({
                            "index": vals[0],
                            "name": vals[1],
                            "classification": vals[2],
                            "otherScale": vals[3],
                        })

    return {
        "bebras": bebras_students,
        "mawhiba": mawhiba_students,
    }


def main():
    # Clean previous generated assets
    if PUBLIC_ASSETS.exists():
        shutil.rmtree(PUBLIC_ASSETS)
    OPTIMIZED_DIR.mkdir(parents=True, exist_ok=True)
    THUMBS_DIR.mkdir(parents=True, exist_ok=True)
    DOCS_DIR.mkdir(parents=True, exist_ok=True)
    OUTPUT_JSON.parent.mkdir(parents=True, exist_ok=True)

    domains_out = []
    evidence_items = []
    total_source_files = 0
    total_bytes = 0

    for domain in DOMAINS:
        folder_path = ROOT_DIR / domain["folder"]
        if not folder_path.exists():
            print(f"[WARNING] Missing folder: {folder_path}")
            continue

        files = sorted(
            [p for p in folder_path.iterdir() if p.is_file()],
            key=lambda p: p.name,
        )
        total_source_files += len(files)

        domain_counts = {"total": len(files), "image": 0, "pdf": 0, "docx": 0, "excel": 0, "other": 0}

        for idx, file_path in enumerate(files, start=1):
            ext = file_path.suffix.lower()
            size_bytes = file_path.stat().st_size
            total_bytes += size_bytes
            modified_iso = datetime.fromtimestamp(file_path.stat().st_mtime).strftime("%Y-%m-%d")

            base_item = {
                "id": f"{domain['id']}-{idx:03d}",
                "domainId": domain["id"],
                "domainTitle": domain["title"],
                "fileName": file_path.name,
                "title": clean_title(file_path.name),
                "extension": ext.lstrip("."),
                "sizeBytes": size_bytes,
                "modifiedDate": modified_iso,
                "source": "local",
            }

            if ext in IMAGE_EXTS:
                meta = process_image(file_path, domain["id"], idx)
                domain_counts["image"] += 1
            elif ext in PDF_EXTS:
                meta = process_pdf(file_path, domain["id"], idx)
                domain_counts["pdf"] += 1
            elif ext in DOCX_EXTS:
                meta = process_docx(file_path, domain["id"], idx)
                domain_counts["docx"] += 1
            elif ext in EXCEL_EXTS:
                meta = process_excel(file_path, domain["id"], idx)
                domain_counts["excel"] += 1
            else:
                doc_dir = DOCS_DIR / domain["id"]
                doc_dir.mkdir(parents=True, exist_ok=True)
                dest_name = f"file-{idx:03d}{ext}"
                shutil.copy2(file_path, doc_dir / dest_name)
                meta = {
                    "fileType": "other",
                    "assetUrl": f"/assets/docs/{domain['id']}/{dest_name}",
                }
                domain_counts["other"] += 1

            base_item.update(meta)
            evidence_items.append(base_item)

        domains_out.append({
            **domain,
            "counts": domain_counts,
        })

    rosters = extract_student_rosters()

    manifest = {
        "generatedAt": datetime.now().isoformat(timespec="seconds"),
        "metadata": {
            "schoolName": "ابتدائية العمرية الأهلية — بنين",
            "directorate": "الإدارة العامة للتعليم بمنطقة الجوف — سكاكا",
            "principal": "أ. معتز بن أحمد الشامخ",
            "coordinator": "أ. عماد أحمد غنيم",
            "academicYear": "1448 – 1449 هـ",
            "driveFolderUrl": "https://drive.google.com/drive/folders/1nd3svAaQUXOCSK5WJivXMpqF78gplGk0",
            "sheetsUrl": "https://docs.google.com/spreadsheets/d/1vIGnWpwE6wsuZimT1usRzGnNoeljvScIrqfO4rgeS5A/edit",
        },
        "summary": {
            "totalDomains": len(domains_out),
            "totalSourceFiles": total_source_files,
            "totalIndexedItems": len(evidence_items),
            "totalBytes": total_bytes,
            "imageCount": sum(1 for i in evidence_items if i["fileType"] == "image"),
            "pdfCount": sum(1 for i in evidence_items if i["fileType"] == "pdf"),
            "docxCount": sum(1 for i in evidence_items if i["fileType"] == "docx"),
            "bebrasStudentsCount": len(rosters["bebras"]),
            "mawhibaStudentsCount": len(rosters["mawhiba"]),
            "totalGiftedStudents": len(rosters["bebras"]) + len(rosters["mawhiba"]),
        },
        "domains": domains_out,
        "rosters": rosters,
        "items": evidence_items,
    }

    with open(OUTPUT_JSON, "w", encoding="utf-8") as f:
        json.dump(manifest, f, ensure_ascii=False, indent=2)

    print(f"Manifest generated: {OUTPUT_JSON}")
    print(f"Total source files: {total_source_files} | Indexed items: {len(evidence_items)}")
    if total_source_files != len(evidence_items):
        print("[ERROR] Mismatch between source files and indexed items!")
        sys.exit(1)
    for d in domains_out:
        print(f"  - {d['title']}: {d['counts']['total']} files (img={d['counts']['image']}, pdf={d['counts']['pdf']}, docx={d['counts']['docx']})")


if __name__ == "__main__":
    main()
