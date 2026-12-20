-- =====================================================================
--  Maison 3D — Perfume House · database_DML.sql (50 fragrances, 10 houses)
--  Sample data to demo every feature. Run AFTER database_DDL.sql:
--      mysql -u root -p maison_store < database_DML.sql
--  All dates are relative to NOW(), so the reports always have recent data.
--
--  Logins (test accounts):
--    Admin     admin@maison.test   / Maison#Admin26
--    Admin     omar.admin@maison.test / Maison#Admin26
--    Customer  salma.nabil@gmail.com / Maison#2026   (every sample customer uses this password)
--
--  The inserts go through the same triggers as the website: every order
--  line takes stock (T10), stock falling under its reorder level places a
--  supplier order automatically (T3), and promo rules are checked (T9).
-- =====================================================================
USE maison_store;
SET NAMES utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- Accounts ------------------------------------------------------------
INSERT INTO account (account_id, email, password_hash, role, first_name, last_name, created_at) VALUES
(1, 'admin@maison.test', '$2a$10$O5qLZgSuP12CyJdhMiFDOuf2GGwO.KRGZdb4AMkw1ArngfizokNCa', 'admin', 'Lina', 'Haddad', NOW() - INTERVAL 576000 MINUTE),
(2, 'omar.admin@maison.test', '$2a$10$O5qLZgSuP12CyJdhMiFDOuf2GGwO.KRGZdb4AMkw1ArngfizokNCa', 'admin', 'Omar', 'Fathy', NOW() - INTERVAL 576000 MINUTE),
(3, 'salma.nabil@gmail.com', '$2a$10$zRZ9r1W5oY1n/Yd2pla18eNyHmN2ykZEyyHZOj/Pd04EK9p7Orzta', 'customer', 'Salma', 'Nabil', NOW() - INTERVAL 309600 MINUTE),
(4, 'youssefkamal95@yahoo.com', '$2a$10$zRZ9r1W5oY1n/Yd2pla18eNyHmN2ykZEyyHZOj/Pd04EK9p7Orzta', 'customer', 'Youssef', 'Kamal', NOW() - INTERVAL 305280 MINUTE),
(5, 'nour_elsayed@gmail.com', '$2a$10$zRZ9r1W5oY1n/Yd2pla18eNyHmN2ykZEyyHZOj/Pd04EK9p7Orzta', 'customer', 'Nour', 'El-Sayed', NOW() - INTERVAL 300960 MINUTE),
(6, 'karim.mostafa@outlook.com', '$2a$10$zRZ9r1W5oY1n/Yd2pla18eNyHmN2ykZEyyHZOj/Pd04EK9p7Orzta', 'customer', 'Karim', 'Mostafa', NOW() - INTERVAL 296640 MINUTE),
(7, 'hanafawzy92@gmail.com', '$2a$10$zRZ9r1W5oY1n/Yd2pla18eNyHmN2ykZEyyHZOj/Pd04EK9p7Orzta', 'customer', 'Hana', 'Fawzy', NOW() - INTERVAL 292320 MINUTE),
(8, 'mariam_adel@hotmail.com', '$2a$10$zRZ9r1W5oY1n/Yd2pla18eNyHmN2ykZEyyHZOj/Pd04EK9p7Orzta', 'customer', 'Mariam', 'Adel', NOW() - INTERVAL 288000 MINUTE),
(9, 'omar.shawky@icloud.com', '$2a$10$zRZ9r1W5oY1n/Yd2pla18eNyHmN2ykZEyyHZOj/Pd04EK9p7Orzta', 'customer', 'Omar', 'Shawky', NOW() - INTERVAL 283680 MINUTE),
(10, 'lailaibrahim89@gmail.com', '$2a$10$zRZ9r1W5oY1n/Yd2pla18eNyHmN2ykZEyyHZOj/Pd04EK9p7Orzta', 'customer', 'Laila', 'Ibrahim', NOW() - INTERVAL 279360 MINUTE),
(11, 'ahmed_tarek@yahoo.com', '$2a$10$zRZ9r1W5oY1n/Yd2pla18eNyHmN2ykZEyyHZOj/Pd04EK9p7Orzta', 'customer', 'Ahmed', 'Tarek', NOW() - INTERVAL 275040 MINUTE),
(12, 'farida.hassan@gmail.com', '$2a$10$zRZ9r1W5oY1n/Yd2pla18eNyHmN2ykZEyyHZOj/Pd04EK9p7Orzta', 'customer', 'Farida', 'Hassan', NOW() - INTERVAL 270720 MINUTE),
(13, 'mostafaragab98@outlook.com', '$2a$10$zRZ9r1W5oY1n/Yd2pla18eNyHmN2ykZEyyHZOj/Pd04EK9p7Orzta', 'customer', 'Mostafa', 'Ragab', NOW() - INTERVAL 266400 MINUTE),
(14, 'yasmin_galal@gmail.com', '$2a$10$zRZ9r1W5oY1n/Yd2pla18eNyHmN2ykZEyyHZOj/Pd04EK9p7Orzta', 'customer', 'Yasmin', 'Galal', NOW() - INTERVAL 262080 MINUTE),
(15, 'ali.samir@hotmail.com', '$2a$10$zRZ9r1W5oY1n/Yd2pla18eNyHmN2ykZEyyHZOj/Pd04EK9p7Orzta', 'customer', 'Ali', 'Samir', NOW() - INTERVAL 257760 MINUTE),
(16, 'ranakhaled95@icloud.com', '$2a$10$zRZ9r1W5oY1n/Yd2pla18eNyHmN2ykZEyyHZOj/Pd04EK9p7Orzta', 'customer', 'Rana', 'Khaled', NOW() - INTERVAL 253440 MINUTE),
(17, 'tamer_lotfy@gmail.com', '$2a$10$zRZ9r1W5oY1n/Yd2pla18eNyHmN2ykZEyyHZOj/Pd04EK9p7Orzta', 'customer', 'Tamer', 'Lotfy', NOW() - INTERVAL 249120 MINUTE),
(18, 'dina.wahba@yahoo.com', '$2a$10$zRZ9r1W5oY1n/Yd2pla18eNyHmN2ykZEyyHZOj/Pd04EK9p7Orzta', 'customer', 'Dina', 'Wahba', NOW() - INTERVAL 244800 MINUTE);

INSERT INTO customer (customer_id, phone, street, city, country) VALUES
(3, '+20 122 994 3064', 'Smouha, 14 Victor Emmanuel St', 'Alexandria', 'Egypt'),
(4, '+20 155 717 7942', '22 Fouad St, Raml Station', 'Alexandria', 'Egypt'),
(5, '+20 123 472 2326', '9 Road 233, Degla', 'Cairo', 'Egypt'),
(6, '+20 129 878 3112', '41 Abbas El Akkad St, Nasr City', 'Cairo', 'Egypt'),
(7, '+20 117 005 6212', '7 Gamal Abdel Nasser Rd, Miami', 'Alexandria', 'Egypt'),
(8, '+20 112 908 1007', '18 El Thawra St, Heliopolis', 'Cairo', 'Egypt'),
(9, '+20 123 786 4189', 'Villa 12, Marina 5', 'El Alamein', 'Egypt'),
(10, '+20 101 470 7597', '3 Saad Zaghloul Sq', 'Alexandria', 'Egypt'),
(11, '+20 151 310 5476', '56 Corniche El Nil, Maadi', 'Cairo', 'Egypt'),
(12, '+20 109 858 6494', '10 El Gaish Rd, Sidi Bishr', 'Alexandria', 'Egypt'),
(13, '+20 106 119 6856', '27 El Horreya Rd', 'Tanta', 'Egypt'),
(14, '+20 123 116 9193', 'Building 4, Hay El Ashgar, October', 'Giza', 'Egypt'),
(15, '+20 116 008 2849', '15 Port Said St', 'Port Said', 'Egypt'),
(16, '+20 112 299 2517', '8 El Nasr St, Sheraton', 'Hurghada', 'Egypt'),
(17, '+20 106 825 6514', '30 Abu Qir St, Cleopatra', 'Alexandria', 'Egypt'),
(18, '+20 108 412 3453', '5 El Bahr St', 'Mansoura', 'Egypt');

-- Suppliers (perfume houses), families, notes ---------------------------
INSERT INTO supplier (supplier_id, name, city, country, contact_name, email, phone, lead_days) VALUES
(1, 'Afnan Perfumes', 'Dubai', 'United Arab Emirates', 'Rashid Al Falasi', 'trade@afnan.test', '+971 4 885 2200', 5),
(2, 'Paco Rabanne', 'Paris', 'France', 'Claire Dubois', 'orders@pacorabanne.test', '+33 1 44 55 62 00', 10),
(3, 'Tom Ford Beauty', 'New York', 'United States', 'Michael Grant', 'wholesale@tomford.test', '+1 212 555 0148', 14),
(4, 'Carolina Herrera', 'Barcelona', 'Spain', 'Lucia Romero', 'pedidos@carolinaherrera.test', '+34 93 222 4000', 9),
(5, 'Jean Paul Gaultier', 'Paris', 'France', 'Julien Marchand', 'export@jpgaultier.test', '+33 1 72 75 83 00', 10),
(6, 'Dior Parfums', 'Paris', 'France', 'Camille Laurent', 'trade@dior.test', '+33 1 40 73 54 00', 8),
(7, 'Chanel Parfums', 'Neuilly-sur-Seine', 'France', 'Hélène Moreau', 'wholesale@chanel.test', '+33 1 46 43 40 00', 12),
(8, 'Yves Saint Laurent Beauté', 'Paris', 'France', 'Antoine Lefèvre', 'orders@ysl.test', '+33 1 44 31 64 00', 9),
(9, 'Giorgio Armani Beauty', 'Milan', 'Italy', 'Marco Bianchi', 'ordini@armanibeauty.test', '+39 02 7231 8000', 8),
(10, 'Versace Fragrances', 'Milan', 'Italy', 'Giulia Ferri', 'export@versace.test', '+39 02 7609 3000', 8);

INSERT INTO scent_family (family_id, name, description) VALUES
(1, 'Floral', 'Built around flowers: rose, jasmine, orange blossom, tuberose.'),
(2, 'Woody', 'Dry, warm woods: cedar, sandalwood, vetiver, oud.'),
(3, 'Amber', 'Warm, spiced and resinous: amber, cinnamon, vanilla, labdanum.'),
(4, 'Fresh', 'Citrus, aquatic, green and aromatic notes that open bright.'),
(5, 'Gourmand', 'Edible accords: vanilla, tobacco, cacao, tonka, pear.'),
(6, 'Chypre', 'Citrus and fruit on top of a mossy, earthy base of oakmoss and patchouli.'),
(7, 'Leather', 'Smoky, supple leather with spices and resins.');

INSERT INTO note (note_id, name) VALUES
(1, 'Apple'),
(2, 'Cinnamon'),
(3, 'Lavender'),
(4, 'Bergamot'),
(5, 'Orange Blossom'),
(6, 'Lily of the Valley'),
(7, 'Vanilla'),
(8, 'Tonka Bean'),
(9, 'Amber'),
(10, 'Patchouli'),
(11, 'Pineapple'),
(12, 'Grapefruit'),
(13, 'Jasmine'),
(14, 'Musk'),
(15, 'Blackcurrant'),
(16, 'Birch'),
(17, 'Oakmoss'),
(18, 'Ambergris'),
(19, 'Mint'),
(20, 'Mandarin'),
(21, 'Rose'),
(22, 'Leather'),
(23, 'Sea Salt'),
(24, 'Bay Leaf'),
(25, 'Lemon'),
(26, 'Vetiver'),
(27, 'Tobacco'),
(28, 'Ginger'),
(29, 'Cacao'),
(30, 'Date'),
(31, 'Cedar'),
(32, 'Cardamom'),
(33, 'Pink Pepper'),
(34, 'Oud'),
(35, 'Sandalwood'),
(36, 'Lime'),
(37, 'Black Pepper'),
(38, 'Sage'),
(39, 'Almond'),
(40, 'Coffee'),
(41, 'Tuberose'),
(42, 'Pear'),
(43, 'Coconut'),
(44, 'Spruce'),
(45, 'Violet'),
(46, 'Pine'),
(47, 'Labdanum'),
(48, 'Raspberry'),
(49, 'Neroli'),
(50, 'Gardenia'),
(51, 'Honey'),
(52, 'Cashmere Wood'),
(53, 'Cherry'),
(54, 'Nutmeg'),
(55, 'Saffron'),
(56, 'Redcurrant'),
(57, 'Lychee'),
(58, 'Blood Orange'),
(59, 'Beeswax'),
(60, 'Benzoin'),
(61, 'Pepper'),
(62, 'Sichuan Pepper'),
(63, 'Geranium'),
(64, 'Ambroxan'),
(65, 'Iris'),
(66, 'Ambrette'),
(67, 'Melon'),
(68, 'Rosewood'),
(69, 'Incense'),
(70, 'Orange'),
(71, 'Aldehydes'),
(72, 'Ylang-Ylang'),
(73, 'Sea Notes'),
(74, 'Quince'),
(75, 'Hyacinth'),
(76, 'Juniper'),
(77, 'Amberwood'),
(78, 'Caraway'),
(79, 'Rosemary'),
(80, 'Peach'),
(81, 'Chestnut'),
(82, 'Smoke'),
(83, 'Freesia'),
(84, 'Star Anise'),
(85, 'Olive Blossom'),
(86, 'Guaiac Wood'),
(87, 'Fig Leaf'),
(88, 'Pomegranate'),
(89, 'Yuzu'),
(90, 'Peony'),
(91, 'Magnolia'),
(92, 'Lotus'),
(93, 'Mahogany'),
(94, 'Clary Sage'),
(95, 'Pepperwood');

-- Products, their notes and their bottle sizes (SKUs) -------------------
INSERT INTO product (product_id, name, supplier_id, family_id, concentration, audience, launch_year, description, accent_hex, is_active, created_at) VALUES
(1, '9PM', 1, 3, 'Eau de Parfum', 'Men', 2020, 'A sweet, spicy evening scent: red apple and cinnamon over a thick vanilla and amber base. Loud, long-lasting and great value.', '#1C1C22', TRUE, NOW() - INTERVAL 374400 MINUTE),
(2, '9PM Rebel', 1, 4, 'Eau de Parfum', 'Unisex', 2023, 'The fruity, brighter sister of 9PM. Juicy pineapple and grapefruit, then a soft vanilla musk.', '#8E1B2C', TRUE, NOW() - INTERVAL 371520 MINUTE),
(3, 'Supremacy Silver', 1, 6, 'Eau de Parfum', 'Men', 2015, 'Smoky pineapple and birch over a mossy base. A fruity chypre that suits the office and the evening.', '#BFC3C8', TRUE, NOW() - INTERVAL 368640 MINUTE),
(4, '1 Million', 2, 3, 'Eau de Toilette', 'Men', 2008, 'The gold-bar bottle. Bright mint and blood mandarin turn into warm cinnamon, leather and amber.', '#D4A93C', TRUE, NOW() - INTERVAL 365760 MINUTE),
(5, 'Invictus', 2, 4, 'Eau de Toilette', 'Men', 2013, 'A fresh, salty aquatic in a trophy-shaped bottle. Sporty grapefruit and sea air on a woody base.', '#BFD3DE', TRUE, NOW() - INTERVAL 362880 MINUTE),
(6, 'Phantom', 2, 4, 'Eau de Toilette', 'Men', 2021, 'Creamy lavender and lemon zest with a touch of vanilla, in a chrome robot bottle.', '#A9ADB4', TRUE, NOW() - INTERVAL 360000 MINUTE),
(7, 'Tobacco Vanille', 3, 5, 'Eau de Parfum', 'Unisex', 2007, 'Pipe tobacco leaf with vanilla, cacao and dried fruit. Rich and warm, made for cold nights.', '#6B3E1E', TRUE, NOW() - INTERVAL 357120 MINUTE),
(8, 'Oud Wood', 3, 2, 'Eau de Parfum', 'Unisex', 2007, 'Smooth, smoky oud softened with sandalwood and cardamom. Quiet, polished and easy to wear.', '#4A3A2E', TRUE, NOW() - INTERVAL 354240 MINUTE),
(9, 'Ombré Leather', 3, 7, 'Eau de Parfum', 'Unisex', 2018, 'Soft black leather and jasmine with a dry, mossy finish. A modern leather for every day.', '#24201E', TRUE, NOW() - INTERVAL 351360 MINUTE),
(10, '212 VIP Men', 4, 4, 'Eau de Toilette', 'Men', 2011, 'Party fresh: lime, ginger and icy mint over a warm leather and amber base.', '#C9CDD2', TRUE, NOW() - INTERVAL 348480 MINUTE),
(11, 'Bad Boy', 4, 2, 'Eau de Toilette', 'Men', 2019, 'Peppery and woody with a cacao-tonka glow. The lightning-bolt bottle.', '#2A2C33', TRUE, NOW() - INTERVAL 345600 MINUTE),
(12, 'Good Girl', 4, 1, 'Eau de Parfum', 'Women', 2016, 'White flowers and roasted almond-coffee over cacao and vanilla, in the stiletto bottle.', '#1F2A5C', TRUE, NOW() - INTERVAL 342720 MINUTE),
(13, 'Ultra Male', 5, 5, 'Eau de Toilette', 'Men', 2015, 'Juicy pear and lavender on a dark, sweet vanilla base. Intense and very long-lasting.', '#22346E', TRUE, NOW() - INTERVAL 339840 MINUTE),
(14, 'Le Male', 5, 3, 'Eau de Toilette', 'Men', 1995, 'The striped sailor torso. Clean lavender and mint over a warm vanilla base. A modern classic.', '#3F8FA3', TRUE, NOW() - INTERVAL 336960 MINUTE),
(15, 'Le Beau', 5, 4, 'Eau de Toilette', 'Men', 2019, 'Bergamot, creamy coconut and tonka. A sunny, beachy woody scent.', '#2E7F7A', TRUE, NOW() - INTERVAL 334080 MINUTE),
(16, 'Turathi Blue', 1, 4, 'Eau de Parfum', 'Men', 2021, 'A bright grapefruit-and-amber freshie in a sculpted blue bottle. Clean, sporty and easy to reach for.', '#2B3A8C', TRUE, NOW() - INTERVAL 331200 MINUTE),
(17, 'Supremacy Noir', 1, 7, 'Eau de Parfum', 'Unisex', 2015, 'Dark pine and soft leather over patchouli. A smoky, green evening scent for anyone.', '#151517', TRUE, NOW() - INTERVAL 328320 MINUTE),
(18, 'Lady Million', 2, 1, 'Eau de Parfum', 'Women', 2010, 'Raspberry and neroli on a warm honey-amber base, in the faceted gold diamond bottle.', '#D9A441', TRUE, NOW() - INTERVAL 325440 MINUTE),
(19, 'Olympéa', 2, 3, 'Eau de Parfum', 'Women', 2015, 'A salty vanilla: creamy and warm with a sea-breeze twist, in the goddess-crowned bottle.', '#E8D3C0', TRUE, NOW() - INTERVAL 322560 MINUTE),
(20, 'Lost Cherry', 3, 5, 'Eau de Parfum', 'Unisex', 2018, 'Black cherry liqueur and bitter almond over roasted tonka. Plush, boozy and very sweet.', '#8C1022', TRUE, NOW() - INTERVAL 319680 MINUTE),
(21, 'Noir Extreme', 3, 3, 'Eau de Parfum', 'Men', 2015, 'Saffron, cardamom and a milky kulfi accord over amber and vanilla. Rich and dessert-like.', '#2B2118', TRUE, NOW() - INTERVAL 316800 MINUTE),
(22, 'Very Good Girl', 4, 1, 'Eau de Parfum', 'Women', 2021, 'The red stiletto. Redcurrant and lychee over a rose heart and soft vanilla.', '#C4161C', TRUE, NOW() - INTERVAL 313920 MINUTE),
(23, 'CH Men', 4, 3, 'Eau de Toilette', 'Men', 2009, 'Saffron and suede with a sugared leather base. Smooth and grown-up.', '#3B2A20', TRUE, NOW() - INTERVAL 311040 MINUTE),
(24, 'Scandal', 5, 1, 'Eau de Parfum', 'Women', 2017, 'Honey and gardenia over patchouli, under the gold legs on the cap.', '#E7A1B0', TRUE, NOW() - INTERVAL 308160 MINUTE),
(25, 'Le Male Elixir', 5, 3, 'Extrait de Parfum', 'Men', 2023, 'Le Male turned up: lavender and mint over honey, tonka and tobacco. Loud and very sweet.', '#B07A3C', TRUE, NOW() - INTERVAL 305280 MINUTE),
(26, 'Sauvage', 6, 4, 'Eau de Toilette', 'Men', 2015, 'Juicy bergamot and peppery ambroxan. The best-selling blue fragrance of the decade.', '#1E2F4F', TRUE, NOW() - INTERVAL 302400 MINUTE),
(27, 'Dior Homme Intense', 6, 2, 'Eau de Parfum', 'Men', 2011, 'Powdery iris and pear over cedar. Velvety, elegant, and best in cool weather.', '#5A4630', TRUE, NOW() - INTERVAL 299520 MINUTE),
(28, 'J''adore', 6, 1, 'Eau de Parfum', 'Women', 1999, 'A golden bouquet of jasmine, rose and tuberose, in the amphora bottle with its gold collar.', '#E2B65A', TRUE, NOW() - INTERVAL 296640 MINUTE),
(29, 'Miss Dior', 6, 1, 'Eau de Parfum', 'Women', 2017, 'A fresh rose with a peppery spark and a soft patchouli trail. The bow-tied bottle.', '#E8A3B5', TRUE, NOW() - INTERVAL 293760 MINUTE),
(30, 'Fahrenheit', 6, 7, 'Eau de Toilette', 'Men', 1988, 'Violet leaf and petrol-tinged leather. A daring classic in the sunset-gradient bottle.', '#B2361C', TRUE, NOW() - INTERVAL 290880 MINUTE),
(31, 'Bleu de Chanel', 7, 2, 'Eau de Toilette', 'Men', 2010, 'Citrus and incense over dry cedar. Polished and easy to wear from the office to the evening.', '#14213A', TRUE, NOW() - INTERVAL 288000 MINUTE),
(32, 'Coco Mademoiselle', 7, 6, 'Eau de Parfum', 'Women', 2001, 'Bright orange and rose over a clean patchouli. A modern chypre that suits everything.', '#F0C9B4', TRUE, NOW() - INTERVAL 285120 MINUTE),
(33, 'Chanel N°5', 7, 1, 'Eau de Parfum', 'Women', 1986, 'The sparkling aldehydic floral, in the most famous bottle there is.', '#E3B23C', TRUE, NOW() - INTERVAL 282240 MINUTE),
(34, 'Allure Homme Sport', 7, 4, 'Eau de Toilette', 'Men', 2004, 'Orange and sea air over creamy tonka and white musk. A clean, sporty classic.', '#C9CCD0', TRUE, NOW() - INTERVAL 279360 MINUTE),
(35, 'Chance Eau Tendre', 7, 1, 'Eau de Toilette', 'Women', 2010, 'Soft quince and grapefruit over hyacinth and musk, in the round pink bottle.', '#F2B9C8', TRUE, NOW() - INTERVAL 276480 MINUTE),
(36, 'Y', 8, 4, 'Eau de Parfum', 'Men', 2018, 'Crisp apple and sage over sweet amberwood. A modern blue fragrance with more bite.', '#1B2433', TRUE, NOW() - INTERVAL 273600 MINUTE),
(37, 'La Nuit de L''Homme', 8, 2, 'Eau de Toilette', 'Men', 2009, 'Cardamom and lavender over cedar. Quiet, seductive and made for date nights.', '#1C1C1E', TRUE, NOW() - INTERVAL 270720 MINUTE),
(38, 'Libre', 8, 3, 'Eau de Parfum', 'Women', 2019, 'Lavender meets orange blossom on a warm vanilla base. The gold YSL logo on the cap.', '#E8D7B0', TRUE, NOW() - INTERVAL 267840 MINUTE),
(39, 'Black Opium', 8, 5, 'Eau de Parfum', 'Women', 2014, 'Black coffee and white flowers over vanilla. The glittering black bottle.', '#2A1622', TRUE, NOW() - INTERVAL 264960 MINUTE),
(40, 'MYSLF', 8, 2, 'Eau de Parfum', 'Men', 2023, 'Orange blossom for men: a clean, floral woody scent with a bright bergamot start.', '#101012', TRUE, NOW() - INTERVAL 262080 MINUTE),
(41, 'Acqua di Giò', 9, 4, 'Eau de Toilette', 'Men', 1996, 'Sea spray, citrus and rosemary. The aquatic that defined the nineties, still everywhere.', '#CFD7D9', TRUE, NOW() - INTERVAL 259200 MINUTE),
(42, 'Stronger With You', 9, 5, 'Eau de Toilette', 'Men', 2017, 'Candied chestnut and sage over smoky vanilla. Cosy, sweet and a crowd favourite.', '#7A2E1F', TRUE, NOW() - INTERVAL 256320 MINUTE),
(43, 'Sì', 9, 6, 'Eau de Parfum', 'Women', 2013, 'Cassis nectar and rose over vanilla and patchouli. A modern chypre that says yes.', '#D9A7A0', TRUE, NOW() - INTERVAL 253440 MINUTE),
(44, 'My Way', 9, 1, 'Eau de Parfum', 'Women', 2020, 'Orange blossom and tuberose over vanilla and white musk, in the refillable blue-capped bottle.', '#E9B6C4', TRUE, NOW() - INTERVAL 250560 MINUTE),
(45, 'Armani Code', 9, 3, 'Eau de Toilette', 'Men', 2004, 'Olive blossom and star anise over tonka and tobacco. A smooth evening classic.', '#1B1E2B', TRUE, NOW() - INTERVAL 247680 MINUTE),
(46, 'Eros', 10, 3, 'Eau de Toilette', 'Men', 2012, 'Mint, green apple and vanilla. Loud, sweet and made for nights out.', '#127A70', TRUE, NOW() - INTERVAL 244800 MINUTE),
(47, 'Dylan Blue', 10, 4, 'Eau de Toilette', 'Men', 2016, 'Bergamot, fig leaf and incense. A clean blue scent in the deep navy bottle.', '#1C2E6B', TRUE, NOW() - INTERVAL 241920 MINUTE),
(48, 'Bright Crystal', 10, 1, 'Eau de Toilette', 'Women', 2006, 'Pomegranate and peony, fresh and fruity, in the faceted crystal-capped bottle.', '#EBB6C3', TRUE, NOW() - INTERVAL 239040 MINUTE),
(49, 'Versace Pour Homme', 10, 4, 'Eau de Toilette', 'Men', 2008, 'Lemon, neroli and sage over soft musk. A light, clean everyday freshie.', '#5FA8D3', TRUE, NOW() - INTERVAL 236160 MINUTE),
(50, 'Eros Flame', 10, 2, 'Eau de Parfum', 'Men', 2018, 'Blood orange, pepper and vanilla. The warmer, spicier red Eros.', '#A3201E', TRUE, NOW() - INTERVAL 233280 MINUTE);

INSERT INTO product_note (product_id, note_id, layer) VALUES
(1, 1, 'top'),
(1, 2, 'top'),
(1, 3, 'top'),
(1, 4, 'top'),
(1, 5, 'heart'),
(1, 6, 'heart'),
(1, 7, 'base'),
(1, 8, 'base'),
(1, 9, 'base'),
(1, 10, 'base'),
(2, 11, 'top'),
(2, 12, 'top'),
(2, 1, 'top'),
(2, 3, 'heart'),
(2, 13, 'heart'),
(2, 7, 'base'),
(2, 9, 'base'),
(2, 14, 'base'),
(3, 4, 'top'),
(3, 15, 'top'),
(3, 11, 'top'),
(3, 16, 'heart'),
(3, 10, 'heart'),
(3, 13, 'heart'),
(3, 14, 'base'),
(3, 17, 'base'),
(3, 18, 'base'),
(3, 7, 'base'),
(4, 12, 'top'),
(4, 19, 'top'),
(4, 20, 'top'),
(4, 21, 'heart'),
(4, 2, 'heart'),
(4, 22, 'base'),
(4, 9, 'base'),
(4, 10, 'base'),
(5, 12, 'top'),
(5, 23, 'top'),
(5, 20, 'top'),
(5, 24, 'heart'),
(5, 13, 'heart'),
(5, 18, 'base'),
(5, 17, 'base'),
(5, 10, 'base'),
(6, 25, 'top'),
(6, 3, 'top'),
(6, 1, 'heart'),
(6, 10, 'heart'),
(6, 7, 'base'),
(6, 26, 'base'),
(7, 27, 'top'),
(7, 28, 'top'),
(7, 7, 'heart'),
(7, 29, 'heart'),
(7, 8, 'heart'),
(7, 30, 'base'),
(7, 31, 'base'),
(8, 32, 'top'),
(8, 33, 'top'),
(8, 34, 'heart'),
(8, 35, 'heart'),
(8, 26, 'heart'),
(8, 8, 'base'),
(8, 7, 'base'),
(8, 9, 'base'),
(9, 32, 'top'),
(9, 22, 'heart'),
(9, 13, 'heart'),
(9, 9, 'base'),
(9, 17, 'base'),
(9, 10, 'base'),
(10, 36, 'top'),
(10, 28, 'top'),
(10, 33, 'top'),
(10, 19, 'heart'),
(10, 22, 'base'),
(10, 9, 'base'),
(11, 37, 'top'),
(11, 4, 'top'),
(11, 38, 'heart'),
(11, 31, 'heart'),
(11, 8, 'base'),
(11, 29, 'base'),
(11, 9, 'base'),
(12, 39, 'top'),
(12, 40, 'top'),
(12, 25, 'top'),
(12, 41, 'heart'),
(12, 13, 'heart'),
(12, 8, 'base'),
(12, 29, 'base'),
(12, 7, 'base'),
(12, 35, 'base'),
(13, 42, 'top'),
(13, 3, 'top'),
(13, 19, 'top'),
(13, 4, 'top'),
(13, 2, 'heart'),
(13, 38, 'heart'),
(13, 7, 'base'),
(13, 9, 'base'),
(13, 10, 'base'),
(13, 31, 'base'),
(14, 3, 'top'),
(14, 19, 'top'),
(14, 32, 'top'),
(14, 4, 'top'),
(14, 2, 'heart'),
(14, 5, 'heart'),
(14, 7, 'base'),
(14, 8, 'base'),
(14, 35, 'base'),
(14, 31, 'base'),
(15, 4, 'top'),
(15, 43, 'heart'),
(15, 8, 'base'),
(15, 35, 'base'),
(16, 12, 'top'),
(16, 4, 'top'),
(16, 25, 'top'),
(16, 9, 'heart'),
(16, 31, 'heart'),
(16, 14, 'base'),
(16, 10, 'base'),
(16, 18, 'base'),
(17, 44, 'top'),
(17, 4, 'top'),
(17, 45, 'top'),
(17, 46, 'heart'),
(17, 22, 'heart'),
(17, 3, 'heart'),
(17, 10, 'base'),
(17, 47, 'base'),
(18, 48, 'top'),
(18, 49, 'top'),
(18, 25, 'top'),
(18, 13, 'heart'),
(18, 50, 'heart'),
(18, 5, 'heart'),
(18, 51, 'base'),
(18, 10, 'base'),
(18, 9, 'base'),
(19, 20, 'top'),
(19, 13, 'top'),
(19, 23, 'heart'),
(19, 7, 'heart'),
(19, 35, 'base'),
(19, 18, 'base'),
(19, 52, 'base'),
(20, 53, 'top'),
(20, 39, 'top'),
(20, 21, 'heart'),
(20, 13, 'heart'),
(20, 8, 'base'),
(20, 35, 'base'),
(20, 26, 'base'),
(21, 32, 'top'),
(21, 54, 'top'),
(21, 55, 'top'),
(21, 20, 'top'),
(21, 21, 'heart'),
(21, 13, 'heart'),
(21, 5, 'heart'),
(21, 7, 'base'),
(21, 9, 'base'),
(21, 35, 'base'),
(22, 56, 'top'),
(22, 57, 'top'),
(22, 21, 'heart'),
(22, 7, 'base'),
(22, 26, 'base'),
(23, 12, 'top'),
(23, 4, 'top'),
(23, 55, 'heart'),
(23, 13, 'heart'),
(23, 22, 'base'),
(23, 7, 'base'),
(23, 9, 'base'),
(24, 20, 'top'),
(24, 58, 'top'),
(24, 51, 'heart'),
(24, 50, 'heart'),
(24, 13, 'heart'),
(24, 10, 'base'),
(24, 59, 'base'),
(25, 3, 'top'),
(25, 19, 'top'),
(25, 7, 'heart'),
(25, 60, 'heart'),
(25, 51, 'base'),
(25, 8, 'base'),
(25, 27, 'base'),
(26, 4, 'top'),
(26, 61, 'top'),
(26, 62, 'heart'),
(26, 3, 'heart'),
(26, 63, 'heart'),
(26, 26, 'heart'),
(26, 64, 'base'),
(26, 31, 'base'),
(26, 47, 'base'),
(27, 3, 'top'),
(27, 65, 'heart'),
(27, 66, 'heart'),
(27, 42, 'heart'),
(27, 31, 'base'),
(27, 26, 'base'),
(28, 42, 'top'),
(28, 67, 'top'),
(28, 4, 'top'),
(28, 13, 'heart'),
(28, 41, 'heart'),
(28, 21, 'heart'),
(28, 7, 'base'),
(28, 14, 'base'),
(28, 31, 'base'),
(29, 20, 'top'),
(29, 33, 'top'),
(29, 21, 'heart'),
(29, 13, 'heart'),
(29, 68, 'base'),
(29, 10, 'base'),
(30, 20, 'top'),
(30, 54, 'top'),
(30, 3, 'top'),
(30, 45, 'heart'),
(30, 31, 'heart'),
(30, 22, 'base'),
(30, 26, 'base'),
(30, 8, 'base'),
(31, 12, 'top'),
(31, 25, 'top'),
(31, 19, 'top'),
(31, 33, 'top'),
(31, 28, 'heart'),
(31, 54, 'heart'),
(31, 13, 'heart'),
(31, 69, 'base'),
(31, 31, 'base'),
(31, 35, 'base'),
(31, 26, 'base'),
(32, 70, 'top'),
(32, 4, 'top'),
(32, 21, 'heart'),
(32, 13, 'heart'),
(32, 10, 'base'),
(32, 7, 'base'),
(32, 26, 'base'),
(32, 14, 'base'),
(33, 71, 'top'),
(33, 49, 'top'),
(33, 4, 'top'),
(33, 72, 'heart'),
(33, 13, 'heart'),
(33, 21, 'heart'),
(33, 65, 'heart'),
(33, 35, 'base'),
(33, 7, 'base'),
(33, 26, 'base'),
(34, 70, 'top'),
(34, 73, 'top'),
(34, 71, 'top'),
(34, 61, 'heart'),
(34, 49, 'heart'),
(34, 7, 'base'),
(34, 8, 'base'),
(34, 14, 'base'),
(35, 74, 'top'),
(35, 12, 'top'),
(35, 75, 'heart'),
(35, 13, 'heart'),
(35, 14, 'base'),
(35, 65, 'base'),
(35, 31, 'base'),
(35, 9, 'base'),
(36, 1, 'top'),
(36, 28, 'top'),
(36, 4, 'top'),
(36, 38, 'heart'),
(36, 76, 'heart'),
(36, 63, 'heart'),
(36, 77, 'base'),
(36, 8, 'base'),
(36, 26, 'base'),
(37, 32, 'top'),
(37, 3, 'heart'),
(37, 31, 'heart'),
(37, 4, 'heart'),
(37, 26, 'base'),
(37, 78, 'base'),
(38, 3, 'top'),
(38, 20, 'top'),
(38, 15, 'top'),
(38, 5, 'heart'),
(38, 13, 'heart'),
(38, 7, 'base'),
(38, 14, 'base'),
(38, 18, 'base'),
(38, 31, 'base'),
(39, 42, 'top'),
(39, 33, 'top'),
(39, 5, 'top'),
(39, 40, 'heart'),
(39, 13, 'heart'),
(39, 7, 'base'),
(39, 10, 'base'),
(39, 31, 'base'),
(40, 4, 'top'),
(40, 5, 'heart'),
(40, 64, 'base'),
(40, 10, 'base'),
(41, 36, 'top'),
(41, 25, 'top'),
(41, 4, 'top'),
(41, 73, 'top'),
(41, 79, 'heart'),
(41, 13, 'heart'),
(41, 80, 'heart'),
(41, 31, 'base'),
(41, 14, 'base'),
(41, 10, 'base'),
(41, 9, 'base'),
(42, 81, 'top'),
(42, 32, 'top'),
(42, 33, 'top'),
(42, 3, 'heart'),
(42, 38, 'heart'),
(42, 7, 'base'),
(42, 82, 'base'),
(43, 15, 'top'),
(43, 21, 'heart'),
(43, 83, 'heart'),
(43, 7, 'base'),
(43, 10, 'base'),
(43, 64, 'base'),
(44, 5, 'top'),
(44, 4, 'top'),
(44, 41, 'heart'),
(44, 13, 'heart'),
(44, 7, 'base'),
(44, 14, 'base'),
(44, 31, 'base'),
(45, 25, 'top'),
(45, 4, 'top'),
(45, 84, 'heart'),
(45, 85, 'heart'),
(45, 86, 'heart'),
(45, 22, 'base'),
(45, 8, 'base'),
(45, 27, 'base'),
(46, 19, 'top'),
(46, 1, 'top'),
(46, 25, 'top'),
(46, 8, 'heart'),
(46, 63, 'heart'),
(46, 64, 'heart'),
(46, 7, 'base'),
(46, 26, 'base'),
(46, 17, 'base'),
(46, 31, 'base'),
(47, 4, 'top'),
(47, 12, 'top'),
(47, 87, 'top'),
(47, 45, 'heart'),
(47, 61, 'heart'),
(47, 10, 'heart'),
(47, 14, 'base'),
(47, 8, 'base'),
(47, 55, 'base'),
(47, 69, 'base'),
(48, 88, 'top'),
(48, 89, 'top'),
(48, 90, 'heart'),
(48, 91, 'heart'),
(48, 92, 'heart'),
(48, 14, 'base'),
(48, 93, 'base'),
(48, 9, 'base'),
(49, 25, 'top'),
(49, 4, 'top'),
(49, 49, 'top'),
(49, 75, 'heart'),
(49, 94, 'heart'),
(49, 31, 'heart'),
(49, 8, 'base'),
(49, 14, 'base'),
(49, 9, 'base'),
(50, 20, 'top'),
(50, 37, 'top'),
(50, 25, 'top'),
(50, 79, 'top'),
(50, 95, 'heart'),
(50, 63, 'heart'),
(50, 21, 'heart'),
(50, 7, 'base'),
(50, 8, 'base'),
(50, 35, 'base'),
(50, 10, 'base');

-- Opening stock (the history below brings it to today's level)
INSERT INTO sku (sku_id, product_id, size_ml, price, stock_qty, reorder_level, reorder_qty) VALUES
(1, 1, 100, 1850.00, 6, 4, 12),
(2, 2, 100, 2000.00, 24, 4, 12),
(3, 3, 100, 1950.00, 15, 4, 12),
(4, 4, 50, 4300.00, 11, 5, 18),
(5, 4, 100, 6650.00, 27, 4, 12),
(6, 4, 200, 9900.00, 26, 4, 12),
(7, 5, 50, 4300.00, 35, 5, 18),
(8, 5, 100, 6650.00, 22, 4, 12),
(9, 5, 200, 9900.00, 11, 4, 12),
(10, 6, 50, 4500.00, 18, 5, 18),
(11, 6, 100, 7000.00, 18, 4, 12),
(12, 6, 150, 9250.00, 30, 4, 12),
(13, 7, 30, 10450.00, 0, 5, 18),
(14, 7, 50, 14500.00, 4, 5, 18),
(15, 7, 100, 22500.00, 17, 4, 12),
(16, 8, 30, 10100.00, 4, 5, 18),
(17, 8, 50, 14000.00, 28, 5, 18),
(18, 8, 100, 21700.00, 5, 4, 12),
(19, 9, 50, 8500.00, 30, 5, 18),
(20, 9, 100, 13200.00, 27, 4, 12),
(21, 10, 50, 4000.00, 13, 5, 18),
(22, 10, 100, 6200.00, 12, 4, 12),
(23, 10, 200, 9200.00, 16, 4, 12),
(24, 11, 50, 4300.00, 10, 5, 18),
(25, 11, 100, 6650.00, 27, 4, 12),
(26, 11, 150, 8800.00, 28, 4, 12),
(27, 12, 30, 3800.00, 4, 5, 18),
(28, 12, 50, 5300.00, 26, 5, 18),
(29, 12, 80, 7400.00, 11, 5, 18),
(30, 13, 40, 4000.00, 15, 5, 18),
(31, 13, 75, 6100.00, 22, 5, 18),
(32, 13, 125, 8700.00, 33, 4, 12),
(33, 14, 75, 5600.00, 0, 5, 18),
(34, 14, 125, 7950.00, 3, 4, 12),
(35, 14, 200, 9900.00, 25, 4, 12),
(36, 15, 75, 5850.00, 0, 5, 18),
(37, 15, 125, 8350.00, 17, 4, 12),
(38, 16, 90, 2050.00, 25, 5, 18),
(39, 17, 100, 2000.00, 17, 4, 12),
(40, 18, 50, 4400.00, 38, 5, 18),
(41, 18, 80, 6150.00, 25, 5, 18),
(42, 19, 50, 4500.00, 15, 5, 18),
(43, 19, 80, 6300.00, 29, 5, 18),
(44, 20, 30, 11150.00, 3, 5, 18),
(45, 20, 50, 15500.00, 30, 5, 18),
(46, 20, 100, 24050.00, 22, 4, 12),
(47, 21, 50, 7500.00, 22, 5, 18),
(48, 21, 100, 11650.00, 27, 4, 12),
(49, 22, 30, 3950.00, 21, 5, 18),
(50, 22, 50, 5500.00, 15, 5, 18),
(51, 22, 80, 7700.00, 19, 5, 18),
(52, 23, 50, 3900.00, 28, 5, 18),
(53, 23, 100, 6050.00, 18, 4, 12),
(54, 24, 30, 3600.00, 28, 5, 18),
(55, 24, 50, 5000.00, 27, 5, 18),
(56, 24, 80, 7000.00, 20, 5, 18),
(57, 25, 75, 7300.00, 17, 5, 18),
(58, 25, 125, 10350.00, 23, 4, 12),
(59, 26, 60, 6000.00, 7, 5, 18),
(60, 26, 100, 8050.00, 14, 4, 12),
(61, 26, 200, 11950.00, 33, 4, 12),
(62, 27, 50, 5600.00, 23, 5, 18),
(63, 27, 100, 8700.00, 27, 4, 12),
(64, 27, 150, 11500.00, 12, 4, 12),
(65, 28, 30, 4200.00, 25, 5, 18),
(66, 28, 50, 5800.00, 22, 5, 18),
(67, 28, 100, 9000.00, 11, 4, 12),
(68, 29, 30, 4050.00, 28, 5, 18),
(69, 29, 50, 5600.00, 26, 5, 18),
(70, 29, 100, 8700.00, 22, 4, 12),
(71, 30, 50, 4600.00, 14, 5, 18),
(72, 30, 100, 7150.00, 25, 4, 12),
(73, 30, 200, 10600.00, 25, 4, 12),
(74, 31, 50, 6400.00, 19, 5, 18),
(75, 31, 100, 9900.00, 23, 4, 12),
(76, 31, 150, 13100.00, 29, 4, 12),
(77, 32, 50, 6800.00, 10, 5, 18),
(78, 32, 100, 10550.00, 18, 4, 12),
(79, 33, 50, 7000.00, 10, 5, 18),
(80, 33, 100, 10850.00, 12, 4, 12),
(81, 34, 50, 5800.00, 18, 5, 18),
(82, 34, 100, 9000.00, 18, 4, 12),
(83, 34, 150, 11900.00, 23, 4, 12),
(84, 35, 50, 6200.00, 17, 5, 18),
(85, 35, 100, 9600.00, 19, 4, 12),
(86, 35, 150, 12700.00, 13, 4, 12),
(87, 36, 60, 6200.00, 25, 5, 18),
(88, 36, 100, 8350.00, 12, 4, 12),
(89, 37, 60, 5750.00, 17, 5, 18),
(90, 37, 100, 7750.00, 26, 4, 12),
(91, 38, 30, 4050.00, 13, 5, 18),
(92, 38, 50, 5600.00, 26, 5, 18),
(93, 38, 90, 8100.00, 27, 5, 18),
(94, 39, 30, 3900.00, 4, 5, 18),
(95, 39, 50, 5400.00, 24, 5, 18),
(96, 39, 90, 7850.00, 24, 5, 18),
(97, 40, 60, 6650.00, 15, 5, 18),
(98, 40, 100, 9000.00, 17, 4, 12),
(99, 41, 50, 4600.00, 32, 5, 18),
(100, 41, 100, 7150.00, 18, 4, 12),
(101, 41, 200, 10600.00, 14, 4, 12),
(102, 42, 50, 4200.00, 17, 5, 18),
(103, 42, 100, 6500.00, 25, 4, 12),
(104, 43, 30, 3750.00, 18, 5, 18),
(105, 43, 50, 5200.00, 13, 5, 18),
(106, 43, 100, 8050.00, 29, 4, 12),
(107, 44, 30, 3800.00, 28, 5, 18),
(108, 44, 50, 5300.00, 30, 5, 18),
(109, 44, 90, 7700.00, 28, 5, 18),
(110, 45, 50, 4500.00, 16, 5, 18),
(111, 45, 75, 5850.00, 15, 5, 18),
(112, 45, 125, 8350.00, 22, 4, 12),
(113, 46, 50, 3900.00, 10, 5, 18),
(114, 46, 100, 6050.00, 12, 4, 12),
(115, 46, 200, 8950.00, 22, 4, 12),
(116, 47, 50, 3900.00, 20, 5, 18),
(117, 47, 100, 6050.00, 12, 4, 12),
(118, 47, 200, 8950.00, 29, 4, 12),
(119, 48, 30, 2600.00, 28, 5, 18),
(120, 48, 50, 3600.00, 17, 5, 18),
(121, 48, 90, 5200.00, 26, 5, 18),
(122, 49, 50, 3400.00, 19, 5, 18),
(123, 49, 100, 5250.00, 13, 4, 12),
(124, 49, 200, 7800.00, 16, 4, 12),
(125, 50, 50, 4300.00, 31, 5, 18),
(126, 50, 100, 6650.00, 10, 4, 12),
(127, 50, 200, 9900.00, 21, 4, 12);

-- Promo codes --------------------------------------------------------
INSERT INTO promo_code (promo_id, code, description, discount_type, discount_value, min_order_total, max_uses, one_per_customer, starts_at, ends_at, is_active, created_by, created_at) VALUES
(1, 'WELCOME10', '10% off a first order at Maison.', 'percent', 10.00, 0.00, NULL, TRUE, NOW() - INTERVAL 302400 MINUTE, NOW() + INTERVAL 216000 MINUTE, TRUE, 1, NOW() - INTERVAL 306720 MINUTE),
(2, 'NILE500', '500 EGP off orders of 4,000 EGP or more.', 'fixed', 500.00, 4000.00, 40, TRUE, NOW() - INTERVAL 144000 MINUTE, NOW() + INTERVAL 36000 MINUTE, TRUE, 1, NOW() - INTERVAL 148320 MINUTE),
(3, 'RAMADAN20', 'Ramadan evenings: 20% off everything.', 'percent', 20.00, 0.00, 50, TRUE, NOW() - INTERVAL 230400 MINUTE, NOW() - INTERVAL 187200 MINUTE, TRUE, 1, NOW() - INTERVAL 234720 MINUTE),
(4, 'FIRSTSPRAY15', 'Launch week for 9PM Rebel: 15% off.', 'percent', 15.00, 0.00, 5, TRUE, NOW() - INTERVAL 86400 MINUTE, NOW() + INTERVAL 43200 MINUTE, TRUE, 1, NOW() - INTERVAL 90720 MINUTE),
(5, 'OUDNIGHTS25', 'Oud nights event, opens soon: 25% off.', 'percent', 25.00, 3000.00, 100, TRUE, NOW() - INTERVAL -17280 MINUTE, NOW() + INTERVAL 57600 MINUTE, TRUE, 1, NOW() - INTERVAL 4320 MINUTE),
(6, 'STAFF30', 'Staff family discount (paused).', 'percent', 30.00, 0.00, NULL, FALSE, NOW() - INTERVAL 288000 MINUTE, NOW() + INTERVAL 288000 MINUTE, TRUE, 1, NOW() - INTERVAL 292320 MINUTE);

-- Past supplier orders: placed, then confirmed (T6 adds the bottles) or cancelled
INSERT INTO supplier_order (supplier_order_id, sku_id, quantity, status, placed_at, placed_by) VALUES (1, 3, 12, 'pending', NOW() - INTERVAL 288000 MINUTE, 1);
UPDATE supplier_order SET status = 'confirmed', resolved_at = NOW() - INTERVAL 280800 MINUTE, resolved_by = 1 WHERE supplier_order_id = 1;
INSERT INTO supplier_order (supplier_order_id, sku_id, quantity, status, placed_at, placed_by) VALUES (2, 9, 12, 'pending', NOW() - INTERVAL 287910 MINUTE, 1);
UPDATE supplier_order SET status = 'confirmed', resolved_at = NOW() - INTERVAL 277830 MINUTE, resolved_by = 1 WHERE supplier_order_id = 2;
INSERT INTO supplier_order (supplier_order_id, sku_id, quantity, status, placed_at, placed_by) VALUES (3, 13, 18, 'pending', NOW() - INTERVAL 287820 MINUTE, 1);
UPDATE supplier_order SET status = 'confirmed', resolved_at = NOW() - INTERVAL 282636 MINUTE, resolved_by = 1 WHERE supplier_order_id = 3;
INSERT INTO supplier_order (supplier_order_id, sku_id, quantity, status, placed_at, placed_by) VALUES (4, 18, 12, 'pending', NOW() - INTERVAL 287730 MINUTE, 1);
UPDATE supplier_order SET status = 'confirmed', resolved_at = NOW() - INTERVAL 280530 MINUTE, resolved_by = 1 WHERE supplier_order_id = 4;
INSERT INTO supplier_order (supplier_order_id, sku_id, quantity, status, placed_at, placed_by) VALUES (5, 21, 18, 'pending', NOW() - INTERVAL 287640 MINUTE, 1);
UPDATE supplier_order SET status = 'confirmed', resolved_at = NOW() - INTERVAL 281880 MINUTE, resolved_by = 1 WHERE supplier_order_id = 5;
INSERT INTO supplier_order (supplier_order_id, sku_id, quantity, status, placed_at, placed_by) VALUES (6, 27, 18, 'pending', NOW() - INTERVAL 287550 MINUTE, 1);
UPDATE supplier_order SET status = 'confirmed', resolved_at = NOW() - INTERVAL 282366 MINUTE, resolved_by = 1 WHERE supplier_order_id = 6;
INSERT INTO supplier_order (supplier_order_id, sku_id, quantity, status, placed_at, placed_by) VALUES (7, 33, 18, 'pending', NOW() - INTERVAL 287460 MINUTE, 1);
UPDATE supplier_order SET status = 'confirmed', resolved_at = NOW() - INTERVAL 280980 MINUTE, resolved_by = 1 WHERE supplier_order_id = 7;
INSERT INTO supplier_order (supplier_order_id, sku_id, quantity, status, placed_at, placed_by) VALUES (8, 36, 18, 'pending', NOW() - INTERVAL 287370 MINUTE, 1);
UPDATE supplier_order SET status = 'confirmed', resolved_at = NOW() - INTERVAL 280890 MINUTE, resolved_by = 1 WHERE supplier_order_id = 8;
INSERT INTO supplier_order (supplier_order_id, sku_id, quantity, status, placed_at, placed_by) VALUES (9, 6, 12, 'pending', NOW() - INTERVAL 282240 MINUTE, 1);
UPDATE supplier_order SET status = 'cancelled', resolved_at = NOW() - INTERVAL 280800 MINUTE, resolved_by = 1 WHERE supplier_order_id = 9;

-- 240 past customer orders (oldest first). Each order line takes stock via T10.
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (1, 3, NOW() - INTERVAL 274382 MINUTE, 1, 960.00, 'Smouha, 14 Victor Emmanuel St', 'Alexandria', 'Egypt', 'Salma Nabil', '4242');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (1, 85, 1, 9600.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (2, 14, NOW() - INTERVAL 273203 MINUTE, 1, 1670.00, 'Building 4, Hay El Ashgar, October', 'Giza', 'Egypt', 'Yasmin Galal', '5100');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (2, 9, 1, 9900.00), (2, 77, 1, 6800.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (3, 5, NOW() - INTERVAL 271068 MINUTE, 1, 2080.00, '9 Road 233, Degla', 'Cairo', 'Egypt', 'Nour El-Sayed', '7613');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (3, 55, 1, 5000.00), (3, 40, 2, 4400.00), (3, 56, 1, 7000.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (4, 14, NOW() - INTERVAL 269867 MINUTE, NULL, 0.00, 'Building 4, Hay El Ashgar, October', 'Giza', 'Egypt', 'Yasmin Galal', '0005');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (4, 90, 2, 7750.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (5, 16, NOW() - INTERVAL 268494 MINUTE, 1, 370.00, '8 El Nasr St, Sheraton', 'Hurghada', 'Egypt', 'Rana Khaled', '5100');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (5, 1, 2, 1850.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (6, 4, NOW() - INTERVAL 267696 MINUTE, 1, 1485.00, '22 Fouad St, Raml Station', 'Alexandria', 'Egypt', 'Youssef Kamal', '0005');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (6, 12, 1, 9250.00), (6, 62, 1, 5600.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (7, 16, NOW() - INTERVAL 265985 MINUTE, NULL, 0.00, '8 El Nasr St, Sheraton', 'Hurghada', 'Egypt', 'Rana Khaled', '4242');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (7, 88, 1, 8350.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (8, 3, NOW() - INTERVAL 265446 MINUTE, NULL, 0.00, 'Smouha, 14 Victor Emmanuel St', 'Alexandria', 'Egypt', 'Salma Nabil', '7613');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (8, 74, 1, 6400.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (9, 7, NOW() - INTERVAL 263206 MINUTE, 1, 585.00, '7 Gamal Abdel Nasser Rd, Miami', 'Alexandria', 'Egypt', 'Hana Fawzy', '4242');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (9, 111, 1, 5850.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (10, 7, NOW() - INTERVAL 262190 MINUTE, NULL, 0.00, '7 Gamal Abdel Nasser Rd, Miami', 'Alexandria', 'Egypt', 'Hana Fawzy', '0005');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (10, 75, 1, 9900.00), (10, 28, 1, 5300.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (11, 11, NOW() - INTERVAL 261421 MINUTE, 1, 1270.00, '56 Corniche El Nil, Maadi', 'Cairo', 'Egypt', 'Ahmed Tarek', '4444');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (11, 32, 1, 8700.00), (11, 21, 1, 4000.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (12, 4, NOW() - INTERVAL 259381 MINUTE, NULL, 0.00, '22 Fouad St, Raml Station', 'Alexandria', 'Egypt', 'Youssef Kamal', '0005');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (12, 30, 1, 4000.00), (12, 39, 1, 2000.00), (12, 37, 1, 8350.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (13, 10, NOW() - INTERVAL 258785 MINUTE, 1, 990.00, '3 Saad Zaghloul Sq', 'Alexandria', 'Egypt', 'Laila Ibrahim', '7613');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (13, 9, 1, 9900.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (14, 5, NOW() - INTERVAL 257476 MINUTE, NULL, 0.00, '9 Road 233, Degla', 'Cairo', 'Egypt', 'Nour El-Sayed', '4444');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (14, 59, 1, 6000.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (15, 10, NOW() - INTERVAL 256280 MINUTE, NULL, 0.00, '3 Saad Zaghloul Sq', 'Alexandria', 'Egypt', 'Laila Ibrahim', '1881');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (15, 28, 1, 5300.00), (15, 17, 1, 14000.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (16, 13, NOW() - INTERVAL 254148 MINUTE, 1, 1195.00, '27 El Horreya Rd', 'Tanta', 'Egypt', 'Mostafa Ragab', '0005');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (16, 61, 1, 11950.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (17, 3, NOW() - INTERVAL 253429 MINUTE, NULL, 0.00, 'Smouha, 14 Victor Emmanuel St', 'Alexandria', 'Egypt', 'Salma Nabil', '4444');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (17, 85, 1, 9600.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (18, 12, NOW() - INTERVAL 252333 MINUTE, 1, 595.00, '10 El Gaish Rd, Sidi Bishr', 'Alexandria', 'Egypt', 'Farida Hassan', '7613');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (18, 116, 1, 3900.00), (18, 38, 1, 2050.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (19, 12, NOW() - INTERVAL 250502 MINUTE, NULL, 0.00, '10 El Gaish Rd, Sidi Bishr', 'Alexandria', 'Egypt', 'Farida Hassan', '7613');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (19, 42, 1, 4500.00), (19, 4, 1, 4300.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (20, 18, NOW() - INTERVAL 249492 MINUTE, 1, 1150.00, '5 El Bahr St', 'Mansoura', 'Egypt', 'Dina Wahba', '4444');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (20, 28, 1, 5300.00), (20, 84, 1, 6200.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (21, 6, NOW() - INTERVAL 247567 MINUTE, 1, 200.00, '41 Abbas El Akkad St, Nasr City', 'Cairo', 'Egypt', 'Karim Mostafa', '0005');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (21, 39, 1, 2000.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (22, 6, NOW() - INTERVAL 247104 MINUTE, NULL, 0.00, '41 Abbas El Akkad St, Nasr City', 'Cairo', 'Egypt', 'Karim Mostafa', '4444');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (22, 7, 2, 4300.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (23, 3, NOW() - INTERVAL 245085 MINUTE, NULL, 0.00, 'Smouha, 14 Victor Emmanuel St', 'Alexandria', 'Egypt', 'Salma Nabil', '4444');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (23, 94, 1, 3900.00), (23, 109, 1, 7700.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (24, 3, NOW() - INTERVAL 244234 MINUTE, NULL, 0.00, 'Smouha, 14 Victor Emmanuel St', 'Alexandria', 'Egypt', 'Salma Nabil', '1881');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (24, 72, 1, 7150.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (25, 4, NOW() - INTERVAL 242824 MINUTE, NULL, 0.00, '22 Fouad St, Raml Station', 'Alexandria', 'Egypt', 'Youssef Kamal', '4444');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (25, 107, 1, 3800.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (26, 17, NOW() - INTERVAL 241916 MINUTE, 1, 1400.00, '30 Abu Qir St, Cleopatra', 'Alexandria', 'Egypt', 'Tamer Lotfy', '0005');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (26, 17, 1, 14000.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (27, 13, NOW() - INTERVAL 240310 MINUTE, NULL, 0.00, '27 El Horreya Rd', 'Tanta', 'Egypt', 'Mostafa Ragab', '0005');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (27, 70, 1, 8700.00), (27, 99, 1, 4600.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (28, 3, NOW() - INTERVAL 239503 MINUTE, NULL, 0.00, 'Smouha, 14 Victor Emmanuel St', 'Alexandria', 'Egypt', 'Salma Nabil', '7613');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (28, 118, 1, 8950.00), (28, 5, 1, 6650.00), (28, 51, 2, 7700.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (29, 12, NOW() - INTERVAL 237269 MINUTE, NULL, 0.00, '10 El Gaish Rd, Sidi Bishr', 'Alexandria', 'Egypt', 'Farida Hassan', '5100');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (29, 103, 2, 6500.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (30, 4, NOW() - INTERVAL 236936 MINUTE, NULL, 0.00, '22 Fouad St, Raml Station', 'Alexandria', 'Egypt', 'Youssef Kamal', '4444');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (30, 7, 1, 4300.00), (30, 52, 1, 3900.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (31, 4, NOW() - INTERVAL 234910 MINUTE, NULL, 0.00, '22 Fouad St, Raml Station', 'Alexandria', 'Egypt', 'Youssef Kamal', '1881');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (31, 95, 1, 5400.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (32, 15, NOW() - INTERVAL 234026 MINUTE, 1, 1165.00, '15 Port Said St', 'Port Said', 'Egypt', 'Ali Samir', '4444');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (32, 48, 1, 11650.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (33, 6, NOW() - INTERVAL 232405 MINUTE, NULL, 0.00, '41 Abbas El Akkad St, Nasr City', 'Cairo', 'Egypt', 'Karim Mostafa', '1881');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (33, 120, 1, 3600.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (34, 6, NOW() - INTERVAL 231199 MINUTE, NULL, 0.00, '41 Abbas El Akkad St, Nasr City', 'Cairo', 'Egypt', 'Karim Mostafa', '4242');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (34, 82, 1, 9000.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (35, 13, NOW() - INTERVAL 230639 MINUTE, NULL, 0.00, '27 El Horreya Rd', 'Tanta', 'Egypt', 'Mostafa Ragab', '7613');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (35, 115, 1, 8950.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (36, 5, NOW() - INTERVAL 229279 MINUTE, 3, 1840.00, '9 Road 233, Degla', 'Cairo', 'Egypt', 'Nour El-Sayed', '4242');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (36, 99, 2, 4600.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (37, 11, NOW() - INTERVAL 228094 MINUTE, 3, 900.00, '56 Corniche El Nil, Maadi', 'Cairo', 'Egypt', 'Ahmed Tarek', '5100');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (37, 10, 1, 4500.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (38, 5, NOW() - INTERVAL 226116 MINUTE, NULL, 0.00, '9 Road 233, Degla', 'Cairo', 'Egypt', 'Nour El-Sayed', '7613');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (38, 122, 1, 3400.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (39, 8, NOW() - INTERVAL 225388 MINUTE, 1, 430.00, '18 El Thawra St, Heliopolis', 'Cairo', 'Egypt', 'Mariam Adel', '0005');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (39, 24, 1, 4300.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (40, 3, NOW() - INTERVAL 223426 MINUTE, 3, 1980.00, 'Smouha, 14 Victor Emmanuel St', 'Alexandria', 'Egypt', 'Salma Nabil', '1881');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (40, 6, 1, 9900.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (41, 6, NOW() - INTERVAL 222888 MINUTE, 3, 2940.00, '41 Abbas El Akkad St, Nasr City', 'Cairo', 'Egypt', 'Karim Mostafa', '4444');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (41, 59, 1, 6000.00), (41, 70, 1, 8700.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (42, 7, NOW() - INTERVAL 221474 MINUTE, 3, 2530.00, '7 Gamal Abdel Nasser Rd, Miami', 'Alexandria', 'Egypt', 'Hana Fawzy', '4444');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (42, 7, 1, 4300.00), (42, 37, 1, 8350.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (43, 6, NOW() - INTERVAL 220057 MINUTE, NULL, 0.00, '41 Abbas El Akkad St, Nasr City', 'Cairo', 'Egypt', 'Karim Mostafa', '7613');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (43, 109, 1, 7700.00), (43, 122, 1, 3400.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (44, 16, NOW() - INTERVAL 218780 MINUTE, 3, 1100.00, '8 El Nasr St, Sheraton', 'Hurghada', 'Egypt', 'Rana Khaled', '5100');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (44, 50, 1, 5500.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (45, 6, NOW() - INTERVAL 216963 MINUTE, NULL, 0.00, '41 Abbas El Akkad St, Nasr City', 'Cairo', 'Egypt', 'Karim Mostafa', '5100');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (45, 24, 1, 4300.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (46, 6, NOW() - INTERVAL 216080 MINUTE, NULL, 0.00, '41 Abbas El Akkad St, Nasr City', 'Cairo', 'Egypt', 'Karim Mostafa', '4444');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (46, 108, 1, 5300.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (47, 9, NOW() - INTERVAL 214975 MINUTE, 1, 1005.00, 'Villa 12, Marina 5', 'El Alamein', 'Egypt', 'Omar Shawky', '4444');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (47, 117, 1, 6050.00), (47, 21, 1, 4000.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (48, 7, NOW() - INTERVAL 213662 MINUTE, NULL, 0.00, '7 Gamal Abdel Nasser Rd, Miami', 'Alexandria', 'Egypt', 'Hana Fawzy', '7613');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (48, 108, 1, 5300.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (49, 10, NOW() - INTERVAL 212433 MINUTE, 3, 3400.00, '3 Saad Zaghloul Sq', 'Alexandria', 'Egypt', 'Laila Ibrahim', '0005');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (49, 76, 1, 13100.00), (49, 113, 1, 3900.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (50, 8, NOW() - INTERVAL 210714 MINUTE, 3, 4380.00, '18 El Thawra St, Heliopolis', 'Cairo', 'Egypt', 'Mariam Adel', '7613');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (50, 44, 1, 11150.00), (50, 120, 1, 3600.00), (50, 72, 1, 7150.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (51, 4, NOW() - INTERVAL 209587 MINUTE, NULL, 0.00, '22 Fouad St, Raml Station', 'Alexandria', 'Egypt', 'Youssef Kamal', '4444');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (51, 32, 1, 8700.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (52, 8, NOW() - INTERVAL 207884 MINUTE, NULL, 0.00, '18 El Thawra St, Heliopolis', 'Cairo', 'Egypt', 'Mariam Adel', '7613');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (52, 63, 1, 8700.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (53, 4, NOW() - INTERVAL 206721 MINUTE, NULL, 0.00, '22 Fouad St, Raml Station', 'Alexandria', 'Egypt', 'Youssef Kamal', '7613');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (53, 77, 2, 6800.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (54, 8, NOW() - INTERVAL 206452 MINUTE, NULL, 0.00, '18 El Thawra St, Heliopolis', 'Cairo', 'Egypt', 'Mariam Adel', '1881');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (54, 55, 1, 5000.00), (54, 27, 1, 3800.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (55, 8, NOW() - INTERVAL 204255 MINUTE, NULL, 0.00, '18 El Thawra St, Heliopolis', 'Cairo', 'Egypt', 'Mariam Adel', '4444');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (55, 119, 1, 2600.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (56, 10, NOW() - INTERVAL 203148 MINUTE, NULL, 0.00, '3 Saad Zaghloul Sq', 'Alexandria', 'Egypt', 'Laila Ibrahim', '7613');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (56, 81, 1, 5800.00), (56, 7, 1, 4300.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (57, 13, NOW() - INTERVAL 202601 MINUTE, 3, 2000.00, '27 El Horreya Rd', 'Tanta', 'Egypt', 'Mostafa Ragab', '0005');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (57, 87, 1, 6200.00), (57, 107, 1, 3800.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (58, 5, NOW() - INTERVAL 200596 MINUTE, NULL, 0.00, '9 Road 233, Degla', 'Cairo', 'Egypt', 'Nour El-Sayed', '4242');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (58, 49, 2, 3950.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (59, 10, NOW() - INTERVAL 199843 MINUTE, NULL, 0.00, '3 Saad Zaghloul Sq', 'Alexandria', 'Egypt', 'Laila Ibrahim', '5100');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (59, 87, 1, 6200.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (60, 11, NOW() - INTERVAL 198606 MINUTE, NULL, 0.00, '56 Corniche El Nil, Maadi', 'Cairo', 'Egypt', 'Ahmed Tarek', '5100');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (60, 75, 1, 9900.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (61, 12, NOW() - INTERVAL 197165 MINUTE, 3, 1330.00, '10 El Gaish Rd, Sidi Bishr', 'Alexandria', 'Egypt', 'Farida Hassan', '7613');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (61, 97, 1, 6650.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (62, 9, NOW() - INTERVAL 195394 MINUTE, 3, 920.00, 'Villa 12, Marina 5', 'El Alamein', 'Egypt', 'Omar Shawky', '1881');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (62, 71, 1, 4600.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (63, 13, NOW() - INTERVAL 194328 MINUTE, NULL, 0.00, '27 El Horreya Rd', 'Tanta', 'Egypt', 'Mostafa Ragab', '1881');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (63, 81, 1, 5800.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (64, 7, NOW() - INTERVAL 193639 MINUTE, NULL, 0.00, '7 Gamal Abdel Nasser Rd, Miami', 'Alexandria', 'Egypt', 'Hana Fawzy', '7613');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (64, 27, 2, 3800.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (65, 11, NOW() - INTERVAL 191955 MINUTE, NULL, 0.00, '56 Corniche El Nil, Maadi', 'Cairo', 'Egypt', 'Ahmed Tarek', '0005');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (65, 1, 2, 1850.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (66, 11, NOW() - INTERVAL 190458 MINUTE, NULL, 0.00, '56 Corniche El Nil, Maadi', 'Cairo', 'Egypt', 'Ahmed Tarek', '7613');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (66, 121, 1, 5200.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (67, 16, NOW() - INTERVAL 189727 MINUTE, NULL, 0.00, '8 El Nasr St, Sheraton', 'Hurghada', 'Egypt', 'Rana Khaled', '7613');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (67, 108, 2, 5300.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (68, 4, NOW() - INTERVAL 188849 MINUTE, 3, 4360.00, '22 Fouad St, Raml Station', 'Alexandria', 'Egypt', 'Youssef Kamal', '0005');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (68, 92, 2, 5600.00), (68, 101, 1, 10600.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (69, 3, NOW() - INTERVAL 187319 MINUTE, NULL, 0.00, 'Smouha, 14 Victor Emmanuel St', 'Alexandria', 'Egypt', 'Salma Nabil', '7613');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (69, 123, 2, 5250.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (70, 11, NOW() - INTERVAL 185357 MINUTE, NULL, 0.00, '56 Corniche El Nil, Maadi', 'Cairo', 'Egypt', 'Ahmed Tarek', '5100');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (70, 114, 2, 6050.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (71, 13, NOW() - INTERVAL 184776 MINUTE, NULL, 0.00, '27 El Horreya Rd', 'Tanta', 'Egypt', 'Mostafa Ragab', '1881');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (71, 112, 1, 8350.00), (71, 81, 1, 5800.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (72, 8, NOW() - INTERVAL 183581 MINUTE, NULL, 0.00, '18 El Thawra St, Heliopolis', 'Cairo', 'Egypt', 'Mariam Adel', '1881');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (72, 105, 1, 5200.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (73, 8, NOW() - INTERVAL 182378 MINUTE, NULL, 0.00, '18 El Thawra St, Heliopolis', 'Cairo', 'Egypt', 'Mariam Adel', '1881');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (73, 92, 1, 5600.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (74, 9, NOW() - INTERVAL 181317 MINUTE, NULL, 0.00, 'Villa 12, Marina 5', 'El Alamein', 'Egypt', 'Omar Shawky', '1881');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (74, 17, 1, 14000.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (75, 11, NOW() - INTERVAL 179460 MINUTE, NULL, 0.00, '56 Corniche El Nil, Maadi', 'Cairo', 'Egypt', 'Ahmed Tarek', '4444');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (75, 100, 1, 7150.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (76, 17, NOW() - INTERVAL 178884 MINUTE, NULL, 0.00, '30 Abu Qir St, Cleopatra', 'Alexandria', 'Egypt', 'Tamer Lotfy', '7613');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (76, 28, 1, 5300.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (77, 17, NOW() - INTERVAL 177226 MINUTE, NULL, 0.00, '30 Abu Qir St, Cleopatra', 'Alexandria', 'Egypt', 'Tamer Lotfy', '0005');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (77, 33, 1, 5600.00), (77, 78, 1, 10550.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (78, 4, NOW() - INTERVAL 176457 MINUTE, NULL, 0.00, '22 Fouad St, Raml Station', 'Alexandria', 'Egypt', 'Youssef Kamal', '7613');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (78, 9, 1, 9900.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (79, 7, NOW() - INTERVAL 174663 MINUTE, NULL, 0.00, '7 Gamal Abdel Nasser Rd, Miami', 'Alexandria', 'Egypt', 'Hana Fawzy', '0005');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (79, 74, 2, 6400.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (80, 4, NOW() - INTERVAL 173729 MINUTE, NULL, 0.00, '22 Fouad St, Raml Station', 'Alexandria', 'Egypt', 'Youssef Kamal', '4444');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (80, 118, 1, 8950.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (81, 6, NOW() - INTERVAL 171892 MINUTE, NULL, 0.00, '41 Abbas El Akkad St, Nasr City', 'Cairo', 'Egypt', 'Karim Mostafa', '4242');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (81, 56, 1, 7000.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (82, 3, NOW() - INTERVAL 171261 MINUTE, NULL, 0.00, 'Smouha, 14 Victor Emmanuel St', 'Alexandria', 'Egypt', 'Salma Nabil', '0005');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (82, 93, 2, 8100.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (83, 6, NOW() - INTERVAL 169508 MINUTE, NULL, 0.00, '41 Abbas El Akkad St, Nasr City', 'Cairo', 'Egypt', 'Karim Mostafa', '5100');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (83, 121, 2, 5200.00), (83, 59, 2, 6000.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (84, 17, NOW() - INTERVAL 168129 MINUTE, NULL, 0.00, '30 Abu Qir St, Cleopatra', 'Alexandria', 'Egypt', 'Tamer Lotfy', '7613');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (84, 45, 2, 15500.00), (84, 28, 1, 5300.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (85, 13, NOW() - INTERVAL 166892 MINUTE, NULL, 0.00, '27 El Horreya Rd', 'Tanta', 'Egypt', 'Mostafa Ragab', '4444');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (85, 125, 2, 4300.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (86, 14, NOW() - INTERVAL 165971 MINUTE, NULL, 0.00, 'Building 4, Hay El Ashgar, October', 'Giza', 'Egypt', 'Yasmin Galal', '4242');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (86, 63, 2, 8700.00), (86, 123, 1, 5250.00), (86, 78, 1, 10550.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (87, 7, NOW() - INTERVAL 165038 MINUTE, NULL, 0.00, '7 Gamal Abdel Nasser Rd, Miami', 'Alexandria', 'Egypt', 'Hana Fawzy', '5100');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (87, 47, 1, 7500.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (88, 10, NOW() - INTERVAL 163332 MINUTE, NULL, 0.00, '3 Saad Zaghloul Sq', 'Alexandria', 'Egypt', 'Laila Ibrahim', '7613');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (88, 62, 1, 5600.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (89, 15, NOW() - INTERVAL 162956 MINUTE, NULL, 0.00, '15 Port Said St', 'Port Said', 'Egypt', 'Ali Samir', '7613');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (89, 63, 1, 8700.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (90, 3, NOW() - INTERVAL 161313 MINUTE, NULL, 0.00, 'Smouha, 14 Victor Emmanuel St', 'Alexandria', 'Egypt', 'Salma Nabil', '5100');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (90, 71, 1, 4600.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (91, 13, NOW() - INTERVAL 159593 MINUTE, NULL, 0.00, '27 El Horreya Rd', 'Tanta', 'Egypt', 'Mostafa Ragab', '0005');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (91, 75, 1, 9900.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (92, 3, NOW() - INTERVAL 158795 MINUTE, NULL, 0.00, 'Smouha, 14 Victor Emmanuel St', 'Alexandria', 'Egypt', 'Salma Nabil', '0005');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (92, 32, 1, 8700.00), (92, 17, 1, 14000.00), (92, 53, 1, 6050.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (93, 6, NOW() - INTERVAL 157479 MINUTE, NULL, 0.00, '41 Abbas El Akkad St, Nasr City', 'Cairo', 'Egypt', 'Karim Mostafa', '1881');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (93, 91, 1, 4050.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (94, 11, NOW() - INTERVAL 155839 MINUTE, NULL, 0.00, '56 Corniche El Nil, Maadi', 'Cairo', 'Egypt', 'Ahmed Tarek', '7613');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (94, 124, 1, 7800.00), (94, 31, 1, 6100.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (95, 5, NOW() - INTERVAL 154852 MINUTE, NULL, 0.00, '9 Road 233, Degla', 'Cairo', 'Egypt', 'Nour El-Sayed', '0005');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (95, 89, 1, 5750.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (96, 5, NOW() - INTERVAL 153559 MINUTE, NULL, 0.00, '9 Road 233, Degla', 'Cairo', 'Egypt', 'Nour El-Sayed', '4242');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (96, 1, 1, 1850.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (97, 3, NOW() - INTERVAL 152661 MINUTE, NULL, 0.00, 'Smouha, 14 Victor Emmanuel St', 'Alexandria', 'Egypt', 'Salma Nabil', '7613');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (97, 125, 1, 4300.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (98, 9, NOW() - INTERVAL 151096 MINUTE, 6, 2850.00, 'Villa 12, Marina 5', 'El Alamein', 'Egypt', 'Omar Shawky', '0005');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (98, 113, 1, 3900.00), (98, 62, 1, 5600.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (99, 11, NOW() - INTERVAL 150195 MINUTE, NULL, 0.00, '56 Corniche El Nil, Maadi', 'Cairo', 'Egypt', 'Ahmed Tarek', '5100');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (99, 114, 1, 6050.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (100, 5, NOW() - INTERVAL 148899 MINUTE, NULL, 0.00, '9 Road 233, Degla', 'Cairo', 'Egypt', 'Nour El-Sayed', '1881');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (100, 52, 1, 3900.00), (100, 92, 1, 5600.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (101, 4, NOW() - INTERVAL 147797 MINUTE, NULL, 0.00, '22 Fouad St, Raml Station', 'Alexandria', 'Egypt', 'Youssef Kamal', '4444');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (101, 11, 1, 7000.00), (101, 41, 1, 6150.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (102, 16, NOW() - INTERVAL 146026 MINUTE, NULL, 0.00, '8 El Nasr St, Sheraton', 'Hurghada', 'Egypt', 'Rana Khaled', '5100');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (102, 7, 1, 4300.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (103, 4, NOW() - INTERVAL 144812 MINUTE, NULL, 0.00, '22 Fouad St, Raml Station', 'Alexandria', 'Egypt', 'Youssef Kamal', '1881');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (103, 104, 1, 3750.00), (103, 75, 1, 9900.00), (103, 19, 2, 8500.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (104, 16, NOW() - INTERVAL 144372 MINUTE, NULL, 0.00, '8 El Nasr St, Sheraton', 'Hurghada', 'Egypt', 'Rana Khaled', '4242');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (104, 29, 1, 7400.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (105, 4, NOW() - INTERVAL 143377 MINUTE, 2, 500.00, '22 Fouad St, Raml Station', 'Alexandria', 'Egypt', 'Youssef Kamal', '7613');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (105, 32, 1, 8700.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (106, 4, NOW() - INTERVAL 142199 MINUTE, NULL, 0.00, '22 Fouad St, Raml Station', 'Alexandria', 'Egypt', 'Youssef Kamal', '5100');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (106, 104, 2, 3750.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (107, 10, NOW() - INTERVAL 140805 MINUTE, NULL, 0.00, '3 Saad Zaghloul Sq', 'Alexandria', 'Egypt', 'Laila Ibrahim', '0005');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (107, 21, 1, 4000.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (108, 6, NOW() - INTERVAL 139021 MINUTE, NULL, 0.00, '41 Abbas El Akkad St, Nasr City', 'Cairo', 'Egypt', 'Karim Mostafa', '4242');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (108, 30, 1, 4000.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (109, 5, NOW() - INTERVAL 138341 MINUTE, 2, 500.00, '9 Road 233, Degla', 'Cairo', 'Egypt', 'Nour El-Sayed', '4242');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (109, 4, 1, 4300.00), (109, 14, 2, 14500.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (110, 3, NOW() - INTERVAL 136520 MINUTE, 2, 500.00, 'Smouha, 14 Victor Emmanuel St', 'Alexandria', 'Egypt', 'Salma Nabil', '7613');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (110, 91, 2, 4050.00), (110, 47, 1, 7500.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (111, 8, NOW() - INTERVAL 135813 MINUTE, NULL, 0.00, '18 El Thawra St, Heliopolis', 'Cairo', 'Egypt', 'Mariam Adel', '4242');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (111, 35, 1, 9900.00), (111, 55, 1, 5000.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (112, 5, NOW() - INTERVAL 134037 MINUTE, NULL, 0.00, '9 Road 233, Degla', 'Cairo', 'Egypt', 'Nour El-Sayed', '1881');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (112, 28, 1, 5300.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (113, 14, NOW() - INTERVAL 133027 MINUTE, 2, 500.00, 'Building 4, Hay El Ashgar, October', 'Giza', 'Egypt', 'Yasmin Galal', '0005');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (113, 4, 1, 4300.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (114, 3, NOW() - INTERVAL 132558 MINUTE, NULL, 0.00, 'Smouha, 14 Victor Emmanuel St', 'Alexandria', 'Egypt', 'Salma Nabil', '1881');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (114, 113, 2, 3900.00), (114, 65, 1, 4200.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (115, 15, NOW() - INTERVAL 131456 MINUTE, NULL, 0.00, '15 Port Said St', 'Port Said', 'Egypt', 'Ali Samir', '4444');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (115, 77, 1, 6800.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (116, 13, NOW() - INTERVAL 130145 MINUTE, 2, 500.00, '27 El Horreya Rd', 'Tanta', 'Egypt', 'Mostafa Ragab', '1881');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (116, 19, 1, 8500.00), (116, 45, 1, 15500.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (117, 8, NOW() - INTERVAL 128987 MINUTE, NULL, 0.00, '18 El Thawra St, Heliopolis', 'Cairo', 'Egypt', 'Mariam Adel', '0005');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (117, 125, 1, 4300.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (118, 4, NOW() - INTERVAL 127506 MINUTE, NULL, 0.00, '22 Fouad St, Raml Station', 'Alexandria', 'Egypt', 'Youssef Kamal', '5100');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (118, 15, 1, 22500.00), (118, 92, 1, 5600.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (119, 13, NOW() - INTERVAL 126084 MINUTE, NULL, 0.00, '27 El Horreya Rd', 'Tanta', 'Egypt', 'Mostafa Ragab', '1881');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (119, 113, 1, 3900.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (120, 3, NOW() - INTERVAL 124597 MINUTE, NULL, 0.00, 'Smouha, 14 Victor Emmanuel St', 'Alexandria', 'Egypt', 'Salma Nabil', '7613');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (120, 68, 1, 4050.00), (120, 23, 1, 9200.00), (120, 44, 2, 11150.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (121, 12, NOW() - INTERVAL 123629 MINUTE, 2, 500.00, '10 El Gaish Rd, Sidi Bishr', 'Alexandria', 'Egypt', 'Farida Hassan', '1881');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (121, 26, 1, 8800.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (122, 9, NOW() - INTERVAL 122157 MINUTE, NULL, 0.00, 'Villa 12, Marina 5', 'El Alamein', 'Egypt', 'Omar Shawky', '4444');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (122, 2, 1, 2000.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (123, 3, NOW() - INTERVAL 121900 MINUTE, NULL, 0.00, 'Smouha, 14 Victor Emmanuel St', 'Alexandria', 'Egypt', 'Salma Nabil', '0005');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (123, 93, 1, 8100.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (124, 6, NOW() - INTERVAL 120848 MINUTE, 2, 500.00, '41 Abbas El Akkad St, Nasr City', 'Cairo', 'Egypt', 'Karim Mostafa', '5100');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (124, 63, 2, 8700.00), (124, 55, 1, 5000.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (125, 3, NOW() - INTERVAL 118588 MINUTE, NULL, 0.00, 'Smouha, 14 Victor Emmanuel St', 'Alexandria', 'Egypt', 'Salma Nabil', '7613');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (125, 104, 1, 3750.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (126, 3, NOW() - INTERVAL 118165 MINUTE, NULL, 0.00, 'Smouha, 14 Victor Emmanuel St', 'Alexandria', 'Egypt', 'Salma Nabil', '1881');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (126, 94, 1, 3900.00), (126, 29, 1, 7400.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (127, 7, NOW() - INTERVAL 116860 MINUTE, NULL, 0.00, '7 Gamal Abdel Nasser Rd, Miami', 'Alexandria', 'Egypt', 'Hana Fawzy', '5100');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (127, 62, 1, 5600.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (128, 12, NOW() - INTERVAL 116206 MINUTE, NULL, 0.00, '10 El Gaish Rd, Sidi Bishr', 'Alexandria', 'Egypt', 'Farida Hassan', '4444');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (128, 61, 1, 11950.00), (128, 40, 1, 4400.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (129, 7, NOW() - INTERVAL 114034 MINUTE, NULL, 0.00, '7 Gamal Abdel Nasser Rd, Miami', 'Alexandria', 'Egypt', 'Hana Fawzy', '7613');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (129, 113, 1, 3900.00), (129, 53, 1, 6050.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (130, 7, NOW() - INTERVAL 112886 MINUTE, 2, 500.00, '7 Gamal Abdel Nasser Rd, Miami', 'Alexandria', 'Egypt', 'Hana Fawzy', '0005');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (130, 5, 1, 6650.00), (130, 28, 1, 5300.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (131, 8, NOW() - INTERVAL 111630 MINUTE, NULL, 0.00, '18 El Thawra St, Heliopolis', 'Cairo', 'Egypt', 'Mariam Adel', '4242');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (131, 100, 1, 7150.00), (131, 60, 1, 8050.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (132, 15, NOW() - INTERVAL 111342 MINUTE, NULL, 0.00, '15 Port Said St', 'Port Said', 'Egypt', 'Ali Samir', '7613');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (132, 115, 1, 8950.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (133, 5, NOW() - INTERVAL 110209 MINUTE, NULL, 0.00, '9 Road 233, Degla', 'Cairo', 'Egypt', 'Nour El-Sayed', '1881');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (133, 14, 1, 14500.00), (133, 116, 1, 3900.00), (133, 77, 1, 6800.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (134, 5, NOW() - INTERVAL 108546 MINUTE, NULL, 0.00, '9 Road 233, Degla', 'Cairo', 'Egypt', 'Nour El-Sayed', '5100');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (134, 4, 1, 4300.00), (134, 24, 1, 4300.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (135, 3, NOW() - INTERVAL 107018 MINUTE, NULL, 0.00, 'Smouha, 14 Victor Emmanuel St', 'Alexandria', 'Egypt', 'Salma Nabil', '0005');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (135, 70, 1, 8700.00), (135, 27, 2, 3800.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (136, 4, NOW() - INTERVAL 106351 MINUTE, NULL, 0.00, '22 Fouad St, Raml Station', 'Alexandria', 'Egypt', 'Youssef Kamal', '0005');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (136, 92, 2, 5600.00), (136, 27, 1, 3800.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (137, 5, NOW() - INTERVAL 105150 MINUTE, NULL, 0.00, '9 Road 233, Degla', 'Cairo', 'Egypt', 'Nour El-Sayed', '4242');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (137, 55, 1, 5000.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (138, 5, NOW() - INTERVAL 104359 MINUTE, NULL, 0.00, '9 Road 233, Degla', 'Cairo', 'Egypt', 'Nour El-Sayed', '5100');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (138, 8, 1, 6650.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (139, 3, NOW() - INTERVAL 103266 MINUTE, NULL, 0.00, 'Smouha, 14 Victor Emmanuel St', 'Alexandria', 'Egypt', 'Salma Nabil', '4444');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (139, 62, 1, 5600.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (140, 7, NOW() - INTERVAL 101598 MINUTE, NULL, 0.00, '7 Gamal Abdel Nasser Rd, Miami', 'Alexandria', 'Egypt', 'Hana Fawzy', '5100');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (140, 109, 1, 7700.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (141, 6, NOW() - INTERVAL 100750 MINUTE, NULL, 0.00, '41 Abbas El Akkad St, Nasr City', 'Cairo', 'Egypt', 'Karim Mostafa', '7613');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (141, 49, 1, 3950.00), (141, 65, 1, 4200.00), (141, 8, 1, 6650.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (142, 5, NOW() - INTERVAL 98892 MINUTE, NULL, 0.00, '9 Road 233, Degla', 'Cairo', 'Egypt', 'Nour El-Sayed', '4242');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (142, 27, 1, 3800.00), (142, 17, 1, 14000.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (143, 10, NOW() - INTERVAL 97895 MINUTE, 2, 500.00, '3 Saad Zaghloul Sq', 'Alexandria', 'Egypt', 'Laila Ibrahim', '5100');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (143, 50, 2, 5500.00), (143, 9, 1, 9900.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (144, 3, NOW() - INTERVAL 97231 MINUTE, NULL, 0.00, 'Smouha, 14 Victor Emmanuel St', 'Alexandria', 'Egypt', 'Salma Nabil', '5100');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (144, 107, 1, 3800.00), (144, 68, 1, 4050.00), (144, 88, 1, 8350.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (145, 15, NOW() - INTERVAL 95438 MINUTE, 2, 500.00, '15 Port Said St', 'Port Said', 'Egypt', 'Ali Samir', '7613');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (145, 16, 1, 10100.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (146, 12, NOW() - INTERVAL 95369 MINUTE, NULL, 0.00, '10 El Gaish Rd, Sidi Bishr', 'Alexandria', 'Egypt', 'Farida Hassan', '4444');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (146, 8, 1, 6650.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (147, 3, NOW() - INTERVAL 93517 MINUTE, NULL, 0.00, 'Smouha, 14 Victor Emmanuel St', 'Alexandria', 'Egypt', 'Salma Nabil', '1881');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (147, 3, 1, 1950.00), (147, 21, 2, 4000.00), (147, 80, 1, 10850.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (148, 4, NOW() - INTERVAL 92660 MINUTE, NULL, 0.00, '22 Fouad St, Raml Station', 'Alexandria', 'Egypt', 'Youssef Kamal', '4444');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (148, 4, 1, 4300.00), (148, 102, 1, 4200.00), (148, 65, 1, 4200.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (149, 15, NOW() - INTERVAL 91219 MINUTE, NULL, 0.00, '15 Port Said St', 'Port Said', 'Egypt', 'Ali Samir', '4444');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (149, 96, 2, 7850.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (150, 6, NOW() - INTERVAL 89896 MINUTE, NULL, 0.00, '41 Abbas El Akkad St, Nasr City', 'Cairo', 'Egypt', 'Karim Mostafa', '4242');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (150, 21, 1, 4000.00), (150, 99, 1, 4600.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (151, 7, NOW() - INTERVAL 88914 MINUTE, NULL, 0.00, '7 Gamal Abdel Nasser Rd, Miami', 'Alexandria', 'Egypt', 'Hana Fawzy', '5100');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (151, 7, 1, 4300.00), (151, 71, 1, 4600.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (152, 14, NOW() - INTERVAL 88371 MINUTE, NULL, 0.00, 'Building 4, Hay El Ashgar, October', 'Giza', 'Egypt', 'Yasmin Galal', '4444');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (152, 13, 1, 10450.00), (152, 61, 1, 11950.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (153, 18, NOW() - INTERVAL 86701 MINUTE, NULL, 0.00, '5 El Bahr St', 'Mansoura', 'Egypt', 'Dina Wahba', '4242');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (153, 66, 2, 5800.00), (153, 101, 1, 10600.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (154, 5, NOW() - INTERVAL 85400 MINUTE, NULL, 0.00, '9 Road 233, Degla', 'Cairo', 'Egypt', 'Nour El-Sayed', '7613');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (154, 110, 1, 4500.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (155, 4, NOW() - INTERVAL 85155 MINUTE, 4, 1387.50, '22 Fouad St, Raml Station', 'Alexandria', 'Egypt', 'Youssef Kamal', '1881');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (155, 12, 1, 9250.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (156, 9, NOW() - INTERVAL 84018 MINUTE, 4, 1792.50, 'Villa 12, Marina 5', 'El Alamein', 'Egypt', 'Omar Shawky', '4444');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (156, 61, 1, 11950.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (157, 7, NOW() - INTERVAL 82669 MINUTE, NULL, 0.00, '7 Gamal Abdel Nasser Rd, Miami', 'Alexandria', 'Egypt', 'Hana Fawzy', '1881');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (157, 42, 1, 4500.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (158, 5, NOW() - INTERVAL 81827 MINUTE, 4, 1747.50, '9 Road 233, Degla', 'Cairo', 'Egypt', 'Nour El-Sayed', '1881');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (158, 92, 1, 5600.00), (158, 117, 1, 6050.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (159, 10, NOW() - INTERVAL 79618 MINUTE, NULL, 0.00, '3 Saad Zaghloul Sq', 'Alexandria', 'Egypt', 'Laila Ibrahim', '0005');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (159, 92, 1, 5600.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (160, 11, NOW() - INTERVAL 78927 MINUTE, 2, 500.00, '56 Corniche El Nil, Maadi', 'Cairo', 'Egypt', 'Ahmed Tarek', '1881');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (160, 16, 1, 10100.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (161, 15, NOW() - INTERVAL 77867 MINUTE, NULL, 0.00, '15 Port Said St', 'Port Said', 'Egypt', 'Ali Samir', '0005');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (161, 40, 1, 4400.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (162, 12, NOW() - INTERVAL 77311 MINUTE, 4, 645.00, '10 El Gaish Rd, Sidi Bishr', 'Alexandria', 'Egypt', 'Farida Hassan', '0005');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (162, 4, 1, 4300.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (163, 8, NOW() - INTERVAL 75226 MINUTE, NULL, 0.00, '18 El Thawra St, Heliopolis', 'Cairo', 'Egypt', 'Mariam Adel', '1881');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (163, 55, 1, 5000.00), (163, 93, 1, 8100.00), (163, 105, 2, 5200.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (164, 16, NOW() - INTERVAL 74182 MINUTE, 4, 4365.00, '8 El Nasr St, Sheraton', 'Hurghada', 'Egypt', 'Rana Khaled', '7613');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (164, 77, 2, 6800.00), (164, 45, 1, 15500.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (165, 6, NOW() - INTERVAL 73036 MINUTE, NULL, 0.00, '41 Abbas El Akkad St, Nasr City', 'Cairo', 'Egypt', 'Karim Mostafa', '1881');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (165, 92, 1, 5600.00), (165, 58, 1, 10350.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (166, 8, NOW() - INTERVAL 72765 MINUTE, NULL, 0.00, '18 El Thawra St, Heliopolis', 'Cairo', 'Egypt', 'Mariam Adel', '4242');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (166, 92, 1, 5600.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (167, 4, NOW() - INTERVAL 71771 MINUTE, NULL, 0.00, '22 Fouad St, Raml Station', 'Alexandria', 'Egypt', 'Youssef Kamal', '5100');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (167, 45, 1, 15500.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (168, 6, NOW() - INTERVAL 70607 MINUTE, NULL, 0.00, '41 Abbas El Akkad St, Nasr City', 'Cairo', 'Egypt', 'Karim Mostafa', '4444');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (168, 93, 1, 8100.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (169, 5, NOW() - INTERVAL 69563 MINUTE, NULL, 0.00, '9 Road 233, Degla', 'Cairo', 'Egypt', 'Nour El-Sayed', '4444');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (169, 122, 1, 3400.00), (169, 48, 1, 11650.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (170, 12, NOW() - INTERVAL 67821 MINUTE, NULL, 0.00, '10 El Gaish Rd, Sidi Bishr', 'Alexandria', 'Egypt', 'Farida Hassan', '0005');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (170, 104, 1, 3750.00), (170, 66, 1, 5800.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (171, 8, NOW() - INTERVAL 66641 MINUTE, NULL, 0.00, '18 El Thawra St, Heliopolis', 'Cairo', 'Egypt', 'Mariam Adel', '4242');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (171, 96, 1, 7850.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (172, 6, NOW() - INTERVAL 65801 MINUTE, NULL, 0.00, '41 Abbas El Akkad St, Nasr City', 'Cairo', 'Egypt', 'Karim Mostafa', '1881');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (172, 32, 1, 8700.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (173, 3, NOW() - INTERVAL 64315 MINUTE, NULL, 0.00, 'Smouha, 14 Victor Emmanuel St', 'Alexandria', 'Egypt', 'Salma Nabil', '1881');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (173, 96, 2, 7850.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (174, 6, NOW() - INTERVAL 63273 MINUTE, NULL, 0.00, '41 Abbas El Akkad St, Nasr City', 'Cairo', 'Egypt', 'Karim Mostafa', '5100');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (174, 61, 1, 11950.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (175, 4, NOW() - INTERVAL 63033 MINUTE, NULL, 0.00, '22 Fouad St, Raml Station', 'Alexandria', 'Egypt', 'Youssef Kamal', '0005');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (175, 77, 1, 6800.00), (175, 17, 1, 14000.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (176, 18, NOW() - INTERVAL 61693 MINUTE, 2, 500.00, '5 El Bahr St', 'Mansoura', 'Egypt', 'Dina Wahba', '7613');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (176, 45, 2, 15500.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (177, 4, NOW() - INTERVAL 60420 MINUTE, NULL, 0.00, '22 Fouad St, Raml Station', 'Alexandria', 'Egypt', 'Youssef Kamal', '4242');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (177, 72, 1, 7150.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (178, 3, NOW() - INTERVAL 58773 MINUTE, NULL, 0.00, 'Smouha, 14 Victor Emmanuel St', 'Alexandria', 'Egypt', 'Salma Nabil', '1881');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (178, 40, 2, 4400.00), (178, 21, 1, 4000.00), (178, 53, 2, 6050.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (179, 18, NOW() - INTERVAL 58554 MINUTE, NULL, 0.00, '5 El Bahr St', 'Mansoura', 'Egypt', 'Dina Wahba', '4444');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (179, 93, 1, 8100.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (180, 13, NOW() - INTERVAL 57197 MINUTE, NULL, 0.00, '27 El Horreya Rd', 'Tanta', 'Egypt', 'Mostafa Ragab', '4444');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (180, 74, 1, 6400.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (181, 9, NOW() - INTERVAL 56165 MINUTE, 6, 1860.00, 'Villa 12, Marina 5', 'El Alamein', 'Egypt', 'Omar Shawky', '4242');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (181, 84, 1, 6200.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (182, 4, NOW() - INTERVAL 55253 MINUTE, NULL, 0.00, '22 Fouad St, Raml Station', 'Alexandria', 'Egypt', 'Youssef Kamal', '7613');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (182, 37, 1, 8350.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (183, 8, NOW() - INTERVAL 54513 MINUTE, 2, 500.00, '18 El Thawra St, Heliopolis', 'Cairo', 'Egypt', 'Mariam Adel', '0005');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (183, 50, 1, 5500.00), (183, 32, 1, 8700.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (184, 7, NOW() - INTERVAL 53402 MINUTE, NULL, 0.00, '7 Gamal Abdel Nasser Rd, Miami', 'Alexandria', 'Egypt', 'Hana Fawzy', '5100');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (184, 93, 1, 8100.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (185, 6, NOW() - INTERVAL 51488 MINUTE, NULL, 0.00, '41 Abbas El Akkad St, Nasr City', 'Cairo', 'Egypt', 'Karim Mostafa', '0005');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (185, 87, 1, 6200.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (186, 14, NOW() - INTERVAL 51379 MINUTE, NULL, 0.00, 'Building 4, Hay El Ashgar, October', 'Giza', 'Egypt', 'Yasmin Galal', '4444');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (186, 24, 2, 4300.00), (186, 101, 1, 10600.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (187, 8, NOW() - INTERVAL 49578 MINUTE, NULL, 0.00, '18 El Thawra St, Heliopolis', 'Cairo', 'Egypt', 'Mariam Adel', '4242');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (187, 12, 2, 9250.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (188, 3, NOW() - INTERVAL 49136 MINUTE, NULL, 0.00, 'Smouha, 14 Victor Emmanuel St', 'Alexandria', 'Egypt', 'Salma Nabil', '4444');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (188, 120, 1, 3600.00), (188, 2, 1, 2000.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (189, 9, NOW() - INTERVAL 48121 MINUTE, 6, 2250.00, 'Villa 12, Marina 5', 'El Alamein', 'Egypt', 'Omar Shawky', '4444');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (189, 47, 1, 7500.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (190, 7, NOW() - INTERVAL 47070 MINUTE, NULL, 0.00, '7 Gamal Abdel Nasser Rd, Miami', 'Alexandria', 'Egypt', 'Hana Fawzy', '7613');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (190, 103, 1, 6500.00), (190, 40, 1, 4400.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (191, 6, NOW() - INTERVAL 45186 MINUTE, NULL, 0.00, '41 Abbas El Akkad St, Nasr City', 'Cairo', 'Egypt', 'Karim Mostafa', '1881');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (191, 120, 2, 3600.00), (191, 24, 1, 4300.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (192, 11, NOW() - INTERVAL 44259 MINUTE, NULL, 0.00, '56 Corniche El Nil, Maadi', 'Cairo', 'Egypt', 'Ahmed Tarek', '0005');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (192, 42, 1, 4500.00), (192, 74, 1, 6400.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (193, 8, NOW() - INTERVAL 43060 MINUTE, NULL, 0.00, '18 El Thawra St, Heliopolis', 'Cairo', 'Egypt', 'Mariam Adel', '0005');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (193, 94, 1, 3900.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (194, 5, NOW() - INTERVAL 42668 MINUTE, NULL, 0.00, '9 Road 233, Degla', 'Cairo', 'Egypt', 'Nour El-Sayed', '0005');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (194, 18, 1, 21700.00), (194, 14, 1, 14500.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (195, 9, NOW() - INTERVAL 41854 MINUTE, NULL, 0.00, 'Villa 12, Marina 5', 'El Alamein', 'Egypt', 'Omar Shawky', '4242');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (195, 12, 1, 9250.00), (195, 101, 1, 10600.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (196, 11, NOW() - INTERVAL 40259 MINUTE, NULL, 0.00, '56 Corniche El Nil, Maadi', 'Cairo', 'Egypt', 'Ahmed Tarek', '5100');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (196, 48, 1, 11650.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (197, 4, NOW() - INTERVAL 39950 MINUTE, NULL, 0.00, '22 Fouad St, Raml Station', 'Alexandria', 'Egypt', 'Youssef Kamal', '7613');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (197, 108, 2, 5300.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (198, 6, NOW() - INTERVAL 38254 MINUTE, NULL, 0.00, '41 Abbas El Akkad St, Nasr City', 'Cairo', 'Egypt', 'Karim Mostafa', '4444');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (198, 87, 1, 6200.00), (198, 20, 1, 13200.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (199, 5, NOW() - INTERVAL 37547 MINUTE, NULL, 0.00, '9 Road 233, Degla', 'Cairo', 'Egypt', 'Nour El-Sayed', '1881');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (199, 106, 1, 8050.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (200, 6, NOW() - INTERVAL 36933 MINUTE, NULL, 0.00, '41 Abbas El Akkad St, Nasr City', 'Cairo', 'Egypt', 'Karim Mostafa', '7613');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (200, 4, 1, 4300.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (201, 3, NOW() - INTERVAL 35263 MINUTE, NULL, 0.00, 'Smouha, 14 Victor Emmanuel St', 'Alexandria', 'Egypt', 'Salma Nabil', '5100');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (201, 92, 1, 5600.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (202, 6, NOW() - INTERVAL 34572 MINUTE, NULL, 0.00, '41 Abbas El Akkad St, Nasr City', 'Cairo', 'Egypt', 'Karim Mostafa', '7613');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (202, 49, 1, 3950.00), (202, 96, 1, 7850.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (203, 18, NOW() - INTERVAL 33669 MINUTE, NULL, 0.00, '5 El Bahr St', 'Mansoura', 'Egypt', 'Dina Wahba', '7613');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (203, 107, 1, 3800.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (204, 6, NOW() - INTERVAL 32251 MINUTE, NULL, 0.00, '41 Abbas El Akkad St, Nasr City', 'Cairo', 'Egypt', 'Karim Mostafa', '4444');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (204, 54, 1, 3600.00), (204, 41, 2, 6150.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (205, 11, NOW() - INTERVAL 31283 MINUTE, NULL, 0.00, '56 Corniche El Nil, Maadi', 'Cairo', 'Egypt', 'Ahmed Tarek', '0005');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (205, 102, 1, 4200.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (206, 9, NOW() - INTERVAL 30109 MINUTE, 2, 500.00, 'Villa 12, Marina 5', 'El Alamein', 'Egypt', 'Omar Shawky', '5100');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (206, 61, 1, 11950.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (207, 12, NOW() - INTERVAL 29540 MINUTE, NULL, 0.00, '10 El Gaish Rd, Sidi Bishr', 'Alexandria', 'Egypt', 'Farida Hassan', '4444');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (207, 43, 1, 6300.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (208, 6, NOW() - INTERVAL 28172 MINUTE, NULL, 0.00, '41 Abbas El Akkad St, Nasr City', 'Cairo', 'Egypt', 'Karim Mostafa', '5100');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (208, 26, 1, 8800.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (209, 4, NOW() - INTERVAL 27967 MINUTE, NULL, 0.00, '22 Fouad St, Raml Station', 'Alexandria', 'Egypt', 'Youssef Kamal', '0005');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (209, 4, 1, 4300.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (210, 3, NOW() - INTERVAL 26185 MINUTE, NULL, 0.00, 'Smouha, 14 Victor Emmanuel St', 'Alexandria', 'Egypt', 'Salma Nabil', '0005');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (210, 103, 1, 6500.00), (210, 84, 1, 6200.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (211, 8, NOW() - INTERVAL 25566 MINUTE, NULL, 0.00, '18 El Thawra St, Heliopolis', 'Cairo', 'Egypt', 'Mariam Adel', '0005');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (211, 7, 1, 4300.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (212, 6, NOW() - INTERVAL 24782 MINUTE, NULL, 0.00, '41 Abbas El Akkad St, Nasr City', 'Cairo', 'Egypt', 'Karim Mostafa', '1881');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (212, 80, 2, 10850.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (213, 12, NOW() - INTERVAL 23874 MINUTE, NULL, 0.00, '10 El Gaish Rd, Sidi Bishr', 'Alexandria', 'Egypt', 'Farida Hassan', '7613');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (213, 30, 2, 4000.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (214, 12, NOW() - INTERVAL 23009 MINUTE, NULL, 0.00, '10 El Gaish Rd, Sidi Bishr', 'Alexandria', 'Egypt', 'Farida Hassan', '1881');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (214, 61, 1, 11950.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (215, 12, NOW() - INTERVAL 21922 MINUTE, NULL, 0.00, '10 El Gaish Rd, Sidi Bishr', 'Alexandria', 'Egypt', 'Farida Hassan', '5100');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (215, 122, 1, 3400.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (216, 6, NOW() - INTERVAL 21005 MINUTE, NULL, 0.00, '41 Abbas El Akkad St, Nasr City', 'Cairo', 'Egypt', 'Karim Mostafa', '0005');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (216, 39, 1, 2000.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (217, 4, NOW() - INTERVAL 20119 MINUTE, NULL, 0.00, '22 Fouad St, Raml Station', 'Alexandria', 'Egypt', 'Youssef Kamal', '5100');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (217, 6, 1, 9900.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (218, 17, NOW() - INTERVAL 19225 MINUTE, NULL, 0.00, '30 Abu Qir St, Cleopatra', 'Alexandria', 'Egypt', 'Tamer Lotfy', '5100');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (218, 40, 1, 4400.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (219, 9, NOW() - INTERVAL 18228 MINUTE, 6, 1995.00, 'Villa 12, Marina 5', 'El Alamein', 'Egypt', 'Omar Shawky', '0005');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (219, 97, 1, 6650.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (220, 5, NOW() - INTERVAL 17671 MINUTE, NULL, 0.00, '9 Road 233, Degla', 'Cairo', 'Egypt', 'Nour El-Sayed', '4444');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (220, 76, 1, 13100.00), (220, 55, 2, 5000.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (221, 7, NOW() - INTERVAL 15955 MINUTE, NULL, 0.00, '7 Gamal Abdel Nasser Rd, Miami', 'Alexandria', 'Egypt', 'Hana Fawzy', '7613');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (221, 49, 2, 3950.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (222, 10, NOW() - INTERVAL 14849 MINUTE, NULL, 0.00, '3 Saad Zaghloul Sq', 'Alexandria', 'Egypt', 'Laila Ibrahim', '4444');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (222, 75, 1, 9900.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (223, 9, NOW() - INTERVAL 14589 MINUTE, NULL, 0.00, 'Villa 12, Marina 5', 'El Alamein', 'Egypt', 'Omar Shawky', '0005');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (223, 93, 1, 8100.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (224, 18, NOW() - INTERVAL 13366 MINUTE, NULL, 0.00, '5 El Bahr St', 'Mansoura', 'Egypt', 'Dina Wahba', '1881');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (224, 89, 1, 5750.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (225, 3, NOW() - INTERVAL 13023 MINUTE, NULL, 0.00, 'Smouha, 14 Victor Emmanuel St', 'Alexandria', 'Egypt', 'Salma Nabil', '5100');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (225, 81, 2, 5800.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (226, 5, NOW() - INTERVAL 12290 MINUTE, NULL, 0.00, '9 Road 233, Degla', 'Cairo', 'Egypt', 'Nour El-Sayed', '4444');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (226, 9, 1, 9900.00), (226, 76, 1, 13100.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (227, 7, NOW() - INTERVAL 10670 MINUTE, NULL, 0.00, '7 Gamal Abdel Nasser Rd, Miami', 'Alexandria', 'Egypt', 'Hana Fawzy', '4444');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (227, 71, 1, 4600.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (228, 4, NOW() - INTERVAL 9635 MINUTE, NULL, 0.00, '22 Fouad St, Raml Station', 'Alexandria', 'Egypt', 'Youssef Kamal', '0005');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (228, 74, 1, 6400.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (229, 9, NOW() - INTERVAL 9625 MINUTE, 6, 1290.00, 'Villa 12, Marina 5', 'El Alamein', 'Egypt', 'Omar Shawky', '5100');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (229, 7, 1, 4300.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (230, 4, NOW() - INTERVAL 8476 MINUTE, NULL, 0.00, '22 Fouad St, Raml Station', 'Alexandria', 'Egypt', 'Youssef Kamal', '1881');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (230, 115, 1, 8950.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (231, 3, NOW() - INTERVAL 7750 MINUTE, NULL, 0.00, 'Smouha, 14 Victor Emmanuel St', 'Alexandria', 'Egypt', 'Salma Nabil', '0005');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (231, 108, 2, 5300.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (232, 4, NOW() - INTERVAL 6949 MINUTE, NULL, 0.00, '22 Fouad St, Raml Station', 'Alexandria', 'Egypt', 'Youssef Kamal', '4444');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (232, 31, 1, 6100.00), (232, 40, 2, 4400.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (233, 17, NOW() - INTERVAL 6147 MINUTE, 2, 500.00, '30 Abu Qir St, Cleopatra', 'Alexandria', 'Egypt', 'Tamer Lotfy', '7613');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (233, 79, 1, 7000.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (234, 11, NOW() - INTERVAL 5396 MINUTE, NULL, 0.00, '56 Corniche El Nil, Maadi', 'Cairo', 'Egypt', 'Ahmed Tarek', '0005');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (234, 125, 1, 4300.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (235, 13, NOW() - INTERVAL 4985 MINUTE, NULL, 0.00, '27 El Horreya Rd', 'Tanta', 'Egypt', 'Mostafa Ragab', '7613');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (235, 109, 1, 7700.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (236, 5, NOW() - INTERVAL 4081 MINUTE, NULL, 0.00, '9 Road 233, Degla', 'Cairo', 'Egypt', 'Nour El-Sayed', '0005');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (236, 51, 2, 7700.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (237, 3, NOW() - INTERVAL 528 MINUTE, NULL, 0.00, 'Smouha, 14 Victor Emmanuel St', 'Alexandria', 'Egypt', 'Salma Nabil', '7613');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (237, 76, 1, 13100.00), (237, 34, 1, 7950.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (238, 12, NOW() - INTERVAL 83 MINUTE, NULL, 0.00, '10 El Gaish Rd, Sidi Bishr', 'Alexandria', 'Egypt', 'Farida Hassan', '7613');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (238, 58, 1, 10350.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (239, 4, NOW() - INTERVAL 568 MINUTE, NULL, 0.00, '22 Fouad St, Raml Station', 'Alexandria', 'Egypt', 'Youssef Kamal', '5100');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (239, 6, 1, 9900.00);
INSERT INTO customer_order (order_id, customer_id, placed_at, promo_id, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4) VALUES (240, 9, NOW() - INTERVAL 477 MINUTE, 6, 2820.00, 'Villa 12, Marina 5', 'El Alamein', 'Egypt', 'Omar Shawky', '5100');
INSERT INTO order_item (order_id, sku_id, quantity, unit_price) VALUES (240, 116, 1, 3900.00), (240, 50, 1, 5500.00);

-- After the history: pause one promo code
UPDATE promo_code SET is_active = FALSE WHERE code = 'STAFF30';

-- An order an admin placed by hand (pending, waiting for delivery)
INSERT INTO supplier_order (sku_id, quantity, status, placed_at, placed_by) VALUES (10, 18, 'pending', NOW() - INTERVAL 3080 MINUTE, 2);

-- Items waiting in some customers' carts
INSERT INTO cart_item (customer_id, sku_id, quantity, added_at) VALUES
(3, 28, 1, NOW() - INTERVAL 317 MINUTE),
(3, 1, 1, NOW() - INTERVAL 460 MINUTE),
(4, 8, 1, NOW() - INTERVAL 559 MINUTE),
(6, 17, 1, NOW() - INTERVAL 591 MINUTE),
(6, 36, 1, NOW() - INTERVAL 49 MINUTE),
(10, 22, 1, NOW() - INTERVAL 506 MINUTE),
(5, 92, 1, NOW() - INTERVAL 428 MINUTE),
(8, 60, 1, NOW() - INTERVAL 89 MINUTE),
(8, 68, 2, NOW() - INTERVAL 368 MINUTE);
