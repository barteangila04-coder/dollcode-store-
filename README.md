# DOLLCODE — Online Shopping System

**Tagline:** Dressed to be the main character.

A school-project shopping website with a Y2K baddie / doll-inspired storefront, an Express.js API, and a COBOL checkout calculation program.

## Features
- Product catalog for clothing, accessories, and beauty
- Category filters and shopping bag
- Quantity controls and stock validation
- Express API endpoints for products, health, checkout, and orders
- COBOL checkout program validates quantities and calculates the subtotal using `COMPUTE`
- Order confirmation receipt

## Technology
- Frontend: HTML, CSS, JavaScript
- API/backend: Node.js + Express
- Checkout calculation: GnuCOBOL

## Run locally (Ubuntu / GitHub Codespaces)

Install Node.js and GnuCOBOL if they are not already available:

```bash
sudo apt-get update
sudo apt-get install -y nodejs npm gnucobol
```

Install the Node dependency and start the application:

```bash
npm install
npm start
```

Open port **3000** in the Codespaces Ports panel.

## API endpoints
- `GET /api/health` — service status and COBOL compiler status
- `GET /api/products` — product inventory
- `POST /api/checkout` — validates and processes a cart through COBOL
- `GET /api/orders` — in-memory demo orders

Example checkout request:

```json
{
  "items": [
    { "id": 1, "quantity": 2 },
    { "id": 7, "quantity": 1 }
  ]
}
```

## Important project notes
- This is a demonstration project. It does not collect real payments.
- Inventory and orders are stored in server memory and reset when the server restarts.
- The COBOL program contains the sample catalog prices and stock limits. If the catalog changes, update both `server.js` and `cobol/shopping.cob`.
- The backend requires GnuCOBOL (`cobc`) to compile and run the checkout program.
