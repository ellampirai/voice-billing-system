CREATE DATABASE IF NOT EXISTS voice_billing;
USE voice_billing;

CREATE TABLE products (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(60) NOT NULL UNIQUE,
  price DECIMAL(10,2) NOT NULL,
  gst DECIMAL(4,2) NOT NULL DEFAULT 5,
  stock INT NOT NULL DEFAULT 0
);
CREATE TABLE bills (
  id INT AUTO_INCREMENT PRIMARY KEY,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE bill_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  bill_id INT NOT NULL,
  product_id INT NOT NULL,
  qty INT NOT NULL,
  price DECIMAL(10,2) NOT NULL,
  gst DECIMAL(4,2) NOT NULL,
  FOREIGN KEY (bill_id) REFERENCES bills(id),
  FOREIGN KEY (product_id) REFERENCES products(id)
);
INSERT INTO products (name,price,gst,stock) VALUES
 ('milk',30,0,100),('bread',45,0,50),('rice',70,5,200),('sugar',48,5,100),
 ('oil',160,5,60),('soap',40,18,80),('biscuit',10,18,300),('egg',7,0,500);

DELIMITER $$
CREATE FUNCTION fn_line_total(p_qty INT, p_price DECIMAL(10,2), p_gst DECIMAL(4,2))
RETURNS DECIMAL(12,2) DETERMINISTIC NO SQL
BEGIN
  RETURN ROUND(p_qty * p_price * (1 + p_gst / 100), 2);
END$$

CREATE FUNCTION fn_bill_total(p_bill INT)
RETURNS DECIMAL(12,2) READS SQL DATA
BEGIN
  RETURN (SELECT IFNULL(SUM(fn_line_total(qty,price,gst)),0) FROM bill_items WHERE bill_id = p_bill);
END$$

CREATE PROCEDURE sp_add_item(IN p_bill INT, IN p_product INT, IN p_qty INT)
BEGIN
  UPDATE products SET stock = stock - p_qty
   WHERE id = p_product AND p_qty > 0 AND stock >= p_qty;
  IF ROW_COUNT() = 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Not enough stock';
  END IF;
  INSERT INTO bill_items (bill_id,product_id,qty,price,gst)
  SELECT p_bill, id, p_qty, price, gst FROM products WHERE id = p_product;
END$$
DELIMITER ;

-- Sample sales so the ML features have data
INSERT INTO bills (id,created_at) VALUES
 (1, NOW() - INTERVAL 6 DAY),
 (2, NOW() - INTERVAL 6 DAY),
 (3, NOW() - INTERVAL 5 DAY),
 (4, NOW() - INTERVAL 5 DAY),
 (5, NOW() - INTERVAL 4 DAY),
 (6, NOW() - INTERVAL 4 DAY),
 (7, NOW() - INTERVAL 3 DAY),
 (8, NOW() - INTERVAL 3 DAY),
 (9, NOW() - INTERVAL 2 DAY),
 (10, NOW() - INTERVAL 2 DAY),
 (11, NOW() - INTERVAL 1 DAY),
 (12, NOW() - INTERVAL 1 DAY);
INSERT INTO bill_items (bill_id,product_id,qty,price,gst) VALUES
 (1,1,3,(SELECT price FROM products WHERE id=1),(SELECT gst FROM products WHERE id=1)),
 (1,2,1,(SELECT price FROM products WHERE id=2),(SELECT gst FROM products WHERE id=2)),
 (2,1,1,(SELECT price FROM products WHERE id=1),(SELECT gst FROM products WHERE id=1)),
 (2,2,2,(SELECT price FROM products WHERE id=2),(SELECT gst FROM products WHERE id=2)),
 (2,8,2,(SELECT price FROM products WHERE id=8),(SELECT gst FROM products WHERE id=8)),
 (3,3,1,(SELECT price FROM products WHERE id=3),(SELECT gst FROM products WHERE id=3)),
 (3,4,2,(SELECT price FROM products WHERE id=4),(SELECT gst FROM products WHERE id=4)),
 (4,1,3,(SELECT price FROM products WHERE id=1),(SELECT gst FROM products WHERE id=1)),
 (4,2,1,(SELECT price FROM products WHERE id=2),(SELECT gst FROM products WHERE id=2)),
 (5,5,2,(SELECT price FROM products WHERE id=5),(SELECT gst FROM products WHERE id=5)),
 (5,3,3,(SELECT price FROM products WHERE id=3),(SELECT gst FROM products WHERE id=3)),
 (6,6,1,(SELECT price FROM products WHERE id=6),(SELECT gst FROM products WHERE id=6)),
 (7,1,3,(SELECT price FROM products WHERE id=1),(SELECT gst FROM products WHERE id=1)),
 (7,8,1,(SELECT price FROM products WHERE id=8),(SELECT gst FROM products WHERE id=8)),
 (8,3,3,(SELECT price FROM products WHERE id=3),(SELECT gst FROM products WHERE id=3)),
 (8,4,1,(SELECT price FROM products WHERE id=4),(SELECT gst FROM products WHERE id=4)),
 (8,5,2,(SELECT price FROM products WHERE id=5),(SELECT gst FROM products WHERE id=5)),
 (9,1,2,(SELECT price FROM products WHERE id=1),(SELECT gst FROM products WHERE id=1)),
 (9,2,3,(SELECT price FROM products WHERE id=2),(SELECT gst FROM products WHERE id=2)),
 (10,7,3,(SELECT price FROM products WHERE id=7),(SELECT gst FROM products WHERE id=7)),
 (10,1,3,(SELECT price FROM products WHERE id=1),(SELECT gst FROM products WHERE id=1)),
 (11,2,2,(SELECT price FROM products WHERE id=2),(SELECT gst FROM products WHERE id=2)),
 (11,8,2,(SELECT price FROM products WHERE id=8),(SELECT gst FROM products WHERE id=8)),
 (12,3,1,(SELECT price FROM products WHERE id=3),(SELECT gst FROM products WHERE id=3)),
 (12,4,2,(SELECT price FROM products WHERE id=4),(SELECT gst FROM products WHERE id=4));
