# ⚡ ZapFood — Sistema Completo de Delivery

Sistema profissional de delivery online para pequenos e médios negócios.  
Design moderno estilo iFood/Uber Eats, com frontend, backend e banco de dados completos.

---

## 🗂️ Estrutura do Projeto

```
zapfood/
├── index.html               ← Frontend completo (autossuficiente)
├── backend/
│   ├── server.js            ← API REST Node.js + Express
│   ├── package.json
│   └── db.json              ← Banco de dados JSON (gerado automaticamente)
├── database/
│   └── schema.sql           ← Schema MySQL/PostgreSQL completo
└── README.md
```

---

## 🚀 Como Usar

### Opção 1: Usar só o Frontend (mais simples)

Abra o arquivo `index.html` diretamente no navegador.  
Tudo funciona via `localStorage` — nenhum servidor necessário.

**Login admin:** `admin@zapfood.com` / `admin123`

---

### Opção 2: Com Backend Node.js

**Pré-requisitos:** Node.js 18+

```bash
# 1. Instale as dependências
cd backend
npm install

# 2. Inicie o servidor
npm run dev   # desenvolvimento (com auto-reload)
npm start     # produção

# 3. API disponível em:
# http://localhost:3001/api/
```

---

### Opção 3: Com MySQL/PostgreSQL (produção)

```bash
# 1. Crie o banco de dados
mysql -u root -p -e "CREATE DATABASE zapfood CHARACTER SET utf8mb4;"

# 2. Execute o schema
mysql -u root -p zapfood < database/schema.sql

# 3. Configure a conexão no backend (adicione ao server.js):
# const mysql = require('mysql2/promise');
# const pool = mysql.createPool({ host:'localhost', user:'root', password:'', database:'zapfood' });
```

---

## ✨ Funcionalidades

### 👤 Cliente
- ✅ Cadastro e login com validação
- ✅ Vitrine de produtos com filtro por categoria
- ✅ Busca em tempo real
- ✅ Favoritar produtos
- ✅ Carrinho dinâmico com controle de quantidade
- ✅ Cupons de desconto (ZAPFOOD10, PROMO20, DESCONTO5)
- ✅ Checkout com 3 formas de pagamento:
  - 📱 Pix (com QR Code simulado e timer de 60s)
  - 💳 Cartão (crédito/débito)
  - 💵 Dinheiro (com campo de troco)
- ✅ Acompanhamento de status do pedido em tempo real
- ✅ Histórico de pedidos no perfil

### 🔧 Painel Admin
Acesse pelo botão "Admin" após login como admin.

- ✅ **Dashboard** — Faturamento do dia, pedidos, ticket médio, usuários
- ✅ **Pedidos** — Lista completa com troca de status via dropdown
- ✅ **Produtos** — CRUD completo (criar, editar, excluir)
- ✅ **Usuários** — Lista de todos os cadastros

---

## 🔐 Segurança (Backend)
- JWT com expiração de 7 dias
- Senhas com hash bcrypt (salt 10)
- Middleware de autenticação em todas as rotas protegidas
- Middleware de autorização admin separado
- Validação de campos obrigatórios
- Soft delete de produtos

---

## 🎨 Design
- Tema dark moderno (inspirado em apps premium)
- Fonte Syne (títulos) + DM Sans (texto)
- Paleta: Vermelho `#FF3B30` + Laranja `#FF6B35`
- Animações: floating cards, pulse no tracking, shimmer loading
- 100% responsivo (mobile-first)

---

## 🛍️ Cupons de Teste
| Código | Desconto |
|--------|----------|
| `ZAPFOOD10` | R$ 10,00 |
| `PROMO20` | R$ 20,00 |
| `DESCONTO5` | R$ 5,00 |

---

## 📡 API Endpoints

### Autenticação
| Método | Rota | Descrição |
|--------|------|-----------|
| POST | `/api/auth/register` | Cadastrar usuário |
| POST | `/api/auth/login` | Login |
| GET | `/api/auth/me` | Dados do usuário logado |

### Produtos
| Método | Rota | Auth |
|--------|------|------|
| GET | `/api/products` | Público |
| GET | `/api/products/:id` | Público |
| POST | `/api/products` | Admin |
| PUT | `/api/products/:id` | Admin |
| DELETE | `/api/products/:id` | Admin |

### Pedidos
| Método | Rota | Auth |
|--------|------|------|
| POST | `/api/orders` | Cliente |
| GET | `/api/orders` | Cliente/Admin |
| GET | `/api/orders/:id` | Cliente/Admin |
| PUT | `/api/orders/:id/status` | Admin |

### Analytics
| Método | Rota | Auth |
|--------|------|------|
| GET | `/api/analytics` | Admin |

---

## 🏗️ Próximos Passos (Produção)
- [ ] Trocar `db.json` por MySQL/PostgreSQL com Sequelize
- [ ] Adicionar WebSockets para tracking em tempo real
- [ ] Integrar Mercado Pago / PagSeguro para Pix real
- [ ] Adicionar upload de imagens dos produtos (S3/Cloudinary)
- [ ] Implementar notificações push
- [ ] Sistema de avaliações e estrelas
- [ ] Programa de fidelidade com pontos
- [ ] Relatórios em PDF (usando puppeteer)
- [ ] Deploy: Vercel (frontend) + Railway/Render (backend)

---

## 📄 Licença
MIT — Livre para uso pessoal e comercial.

---

**Desenvolvido com ❤️ para pequenos e médios negócios.**
