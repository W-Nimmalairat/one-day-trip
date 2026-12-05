-- FIRST INSTALL ONLY: import into a NEW, EMPTY thailand_travel_next database.
-- Contains 77 provinces, 8 categories, 6 DEMO places and 1 DEMO trip.
-- No default admin/password. Run npm run create-admin after import.
-- This file does NOT delete or migrate an existing database.
CREATE DATABASE IF NOT EXISTS thailand_travel_next CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE thailand_travel_next;

CREATE TABLE sessions (
  session_id VARCHAR(128) COLLATE utf8mb4_bin NOT NULL PRIMARY KEY,
  expires INT UNSIGNED NOT NULL,
  data MEDIUMTEXT COLLATE utf8mb4_bin
) ENGINE=InnoDB;

CREATE TABLE users (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(190) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('admin','member') NOT NULL DEFAULT 'member',
  status ENUM('active','suspended') NOT NULL DEFAULT 'active',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE provinces (
  id SMALLINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name_th VARCHAR(100) NOT NULL UNIQUE,
  name_en VARCHAR(100) NOT NULL,
  slug VARCHAR(120) NOT NULL UNIQUE,
  region ENUM('เหนือ','ตะวันออกเฉียงเหนือ','กลาง','ตะวันออก','ตะวันตก','ใต้') NOT NULL,
  hero_image VARCHAR(500),
  description TEXT,
  geometry LONGTEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE categories (
  id SMALLINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name_th VARCHAR(80) NOT NULL UNIQUE,
  name_en VARCHAR(80) NOT NULL,
  icon VARCHAR(30),
  color VARCHAR(10) DEFAULT '#177966'
) ENGINE=InnoDB;

CREATE TABLE places (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  province_id SMALLINT UNSIGNED NOT NULL,
  category_id SMALLINT UNSIGNED NOT NULL,
  name_th VARCHAR(190) NOT NULL,
  name_en VARCHAR(190),
  description TEXT,
  highlights TEXT,
  open_days VARCHAR(120),
  open_time TIME,
  close_time TIME,
  status ENUM('open','closed','temporarily_closed') NOT NULL DEFAULT 'open',
  entry_fee DECIMAL(10,2) NOT NULL DEFAULT 0,
  ticket_note TEXT,
  visit_duration_minutes SMALLINT UNSIGNED DEFAULT 60,
  transportation TEXT,
  accessibility TEXT,
  parking_info TEXT,
  facilities TEXT,
  best_visit_time VARCHAR(190),
  latitude DECIMAL(10,7) NOT NULL,
  longitude DECIMAL(10,7) NOT NULL,
  google_maps_url VARCHAR(500),
  publish_status ENUM('draft','published') NOT NULL DEFAULT 'draft',
  verified_at DATETIME,
  created_by BIGINT UNSIGNED,
  updated_by BIGINT UNSIGNED,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_places_province FOREIGN KEY (province_id) REFERENCES provinces(id),
  CONSTRAINT fk_places_category FOREIGN KEY (category_id) REFERENCES categories(id),
  CONSTRAINT fk_places_creator FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT fk_places_updater FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_places_filter (province_id,category_id,status,publish_status),
  INDEX idx_places_coords (latitude,longitude)
) ENGINE=InnoDB;

CREATE TABLE place_images (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  place_id BIGINT UNSIGNED NOT NULL,
  image_url VARCHAR(500) NOT NULL,
  alt_text VARCHAR(255),
  is_cover BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order SMALLINT UNSIGNED DEFAULT 0,
  FOREIGN KEY (place_id) REFERENCES places(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE favorites (
  user_id BIGINT UNSIGNED NOT NULL,
  place_id BIGINT UNSIGNED NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id,place_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (place_id) REFERENCES places(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE reports (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  place_id BIGINT UNSIGNED NOT NULL,
  report_type ENUM('hours','closure','location','price','duplicate','other') DEFAULT 'other',
  message TEXT NOT NULL,
  status ENUM('pending','reviewing','resolved','rejected') DEFAULT 'pending',
  admin_note TEXT,
  reviewed_by BIGINT UNSIGNED,
  reviewed_at DATETIME,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (place_id) REFERENCES places(id) ON DELETE CASCADE,
  FOREIGN KEY (reviewed_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE one_day_trips (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  province_id SMALLINT UNSIGNED NOT NULL,
  title VARCHAR(190) NOT NULL,
  description TEXT,
  theme VARCHAR(100),
  time_window ENUM('morning','afternoon','full_day') DEFAULT 'full_day',
  start_time TIME DEFAULT '08:00:00',
  estimated_minutes SMALLINT UNSIGNED,
  estimated_budget DECIMAL(10,2),
  travel_mode ENUM('driving','walking','transit','mixed') DEFAULT 'driving',
  publish_status ENUM('draft','published') DEFAULT 'draft',
  created_by BIGINT UNSIGNED,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (province_id) REFERENCES provinces(id),
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE one_day_trip_stops (
  trip_id BIGINT UNSIGNED NOT NULL,
  place_id BIGINT UNSIGNED NOT NULL,
  stop_order SMALLINT UNSIGNED NOT NULL,
  arrival_time TIME,
  stay_minutes SMALLINT UNSIGNED DEFAULT 60,
  note VARCHAR(500),
  PRIMARY KEY (trip_id,stop_order),
  UNIQUE KEY uk_trip_place (trip_id,place_id),
  FOREIGN KEY (trip_id) REFERENCES one_day_trips(id) ON DELETE CASCADE,
  FOREIGN KEY (place_id) REFERENCES places(id) ON DELETE CASCADE
) ENGINE=InnoDB;

INSERT INTO categories (name_th,name_en,icon,color) VALUES
('วัดและศาสนสถาน','Temple','◆','#d39b32'),('ธรรมชาติ','Nature','●','#4e9b69'),('คาเฟ่','Cafe','☕','#9c6b43'),
('ร้านอาหาร','Restaurant','◒','#d85d55'),('พิพิธภัณฑ์','Museum','▣','#526d9f'),('จุดถ่ายรูป','Photo spot','✦','#8a64a8'),
('ประวัติศาสตร์','Historical','▲','#a8663c'),('ตลาดและชุมชน','Market','■','#d07f35');

INSERT INTO provinces (name_th,name_en,slug,region) VALUES
('กรุงเทพมหานคร','Bangkok','bangkok','กลาง'),('กระบี่','Krabi','krabi','ใต้'),('กาญจนบุรี','Kanchanaburi','kanchanaburi','ตะวันตก'),
('กาฬสินธุ์','Kalasin','kalasin','ตะวันออกเฉียงเหนือ'),('กำแพงเพชร','Kamphaeng Phet','kamphaeng-phet','กลาง'),('ขอนแก่น','Khon Kaen','khon-kaen','ตะวันออกเฉียงเหนือ'),
('จันทบุรี','Chanthaburi','chanthaburi','ตะวันออก'),('ฉะเชิงเทรา','Chachoengsao','chachoengsao','ตะวันออก'),('ชลบุรี','Chon Buri','chon-buri','ตะวันออก'),
('ชัยนาท','Chai Nat','chai-nat','กลาง'),('ชัยภูมิ','Chaiyaphum','chaiyaphum','ตะวันออกเฉียงเหนือ'),('ชุมพร','Chumphon','chumphon','ใต้'),
('เชียงราย','Chiang Rai','chiang-rai','เหนือ'),('เชียงใหม่','Chiang Mai','chiang-mai','เหนือ'),('ตรัง','Trang','trang','ใต้'),
('ตราด','Trat','trat','ตะวันออก'),('ตาก','Tak','tak','ตะวันตก'),('นครนายก','Nakhon Nayok','nakhon-nayok','กลาง'),
('นครปฐม','Nakhon Pathom','nakhon-pathom','กลาง'),('นครพนม','Nakhon Phanom','nakhon-phanom','ตะวันออกเฉียงเหนือ'),('นครราชสีมา','Nakhon Ratchasima','nakhon-ratchasima','ตะวันออกเฉียงเหนือ'),
('นครศรีธรรมราช','Nakhon Si Thammarat','nakhon-si-thammarat','ใต้'),('นครสวรรค์','Nakhon Sawan','nakhon-sawan','กลาง'),('นนทบุรี','Nonthaburi','nonthaburi','กลาง'),
('นราธิวาส','Narathiwat','narathiwat','ใต้'),('น่าน','Nan','nan','เหนือ'),('บึงกาฬ','Bueng Kan','bueng-kan','ตะวันออกเฉียงเหนือ'),
('บุรีรัมย์','Buri Ram','buri-ram','ตะวันออกเฉียงเหนือ'),('ปทุมธานี','Pathum Thani','pathum-thani','กลาง'),('ประจวบคีรีขันธ์','Prachuap Khiri Khan','prachuap-khiri-khan','ตะวันตก'),
('ปราจีนบุรี','Prachin Buri','prachin-buri','ตะวันออก'),('ปัตตานี','Pattani','pattani','ใต้'),('พระนครศรีอยุธยา','Phra Nakhon Si Ayutthaya','ayutthaya','กลาง'),
('พะเยา','Phayao','phayao','เหนือ'),('พังงา','Phang Nga','phang-nga','ใต้'),('พัทลุง','Phatthalung','phatthalung','ใต้'),
('พิจิตร','Phichit','phichit','กลาง'),('พิษณุโลก','Phitsanulok','phitsanulok','กลาง'),('เพชรบุรี','Phetchaburi','phetchaburi','ตะวันตก'),
('เพชรบูรณ์','Phetchabun','phetchabun','กลาง'),('แพร่','Phrae','phrae','เหนือ'),('ภูเก็ต','Phuket','phuket','ใต้'),
('มหาสารคาม','Maha Sarakham','maha-sarakham','ตะวันออกเฉียงเหนือ'),('มุกดาหาร','Mukdahan','mukdahan','ตะวันออกเฉียงเหนือ'),('แม่ฮ่องสอน','Mae Hong Son','mae-hong-son','เหนือ'),
('ยโสธร','Yasothon','yasothon','ตะวันออกเฉียงเหนือ'),('ยะลา','Yala','yala','ใต้'),('ร้อยเอ็ด','Roi Et','roi-et','ตะวันออกเฉียงเหนือ'),
('ระนอง','Ranong','ranong','ใต้'),('ระยอง','Rayong','rayong','ตะวันออก'),('ราชบุรี','Ratchaburi','ratchaburi','ตะวันตก'),
('ลพบุรี','Lop Buri','lop-buri','กลาง'),('ลำปาง','Lampang','lampang','เหนือ'),('ลำพูน','Lamphun','lamphun','เหนือ'),
('เลย','Loei','loei','ตะวันออกเฉียงเหนือ'),('ศรีสะเกษ','Si Sa Ket','si-sa-ket','ตะวันออกเฉียงเหนือ'),('สกลนคร','Sakon Nakhon','sakon-nakhon','ตะวันออกเฉียงเหนือ'),
('สงขลา','Songkhla','songkhla','ใต้'),('สตูล','Satun','satun','ใต้'),('สมุทรปราการ','Samut Prakan','samut-prakan','กลาง'),
('สมุทรสงคราม','Samut Songkhram','samut-songkhram','กลาง'),('สมุทรสาคร','Samut Sakhon','samut-sakhon','กลาง'),('สระแก้ว','Sa Kaeo','sa-kaeo','ตะวันออก'),
('สระบุรี','Saraburi','saraburi','กลาง'),('สิงห์บุรี','Sing Buri','sing-buri','กลาง'),('สุโขทัย','Sukhothai','sukhothai','กลาง'),
('สุพรรณบุรี','Suphan Buri','suphan-buri','กลาง'),('สุราษฎร์ธานี','Surat Thani','surat-thani','ใต้'),('สุรินทร์','Surin','surin','ตะวันออกเฉียงเหนือ'),
('หนองคาย','Nong Khai','nong-khai','ตะวันออกเฉียงเหนือ'),('หนองบัวลำภู','Nong Bua Lam Phu','nong-bua-lam-phu','ตะวันออกเฉียงเหนือ'),('อ่างทอง','Ang Thong','ang-thong','กลาง'),
('อำนาจเจริญ','Amnat Charoen','amnat-charoen','ตะวันออกเฉียงเหนือ'),('อุดรธานี','Udon Thani','udon-thani','ตะวันออกเฉียงเหนือ'),('อุตรดิตถ์','Uttaradit','uttaradit','เหนือ'),
('อุทัยธานี','Uthai Thani','uthai-thani','กลาง'),('อุบลราชธานี','Ubon Ratchathani','ubon-ratchathani','ตะวันออกเฉียงเหนือ');

INSERT INTO places (province_id,category_id,name_th,name_en,description,highlights,open_days,open_time,close_time,status,entry_fee,visit_duration_minutes,transportation,parking_info,facilities,best_visit_time,latitude,longitude,google_maps_url,publish_status,verified_at) VALUES
((SELECT id FROM provinces WHERE slug='ayutthaya'),7,'อุทยานประวัติศาสตร์พระนครศรีอยุธยา','Ayutthaya Historical Park','เมืองมรดกโลกที่รวมวัดและโบราณสถานสำคัญ เหมาะกับการเดินชมและปั่นจักรยาน','วัดมหาธาตุ วัดราชบูรณะ และบรรยากาศเมืองเก่า','ทุกวัน','08:00','18:00','open',50,150,'รถยนต์ รถไฟ หรือรถตู้จากกรุงเทพฯ','มีจุดจอดรถรอบพื้นที่','["ห้องน้ำ","ที่จอดรถ","จักรยานเช่า"]','ช่วงเช้าหรือหลัง 16:00 น.',14.3559000,100.5659000,'https://maps.google.com/?q=14.3559,100.5659','published',NOW()),
((SELECT id FROM provinces WHERE slug='ayutthaya'),1,'วัดไชยวัฒนาราม','Wat Chaiwatthanaram','วัดริมแม่น้ำเจ้าพระยาที่โดดเด่นด้วยพระปรางค์และแสงยามเย็น','สถาปัตยกรรมสมัยอยุธยาและจุดชมพระอาทิตย์ตก','ทุกวัน','08:00','18:30','open',10,90,'รถยนต์หรือรถรับจ้างจากเกาะเมือง','มีที่จอดรถ','["ห้องน้ำ","ที่จอดรถ"]','16:00-18:00 น.',14.3435000,100.5418000,'https://maps.google.com/?q=14.3435,100.5418','published',NOW()),
((SELECT id FROM provinces WHERE slug='ayutthaya'),8,'ตลาดน้ำอโยธยา','Ayothaya Floating Market','ตลาดท่องเที่ยวที่รวมอาหาร ของฝาก และกิจกรรมบรรยากาศย้อนยุค','อาหารท้องถิ่นและการแสดง','ทุกวัน','09:00','18:00','open',0,120,'รถยนต์หรือรถรับจ้าง','มีที่จอดรถขนาดใหญ่','["ห้องน้ำ","ที่จอดรถ","ร้านอาหาร"]','10:00-16:00 น.',14.3536000,100.5928000,'https://maps.google.com/?q=14.3536,100.5928','published',NOW()),
((SELECT id FROM provinces WHERE slug='chiang-mai'),1,'วัดพระธาตุดอยสุเทพ','Wat Phra That Doi Suthep','วัดคู่เมืองเชียงใหม่บนดอยสุเทพ มองเห็นทิวทัศน์เมือง','พระธาตุสีทองและจุดชมวิว','ทุกวัน','06:00','20:00','open',30,120,'รถแดง รถยนต์ หรือรถเช่า','มีจุดจอดรถด้านล่าง','["ห้องน้ำ","ที่จอดรถ","รถราง"]','เช้าตรู่หรือเย็น',18.8049000,98.9216000,'https://maps.google.com/?q=18.8049,98.9216','published',NOW()),
((SELECT id FROM provinces WHERE slug='chiang-mai'),3,'คาเฟ่ริมปิงตัวอย่าง','Ping Riverside Cafe','คาเฟ่บรรยากาศสงบริมแม่น้ำปิงสำหรับเริ่มทริปในเมือง','กาแฟและวิวแม่น้ำ','ทุกวัน','08:00','18:00','open',0,75,'รถยนต์หรือรถรับจ้าง','มีที่จอดรถจำกัด','["ห้องน้ำ","Wi-Fi","ที่จอดรถ"]','08:00-11:00 น.',18.7935000,99.0050000,'https://maps.google.com/?q=18.7935,99.0050','published',NOW()),
((SELECT id FROM provinces WHERE slug='bangkok'),1,'วัดอรุณราชวราราม','Wat Arun','วัดสำคัญริมแม่น้ำเจ้าพระยาที่มีพระปรางค์ประดับกระเบื้อง','พระปรางค์และวิวริมแม่น้ำ','ทุกวัน','08:00','18:00','open',100,90,'เรือข้ามฟากหรือรถยนต์','ที่จอดรถมีจำกัด','["ห้องน้ำ","ท่าเรือ"]','08:00-10:00 น. หรือยามเย็น',13.7437000,100.4889000,'https://maps.google.com/?q=13.7437,100.4889','published',NOW());

INSERT INTO place_images (place_id,image_url,alt_text,is_cover) VALUES
((SELECT id FROM places WHERE name_th='อุทยานประวัติศาสตร์พระนครศรีอยุธยา'),'https://images.unsplash.com/photo-1563492065599-3520f775eeed?auto=format&fit=crop&w=1200&q=80','โบราณสถานอยุธยา',1),
((SELECT id FROM places WHERE name_th='วัดไชยวัฒนาราม'),'https://images.unsplash.com/photo-1528181304800-259b08848526?auto=format&fit=crop&w=1200&q=80','วัดไชยวัฒนาราม',1),
((SELECT id FROM places WHERE name_th='วัดพระธาตุดอยสุเทพ'),'https://images.unsplash.com/photo-1598970605070-a38a6ccd3a2d?auto=format&fit=crop&w=1200&q=80','วัดพระธาตุดอยสุเทพ',1),
((SELECT id FROM places WHERE name_th='วัดอรุณราชวราราม'),'https://images.unsplash.com/photo-1523731407965-2430cd12f5e4?auto=format&fit=crop&w=1200&q=80','วัดอรุณ',1);

INSERT INTO one_day_trips (province_id,title,description,theme,time_window,estimated_minutes,estimated_budget,travel_mode,publish_status)
VALUES ((SELECT id FROM provinces WHERE slug='ayutthaya'),'อยุธยาเมืองเก่าในหนึ่งวัน','เริ่มจากโบราณสถาน ต่อด้วยวัดริมแม่น้ำ และปิดท้ายตลาดท้องถิ่น','ประวัติศาสตร์และอาหาร','full_day',480,500,'driving','published');

SET @trip_id=(SELECT id FROM one_day_trips WHERE title='อยุธยาเมืองเก่าในหนึ่งวัน');
INSERT INTO one_day_trip_stops (trip_id,place_id,stop_order,arrival_time,stay_minutes,note) VALUES
(@trip_id,(SELECT id FROM places WHERE name_th='อุทยานประวัติศาสตร์พระนครศรีอยุธยา'),1,'09:00',150,'เริ่มช่วงเช้า อากาศยังไม่ร้อน'),
(@trip_id,(SELECT id FROM places WHERE name_th='วัดไชยวัฒนาราม'),2,'14:30',90,'ชมสถาปัตยกรรมและแสงบ่าย'),
(@trip_id,(SELECT id FROM places WHERE name_th='ตลาดน้ำอโยธยา'),3,'16:30',90,'อาหารและของฝากก่อนกลับ');
