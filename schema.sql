-- =====================================================
-- ZapFood — Database Schema (MySQL / PostgreSQL)
-- =====================================================
-- Execute este arquivo para criar todas as tabelas
-- =====================================================

-- Habilitar UTF8
SET NAMES utf8mb4;
SET CHARACTER SET utf8mb4;

-- ─── Drop se existir ──────────────────────────────
DROP TABLE IF EXISTS order_items;
DROP TABLE IF EXISTS payments;
DROP TABLE IF EXISTS orders;
DROP TABLE IF EXISTS products;
DROP TABLE IF EXISTS categories;
DROP TABLE IF EXISTS coupons;
DROP TABLE IF EXISTS reviews;
DROP TABLE IF EXISTS addresses;
DROP TABLE IF EXISTS users;

-- ─── Users ───────────────────────────────────────
CREATE TABLE users (
  id          VARCHAR(36)  PRIMARY KEY DEFAULT (UUID()),
  name        VARCHAR(100) NOT NULL,
  email       VARCHAR(150) NOT NULL UNIQUE,
  phone       VARCHAR(20),
  password    VARCHAR(255) NOT NULL,
  role        ENUM('customer', 'admin') DEFAULT 'customer',
  avatar_url  VARCHAR(500),
  is_active   BOOLEAN DEFAULT TRUE,
  created_at  DATETIME DEFAULT NOW(),
  updated_at  DATETIME DEFAULT NOW() ON UPDATE NOW(),
  INDEX idx_email (email),
  INDEX idx_role (role)
);

-- ─── Categories ──────────────────────────────────
CREATE TABLE categories (
  id        INT AUTO_INCREMENT PRIMARY KEY,
  name      VARCHAR(80)  NOT NULL,
  emoji     VARCHAR(10)  NOT NULL,
  slug      VARCHAR(50)  NOT NULL UNIQUE,
  sort_order INT DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  created_at DATETIME DEFAULT NOW()
);

-- ─── Products ────────────────────────────────────
CREATE TABLE products (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  name          VARCHAR(150)   NOT NULL,
  description   TEXT,
  price         DECIMAL(10,2)  NOT NULL,
  emoji         VARCHAR(10)    NOT NULL DEFAULT '🍽️',
  category_id   INT,
  delivery_time VARCHAR(30)    DEFAULT '30 min',
  badge         VARCHAR(50),
  is_active     BOOLEAN        DEFAULT TRUE,
  sold_count    INT            DEFAULT 0,
  created_at    DATETIME       DEFAULT NOW(),
  updated_at    DATETIME       DEFAULT NOW() ON UPDATE NOW(),
  FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL,
  INDEX idx_category (category_id),
  INDEX idx_active (is_active),
  FULLTEXT idx_search (name, description)
);

-- ─── Addresses ───────────────────────────────────
CREATE TABLE addresses (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  user_id       VARCHAR(36) NOT NULL,
  label         VARCHAR(50) DEFAULT 'Casa',
  street        VARCHAR(200) NOT NULL,
  number        VARCHAR(20),
  complement    VARCHAR(100),
  neighborhood  VARCHAR(100) NOT NULL,
  city          VARCHAR(100) DEFAULT 'São Paulo',
  state         VARCHAR(2)   DEFAULT 'SP',
  zip_code      VARCHAR(10),
  is_default    BOOLEAN DEFAULT FALSE,
  created_at    DATETIME DEFAULT NOW(),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_user (user_id)
);

-- ─── Coupons ─────────────────────────────────────
CREATE TABLE coupons (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  code          VARCHAR(20) NOT NULL UNIQUE,
  discount_type ENUM('fixed', 'percent') DEFAULT 'fixed',
  discount_value DECIMAL(10,2) NOT NULL,
  min_order     DECIMAL(10,2) DEFAULT 0,
  max_uses      INT DEFAULT 100,
  used_count    INT DEFAULT 0,
  expires_at    DATETIME,
  is_active     BOOLEAN DEFAULT TRUE,
  created_at    DATETIME DEFAULT NOW()
);

-- ─── Orders ──────────────────────────────────────
CREATE TABLE orders (
  id              VARCHAR(20)   PRIMARY KEY,
  user_id         VARCHAR(36)   NOT NULL,
  address_street  VARCHAR(200),
  address_neighborhood VARCHAR(100),
  address_city    VARCHAR(100)  DEFAULT 'São Paulo',
  address_cep     VARCHAR(10),
  address_complement VARCHAR(100),
  subtotal        DECIMAL(10,2) NOT NULL,
  delivery_fee    DECIMAL(10,2) DEFAULT 4.99,
  discount        DECIMAL(10,2) DEFAULT 0.00,
  total           DECIMAL(10,2) NOT NULL,
  coupon_code     VARCHAR(20),
  payment_method  ENUM('pix','card','cash') NOT NULL,
  status          ENUM('received','preparing','delivering','delivered','cancelled') DEFAULT 'received',
  notes           TEXT,
  estimated_delivery DATETIME,
  delivered_at    DATETIME,
  created_at      DATETIME      DEFAULT NOW(),
  updated_at      DATETIME      DEFAULT NOW() ON UPDATE NOW(),
  FOREIGN KEY (user_id) REFERENCES users(id),
  INDEX idx_user (user_id),
  INDEX idx_status (status),
  INDEX idx_created (created_at)
);

-- ─── Order Items ─────────────────────────────────
CREATE TABLE order_items (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  order_id    VARCHAR(20)   NOT NULL,
  product_id  INT           NOT NULL,
  product_name VARCHAR(150) NOT NULL,   -- snapshot
  product_emoji VARCHAR(10),
  unit_price  DECIMAL(10,2) NOT NULL,   -- snapshot
  quantity    INT           NOT NULL,
  subtotal    DECIMAL(10,2) GENERATED ALWAYS AS (unit_price * quantity) STORED,
  notes       VARCHAR(200),
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id),
  INDEX idx_order (order_id)
);

-- ─── Payments ────────────────────────────────────
CREATE TABLE payments (
  id            VARCHAR(36)   PRIMARY KEY DEFAULT (UUID()),
  order_id      VARCHAR(20)   NOT NULL UNIQUE,
  method        ENUM('pix','card','cash') NOT NULL,
  amount        DECIMAL(10,2) NOT NULL,
  status        ENUM('pending','confirmed','failed','refunded') DEFAULT 'pending',
  pix_key       VARCHAR(500),
  card_last4    VARCHAR(4),
  transaction_id VARCHAR(100),
  confirmed_at  DATETIME,
  created_at    DATETIME      DEFAULT NOW(),
  FOREIGN KEY (order_id) REFERENCES orders(id),
  INDEX idx_order (order_id),
  INDEX idx_status (status)
);

-- ─── Reviews ─────────────────────────────────────
CREATE TABLE reviews (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  user_id     VARCHAR(36) NOT NULL,
  product_id  INT NOT NULL,
  order_id    VARCHAR(20) NOT NULL,
  rating      TINYINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment     TEXT,
  created_at  DATETIME DEFAULT NOW(),
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (product_id) REFERENCES products(id),
  FOREIGN KEY (order_id) REFERENCES orders(id),
  UNIQUE KEY unique_review (user_id, product_id, order_id)
);

-- ─── Seed Data ───────────────────────────────────

INSERT INTO categories (name, emoji, slug, sort_order) VALUES
('Hambúrgueres', '🍔', 'burger', 1),
('Pizzas', '🍕', 'pizza', 2),
('Sushi', '🍣', 'sushi', 3),
('Frango', '🍗', 'chicken', 4),
('Saudável', '🥗', 'salad', 5),
('Sobremesas', '🍰', 'dessert', 6),
('Bebidas', '🥤', 'drinks', 7),
('Massas', '🍝', 'pasta', 8);

INSERT INTO users (id, name, email, password, role) VALUES
('admin-001', 'Admin ZapFood', 'admin@zapfood.com',
 '$2b$10$rIWqLdNfGYKAjqvb7KqBCeKqJWlYNWFVkKnMxwBiJlNuvfkLGz3Hy', -- admin123
 'admin');

INSERT INTO products (name, description, price, emoji, category_id, delivery_time, badge) VALUES
('Burger Smash Duplo', 'Dois smash burgers, queijo americano, bacon, molho especial', 34.90, '🍔', 1, '20-30 min', '🔥 Popular'),
('Burger Clássico', 'Blend 160g, alface, tomate, picles, ketchup e mostarda', 26.90, '🍔', 1, '20-30 min', NULL),
('Pizza Margherita', 'Molho de tomate, mussarela, manjericão fresco', 42.90, '🍕', 2, '35-45 min', '⭐ Top'),
('Pizza Pepperoni', 'Molho de tomate, mussarela, pepperoni fatiado', 47.90, '🍕', 2, '35-45 min', NULL),
('Combo Sushi 20 peças', 'Variados de salmão, atum e camarão', 59.90, '🍣', 3, '40-50 min', '🆕 Novo'),
('Frango Grelhado', 'Peito de frango grelhado, arroz, feijão e salada', 28.90, '🍗', 4, '25-35 min', NULL),
('Bowl Proteico', 'Frango, quinoa, vegetais grelhados e molho tahine', 32.90, '🥗', 5, '20-30 min', '💪 Fit'),
('Petit Gateau', 'Bolo quente com calda de chocolate e sorvete de creme', 19.90, '🍰', 6, '15-20 min', NULL),
('Açaí 500ml', 'Açaí cremoso com granola e banana', 18.90, '🍨', 6, '10-15 min', '🌿 Vegano'),
('Coca-Cola 2L', 'Refrigerante gelado', 9.90, '🥤', 7, '5 min', NULL),
('Suco Natural 500ml', 'Laranja, limão ou maracujá', 12.90, '🍊', 7, '10 min', NULL),
('Lasanha Bolonhesa', 'Camadas de massa, molho bolonhesa e queijo gratinado', 38.90, '🍝', 8, '30-40 min', NULL),
('Macarrão Carbonara', 'Espaguete, ovo, parmesão e pancetta', 35.90, '🍝', 8, '25-35 min', '⭐ Chef'),
('Milkshake 400ml', 'Chocolate, morango ou baunilha', 21.90, '🥛', 7, '15 min', '🍫 Especial'),
('Hot Dog Artesanal', 'Salsicha, batata palha, molhos e cebola crispy', 22.90, '🌭', 1, '15-25 min', NULL);

INSERT INTO coupons (code, discount_type, discount_value, min_order, max_uses) VALUES
('ZAPFOOD10', 'fixed', 10.00, 30.00, 500),
('PROMO20', 'fixed', 20.00, 60.00, 200),
('DESCONTO5', 'fixed', 5.00, 0.00, 1000),
('PRIMEIRA20', 'percent', 20.00, 0.00, 1);

-- ─── Useful Queries ──────────────────────────────

-- Total de vendas do dia
-- SELECT SUM(total) as receita_hoje, COUNT(*) as pedidos_hoje
-- FROM orders WHERE DATE(created_at) = CURDATE() AND status != 'cancelled';

-- Produtos mais vendidos
-- SELECT p.name, SUM(oi.quantity) as total_vendido
-- FROM order_items oi JOIN products p ON oi.product_id = p.id
-- GROUP BY p.id ORDER BY total_vendido DESC LIMIT 10;

-- Ticket médio
-- SELECT AVG(total) as ticket_medio FROM orders WHERE status = 'delivered';

-- Relatório mensal
-- SELECT DATE_FORMAT(created_at, '%Y-%m') as mes, SUM(total) as receita, COUNT(*) as pedidos
-- FROM orders WHERE status != 'cancelled'
-- GROUP BY mes ORDER BY mes DESC;
