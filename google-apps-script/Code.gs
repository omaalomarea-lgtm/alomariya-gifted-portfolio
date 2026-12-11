/**
 * ملف إنجاز منسق الموهوبين الرقمي — أ. عماد أحمد غنيم
 * ابتدائية العمرية الأهلية — بنين (تعليم الجوف - سكاكا)
 * -------------------------------------------------------------------
 * سكربت Google Apps Script للربط المباشر مع Google Drive و Google Sheets
 *
 * معرف مجلد Google Drive المستهدف:
 *   1nd3svAaQUXOCSK5WJivXMpqF78gplGk0
 * معرف جدول Google Sheets المستهدف:
 *   1vIGnWpwE6wsuZimT1usRzGnNoeljvScIrqfO4rgeS5A
 *
 * خطوات النشر:
 * 1. افتح Google Sheets المرتبط أو script.google.com والصق هذا الكود في Code.gs.
 * 2. من القائمة: نشر (Deploy) -> نشر جديد (New deployment).
 * 3. اختر النوع: تطبيق ويب (Web app).
 * 4. التنفيذ باسم: أنا (Me) | من لديه حق الوصول: أي شخص (Anyone).
 * 5. انسخ رابط Web App الناتج وألصقه في نافذة الإعدادات (Admin Modal) داخل التطبيق.
 */

const DRIVE_FOLDER_ID = '1nd3svAaQUXOCSK5WJivXMpqF78gplGk0';
const SPREADSHEET_ID = '1vIGnWpwE6wsuZimT1usRzGnNoeljvScIrqfO4rgeS5A';
const EVIDENCE_SHEET_NAME = 'الشواهد';
const STATS_SHEET_NAME = 'الإحصائيات';

/**
 * تهيئة أوراق العمل تلقائياً إذا لم تكن موجودة
 */
function ensureSheets_() {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);

  let evidenceSheet = ss.getSheetByName(EVIDENCE_SHEET_NAME);
  if (!evidenceSheet) {
    evidenceSheet = ss.insertSheet(EVIDENCE_SHEET_NAME);
  }
  if (evidenceSheet.getLastRow() === 0) {
    evidenceSheet.setRightToLeft(true);
    evidenceSheet.appendRow([
      'المعرف',
      'المجال',
      'عنوان الشاهد',
      'الوصف',
      'التاريخ',
      'اسم الطالب / المعلم',
      'نوع الملف',
      'اسم الملف',
      'رابط Google Drive',
      'معرف الملف في Drive',
      'تاريخ الإضافة',
    ]);
    evidenceSheet.getRange(1, 1, 1, 11).setFontWeight('bold').setBackground('#0F2547').setFontColor('#FFFFFF');
  }

  let statsSheet = ss.getSheetByName(STATS_SHEET_NAME);
  if (!statsSheet) {
    statsSheet = ss.insertSheet(STATS_SHEET_NAME);
  }
  if (statsSheet.getLastRow() === 0) {
    statsSheet.setRightToLeft(true);
    statsSheet.appendRow(['المؤشر', 'القيمة', 'آخر تحديث']);
    statsSheet.getRange(1, 1, 1, 3).setFontWeight('bold').setBackground('#0F2547').setFontColor('#FFFFFF');
  }

  return { ss, evidenceSheet, statsSheet };
}

/**
 * معالجة طلبات GET: جلب جميع الشواهد والإحصائيات من Google Sheets
 */
function doGet(e) {
  try {
    const action = (e && e.parameter && e.parameter.action) || 'list';
    const { evidenceSheet, statsSheet } = ensureSheets_();

    if (action === 'ping') {
      return jsonResponse_({
        ok: true,
        message: 'تم الاتصال بنجاح مع Google Sheets و Google Drive',
        folderId: DRIVE_FOLDER_ID,
        spreadsheetId: SPREADSHEET_ID,
        timestamp: new Date().toISOString(),
      });
    }

    const evidenceValues = evidenceSheet.getDataRange().getValues();
    const items = [];
    for (let i = 1; i < evidenceValues.length; i++) {
      const row = evidenceValues[i];
      if (!row[0] && !row[2]) continue;
      items.push({
        id: String(row[0] || `cloud-${i}`),
        domainTitle: String(row[1] || ''),
        title: String(row[2] || ''),
        description: String(row[3] || ''),
        modifiedDate: String(row[4] || ''),
        participant: String(row[5] || ''),
        fileType: String(row[6] || 'other'),
        fileName: String(row[7] || ''),
        driveUrl: String(row[8] || ''),
        driveFileId: String(row[9] || ''),
        createdAt: String(row[10] || ''),
        source: 'cloud',
      });
    }

    const statsValues = statsSheet.getDataRange().getValues();
    const stats = [];
    for (let i = 1; i < statsValues.length; i++) {
      const row = statsValues[i];
      if (!row[0]) continue;
      stats.push({
        label: String(row[0]),
        value: row[1],
        updatedAt: String(row[2] || ''),
      });
    }

    return jsonResponse_({
      ok: true,
      count: items.length,
      items: items,
      stats: stats,
    });
  } catch (err) {
    return jsonResponse_({
      ok: false,
      error: err.message || String(err),
    });
  }
}

/**
 * معالجة طلبات POST: إضافة شاهد جديد + رفع المرفق إلى مجلد Google Drive
 */
function doPost(e) {
  try {
    const raw = e && e.postData && e.postData.contents ? e.postData.contents : '{}';
    const payload = JSON.parse(raw);
    const action = payload.action || 'addEvidence';
    const { evidenceSheet, statsSheet } = ensureSheets_();

    if (action === 'syncStats' && Array.isArray(payload.stats)) {
      statsSheet.clearContents();
      statsSheet.appendRow(['المؤشر', 'القيمة', 'آخر تحديث']);
      const now = new Date().toISOString();
      payload.stats.forEach(function (item) {
        statsSheet.appendRow([item.label || '', item.value || 0, now]);
      });
      return jsonResponse_({ ok: true, message: 'تمت مزامنة الإحصائيات بنجاح' });
    }

    let driveUrl = payload.driveUrl || '';
    let driveFileId = '';
    let fileType = payload.fileType || 'other';
    let fileName = payload.fileName || '';

    // رفع الملف المرفق (Base64) إلى مجلد Google Drive المحدد
    if (payload.fileBase64 && fileName) {
      const folder = DriveApp.getFolderById(DRIVE_FOLDER_ID);
      const subFolderName = payload.domainTitle || 'شواهد عامة';
      let targetFolder = folder;

      const existing = folder.getFoldersByName(subFolderName);
      if (existing.hasNext()) {
        targetFolder = existing.next();
      } else {
        targetFolder = folder.createFolder(subFolderName);
      }

      const decoded = Utilities.base64Decode(payload.fileBase64);
      const mimeType = payload.mimeType || MimeType.PDF;
      const blob = Utilities.newBlob(decoded, mimeType, fileName);
      const createdFile = targetFolder.createFile(blob);
      createdFile.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);

      driveFileId = createdFile.getId();
      driveUrl = createdFile.getUrl();

      if (mimeType.indexOf('image/') === 0) fileType = 'image';
      else if (mimeType === 'application/pdf') fileType = 'pdf';
      else if (fileName.toLowerCase().endsWith('.docx')) fileType = 'docx';
      else if (fileName.toLowerCase().endsWith('.xlsx')) fileType = 'excel';
    }

    const id = payload.id || 'cloud-' + new Date().getTime();
    const nowIso = new Date().toISOString().slice(0, 10);

    evidenceSheet.appendRow([
      id,
      payload.domainTitle || '',
      payload.title || 'شاهد جديد',
      payload.description || '',
      payload.modifiedDate || nowIso,
      payload.participant || '',
      fileType,
      fileName,
      driveUrl,
      driveFileId,
      new Date().toISOString(),
    ]);

    return jsonResponse_({
      ok: true,
      message: 'تم حفظ الشاهد في Google Sheets ورفع المرفق إلى Google Drive بنجاح',
      item: {
        id: id,
        domainId: payload.domainId || '',
        domainTitle: payload.domainTitle || '',
        title: payload.title || 'شاهد جديد',
        description: payload.description || '',
        modifiedDate: payload.modifiedDate || nowIso,
        participant: payload.participant || '',
        fileType: fileType,
        fileName: fileName,
        driveUrl: driveUrl,
        driveFileId: driveFileId,
        source: 'cloud',
      },
    });
  } catch (err) {
    return jsonResponse_({
      ok: false,
      error: err.message || String(err),
    });
  }
}

function doOptions(e) {
  return jsonResponse_({ ok: true });
}

function jsonResponse_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
