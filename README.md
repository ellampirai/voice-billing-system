# Voice Billing (React + Express + MySQL)

Needs Node 18+, MySQL 8 and Chrome or Edge (for voice).

1. Load the database: `mysql -u root -p < server/schema.sql` (or run the file in MySQL Workbench).
2. `npm install`
3. Start the API: `DB_PASSWORD=yourpassword npm run server`
   (PowerShell: `$env:DB_PASSWORD="yourpassword"; npm run server`)
4. In a second terminal: `npm run dev`, then open http://localhost:5173

SQL used: `fn_line_total` and `fn_bill_total` (functions), `sp_add_item` (procedure that checks stock).
If MySQL reports error 1418, run `SET GLOBAL log_bin_trust_function_creators = 1;` as root.

## ML (src/ml.js)
- Association rules suggest items bought together.
- Linear regression on 7 days of sales forecasts tomorrow's demand.
If you loaded an older schema, first run `DROP DATABASE voice_billing;` (this deletes saved bills).
