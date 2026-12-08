BEE BIO-DATA 1.5.9 - Dashboard Province/District Filter Fix

วิธีติดตั้ง:
1. สำรองข้อมูลในแอปเป็น JSON ก่อนอัปเดต (แนะนำ)
2. เปิด GitHub repository Eddy-Bee-tech/bee-bio-data-ubru
3. เปิดไฟล์ app.js ที่ root ของ repository
4. Replace file ด้วย app.js ในชุดนี้ แล้ว Commit changes
5. เปิดเว็บไซต์ใหม่และกด Ctrl+F5 หรือ Clear site cache/refresh service worker ตามความเหมาะสม

การแก้ไข:
- Dashboard province dropdown ใช้รายการจังหวัดจาก GeoThai (geo.provinces)
- Dashboard district dropdown ใช้รายการอำเภอจาก GeoThai (geo.districts)
- เมื่อเลือกทุกจังหวัด จะแสดงอำเภอทั้งหมด โดยแสดงชื่อจังหวัดกำกับเพื่อแยกชื่ออำเภอซ้ำ
- กรองข้อมูลโดยใช้ provinceCode/districtCode เป็นหลัก และ fallback เป็นชื่อจังหวัด/อำเภอสำหรับระเบียนเก่า
- ไม่เปลี่ยน IndexedDB schema หรือแก้ไขข้อมูลที่จัดเก็บ

ตรวจสอบ syntax ด้วย node --check แล้ว
ยังไม่ได้ทดสอบบน browser จริงหรือยืนยันการ deploy บน GitHub Pages
