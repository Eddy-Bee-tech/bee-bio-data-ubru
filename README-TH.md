# BEE BIO-DATA 1.0.0 Alpha
ต้นแบบ PWA ที่พัฒนาต่อยอดแนวทางจาก BeeSmart Farmer v1.9.4

## ความสามารถใน Alpha
- ไอคอน PWA สำหรับ iOS/Android
- Local account สำหรับทดสอบบนอุปกรณ์
- Dashboard สรุปจำนวนระเบียน กลุ่มสิ่งมีชีวิต และพื้นที่
- Combined survey form สำหรับผึ้ง/แมลงผสมเกสร และพืชอาหารผึ้ง
- บันทึกพิกัด GPS (เมื่อผู้ใช้อนุญาต)
- IndexedDB แยกฐานข้อมูล `bee-bio-data-v1`
- Offline cache ผ่าน Service Worker
- แสดงรายการข้อมูลและกรองตามประเภท
- ส่งออกและนำเข้าข้อมูล JSON

## การติดตั้ง
นำไฟล์ทั้งหมดขึ้น Static Hosting ที่รองรับ HTTPS แล้วเปิด URL บนมือถือหรือ Desktop
- iOS: เปิดผ่าน Safari > Share > Add to Home Screen
- Android: เปิดผ่าน Chrome > Install app / Add to Home screen

## ข้อจำกัดของ Alpha
- Local Account เป็นเพียงโปรไฟล์บนอุปกรณ์ ไม่ใช่ระบบยืนยันตัวตนที่ปลอดภัยสำหรับ Production
- ยังไม่มี Backend API, PostgreSQL/PostGIS, Cloud Sync, SSO หรือ QC workflow ที่สมบูรณ์
- ข้อมูล GPS ต้องได้รับอนุญาตจากผู้ใช้ และความแม่นยำขึ้นกับอุปกรณ์
- แนะนำให้ Export JSON สำรองข้อมูลเป็นระยะ

## ก่อนใช้งานจริง
ต้องเพิ่มระบบ Authentication ฝั่ง Server, API validation, role-based access control, audit log, backup/restore, conflict handling และทดสอบความปลอดภัย/อุปกรณ์จริง
