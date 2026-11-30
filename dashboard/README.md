# Hesabu owner dashboard

Next.js 15 (App Router). The owner signs in with their owner key. The key is kept in an httpOnly cookie and sent to the Hesabu server only from the Next.js server, never from the browser.

```bash
npm install
```
```bash
HESABU_API_URL=http://localhost:8080 npm run dev
```

For data, run `./gradlew :server:devStack` from the repository root. It prints an owner key for a demo shop.

| Page | What it shows |
|---|---|
| `/branches/:id` | The day: net sales, receipts, VAT, deni owed; M-Pesa confirmed vs waiting, codes with problems, money paid to the till with no sale; payments by method; low stock; closed shifts with cash variance; whether the shop's hub is connected. Pick any past day. |
| `/branches/:id/sales` | Every receipt that day, with how it was paid and each M-Pesa code's status. |
| `/branches/:id/deni` | Who owes what, against their limit. |
| `/products` | Catalogue; add or edit products. Changes reach the tills on the hub's next sync. |

Checks:

```bash
npm test
```
```bash
npm run typecheck
```
