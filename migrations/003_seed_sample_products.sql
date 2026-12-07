INSERT INTO categories (category_name)
VALUES ('Chips'), ('Cookies'), ('Popcorn'), ('Drinks')
ON DUPLICATE KEY UPDATE category_name = VALUES(category_name);

INSERT INTO products (category_id, name, description, image, price, stock)
SELECT c.id, 'Potato Chips', 'Renyah gurih, cocok untuk semua suasana.',
       'https://images.unsplash.com/photo-1566478989037-eec170784d0b?auto=format&fit=crop&w=700&q=85',
       15000, 20
FROM categories c
WHERE c.category_name = 'Chips'
  AND NOT EXISTS (SELECT 1 FROM products p WHERE p.name = 'Potato Chips');

INSERT INTO products (category_id, name, description, image, price, stock)
SELECT c.id, 'Chocolate Cookies', 'Cookies cokelat dengan rasa manis yang pas.',
       'https://images.unsplash.com/photo-1499636136210-6f4ee915583e?auto=format&fit=crop&w=700&q=85',
       20000, 15
FROM categories c
WHERE c.category_name = 'Cookies'
  AND NOT EXISTS (SELECT 1 FROM products p WHERE p.name = 'Chocolate Cookies');

INSERT INTO products (category_id, name, description, image, price, stock)
SELECT c.id, 'Classic Popcorn', 'Popcorn gurih untuk teman santai.',
       'https://images.unsplash.com/photo-1578849278619-e73505e9610f?auto=format&fit=crop&w=700&q=85',
       18000, 12
FROM categories c
WHERE c.category_name = 'Popcorn'
  AND NOT EXISTS (SELECT 1 FROM products p WHERE p.name = 'Classic Popcorn');

INSERT INTO products (category_id, name, description, image, price, stock)
SELECT c.id, 'Fresh Fruit Drink', 'Minuman segar untuk menemani camilanmu.',
       'https://images.unsplash.com/photo-1544145945-f90425340c7e?auto=format&fit=crop&w=700&q=85',
       12000, 25
FROM categories c
WHERE c.category_name = 'Drinks'
  AND NOT EXISTS (SELECT 1 FROM products p WHERE p.name = 'Fresh Fruit Drink');
