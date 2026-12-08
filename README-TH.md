# BEE BIO-DATA 1.0.1 Beta

PWA ต้นแบบพัฒนาต่อยอดจากแนวทาง BeeSmart Farmer และ Alpha รุ่นก่อน โดยคง IndexedDB เดิม (`bee-bio-data-v1`, object store `records`) เพื่อให้ข้อมูลทดสอบเดิมยังใช้งานต่อได้

## จุดเด่น Beta
- Dashboard ปรับโฉมใหม่ พร้อม Summary Cards, Donut Chart, กราฟรายเดือน และรายการล่าสุด
- Combined Survey Form สำหรับผึ้ง/แมลงผสมเกสร และพืชอาหารผึ้ง
- ค้นหาและกรองข้อมูลสำรวจ
- ลบรายการพร้อมการยืนยัน
- GPS เมื่อผู้ใช้อนุญาตและเปิดผ่าน HTTPS
- ส่งออก/นำเข้า JSON
- PWA Offline Cache พร้อม cache version ใหม่และลบ cache รุ่นเก่า
- Responsive สำหรับ Desktop, Tablet และ Mobile

## ติดตั้ง / อัปเดต GitHub Pages
1. สำรองข้อมูลจาก Alpha ผ่านเมนูจัดการข้อมูล > ส่งออก JSON ก่อน
2. แตก ZIP นี้
3. อัปโหลดไฟล์และโฟลเดอร์ทั้งหมดไปยัง Root ของ Repository `bee-bio-data-ubru`
4. Commit changes ลง `main`
5. เปิด GitHub Pages URL เดิม แล้วกด Ctrl+Shift+R หนึ่งครั้ง
6. หากยังเห็น UI เก่า ให้ปิดแท็บ เปิดใหม่ และรอ Service Worker อัปเดต

## ข้อมูลและข้อจำกัด
- ใช้ฐานข้อมูล IndexedDB ชื่อ `bee-bio-data-v1` และ object store `records` ต่อเนื่องจาก Alpha จึงไม่ควรลบ Site Data ระหว่างอัปเดต
- Local Account เป็นเพียงโปรไฟล์ในอุปกรณ์ ไม่ใช่ Authentication ที่ปลอดภัยสำหรับ Production
- ข้อมูลยังไม่ Sync ไป Server; Cloud Sync, PostgreSQL/PostGIS และ BEE CARE SSO ยังไม่อยู่ใน Beta
- QC ใน Beta ยังเป็นสถานะร่าง/รอพัฒนา workflow ผู้เชี่ยวชาญ
- แนะนำ Export JSON สำรองข้อมูลสม่ำเสมอ

## Beta UI update: Organism preview
- เมื่อเลือกกลุ่มสิ่งมีชีวิตในแบบฟอร์ม ระบบแสดงภาพตัวอย่างและคำอธิบายของกลุ่มนั้นทันที
- ภาพตัวอย่างเป็น SVG ที่บรรจุในแอป จึงแสดงได้แม้ Offline
- ภาพเป็นภาพประกอบเพื่อช่วยจำแนกเบื้องต้น ไม่ใช่ภาพอ้างอิงสำหรับยืนยันชนิดทางอนุกรมวิธาน
