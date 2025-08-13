# POS App (Multi-language, Secure, Web-based)

This repository contains a complete Point of Sale (POS) application with a Node.js + Express backend and a React + Vite + Tailwind frontend. It supports English and Indonesian with instant language switching.

## Features
- Authentication with JWT and bcrypt (roles: Admin, Staff)
- Inventory Management (add, edit, delete, adjust stock)
- Sales/Rental Transactions with automatic totals
- Delivery Management with configurable delivery fee
- Automatic VAT calculation (default 11%, configurable)
- Proforma Invoice with editable HTML/CSS template and PDF download
- Transaction Reports (filter by date, export CSV or PDF)
- Settings (Admin only): VAT, Delivery Fee, Invoice Template, Default Language, User Management
- Multi-language (English/Indonesian) with i18next and a language switcher

## Quick Start

Prerequisites: Node.js >= 18

1. Install dependencies

```bash
npm install
```

2. Start the app (runs API server and frontend together)

```bash
npm start
```

- API: http://localhost:4000
- Frontend: http://localhost:5173

3. Default credentials (change after first login):
- Username: `admin`
- Password: `admin123`

## Environment
Create `server/.env` to override defaults:

```
PORT=4000
JWT_SECRET=change_me
ADMIN_USERNAME=admin
ADMIN_PASSWORD=admin123
CORS_ORIGIN=http://localhost:5173
```

## Scripts
- `npm start`: Start backend and frontend
- `npm run server`: Start backend only
- `npm run client`: Start frontend only

## Tech
- Backend: Node.js, Express, SQLite, JWT, bcrypt, express-validator, helmet, cors
- Frontend: React (Vite), Tailwind CSS, react-router, axios, i18next, html2pdf.js

## Security Notes
- All protected API routes require JWT in `Authorization: Bearer <token>`
- Role-based access enforced on the server (Admin vs Staff)
- Passwords hashed with bcrypt
- Inputs validated on the server

## Project Structure

```
server/           # Express API + SQLite
client/           # React + Vite + Tailwind UI
```

## PDF Generation
Invoices and reports are exported as PDF from the browser using `html2pdf.js`. The invoice HTML template is editable by Admin in Settings.

## Translations
`client/src/locales/en.json` and `client/src/locales/id.json` store all UI texts. The last selected language is saved in `localStorage`.

## License
MIT