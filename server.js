const express = require("express");
const path = require("path");
const { spawn, execFileSync } = require("child_process");

const app = express();
const PORT = process.env.PORT || 3000;
const COBOL_SOURCE = path.join(__dirname, "cobol", "shopping.cob");
const COBOL_PROGRAM = path.join(__dirname, "cobol", "shopping");

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

const products = [
  { id: 1, name: "Baby Tee", category: "Clothing", price: 499, stock: 12, tag: "BESTIE PICK", emoji: "🎀", description: "A fitted everyday tee for your main-character era." },
  { id: 2, name: "Pink Mini Skirt", category: "Clothing", price: 699, stock: 8, tag: "HOT DROP", emoji: "💗", description: "The cutest mini for your next OOTD." },
  { id: 3, name: "Zip Hoodie", category: "Clothing", price: 999, stock: 6, tag: "IT GIRL", emoji: "🪽", description: "Comfy, cropped, and ready for anything." },
  { id: 4, name: "Shoulder Bag", category: "Accessories", price: 799, stock: 7, tag: "TRENDING", emoji: "👜", description: "Your everyday essentials, but make it iconic." },
  { id: 5, name: "Chunky Hoops", category: "Accessories", price: 299, stock: 15, tag: "UNDER ₱300", emoji: "✨", description: "A little extra sparkle never hurt." },
  { id: 6, name: "Butterfly Hair Clips", category: "Accessories", price: 199, stock: 20, tag: "CUTE ALERT", emoji: "🦋", description: "Tiny clips, major doll energy." },
  { id: 7, name: "Gloss Boss Lip Gloss", category: "Beauty", price: 249, stock: 18, tag: "GLOSSY", emoji: "💄", description: "Shiny lips for your close-up." },
  { id: 8, name: "Rosy Cheek Blush", category: "Beauty", price: 349, stock: 10, tag: "BLUSH RUSH", emoji: "🌸", description: "A soft rosy flush in one swipe." },
  { id: 9, name: "Pink Nail Polish", category: "Beauty", price: 179, stock: 14, tag: "MINI TREAT", emoji: "💅", description: "A pretty pink finishing touch." }
];

let orders = [];
let nextOrderId = 1001;
let cobolReady = false;

function compileCobol() {
  try {
    execFileSync("cobc", ["-x", "-free", "-o", COBOL_PROGRAM, COBOL_SOURCE], { stdio: "pipe" });
    cobolReady = true;
    console.log("COBOL checkout engine compiled successfully.");
  } catch (error) {
    cobolReady = false;
    console.warn("COBOL compiler not found or compilation failed.");
    console.warn("Install GnuCOBOL, then restart the server. Checkout requires the COBOL engine.");
  }
}
compileCobol();

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", service: "DOLLCODE API", cobolReady });
});

app.get("/api/products", (_req, res) => {
  res.json(products);
});

app.get("/api/orders", (_req, res) => {
  res.json(orders);
});

function calculateWithCobol(cart) {
  return new Promise((resolve, reject) => {
    if (!cobolReady) {
      return reject(new Error("COBOL is not ready. Install GnuCOBOL and restart the server."));
    }
    const input = [String(cart.length)];
    for (const item of cart) {
      input.push(`${item.id} ${item.quantity}`);
    }

    const child = spawn(COBOL_PROGRAM, []);
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", chunk => stdout += chunk.toString());
    child.stderr.on("data", chunk => stderr += chunk.toString());
    child.on("error", reject);
    child.on("close", code => {
      if (code !== 0) return reject(new Error(stderr || "COBOL checkout failed."));
      const lines = stdout.trim().split(/\r?\n/).map(line => line.trim());
      const status = lines.find(line => line.startsWith("STATUS|"));
      if (!status || !status.endsWith("|OK")) {
        const message = lines.find(line => line.startsWith("ERROR|"));
        return reject(new Error(message ? message.split("|").slice(1).join(" ") : "COBOL rejected the order."));
      }
      const totalLine = lines.find(line => line.startsWith("TOTAL|"));
      const subtotal = totalLine ? Number(totalLine.split("|")[1]) : NaN;
      if (!Number.isFinite(subtotal)) return reject(new Error("Invalid total returned by COBOL."));
      resolve({ subtotal, output: lines });
    });
    child.stdin.end(input.join("\n") + "\n");
  });
}

app.post("/api/checkout", async (req, res) => {
  try {
    const cart = req.body && req.body.items;
    if (!Array.isArray(cart) || cart.length === 0) {
      return res.status(400).json({ error: "Your cart is empty." });
    }

    const normalized = [];
    for (const entry of cart) {
      const product = products.find(p => p.id === Number(entry.id));
      const quantity = Number(entry.quantity);
      if (!product || !Number.isInteger(quantity) || quantity < 1) {
        return res.status(400).json({ error: "Your cart contains an invalid item or quantity." });
      }
      if (quantity > product.stock) {
        return res.status(400).json({ error: `${product.name} only has ${product.stock} item(s) in stock.` });
      }
      normalized.push({ id: product.id, quantity });
    }

    const calculation = await calculateWithCobol(normalized);

    // Update stock only after the COBOL program validates and calculates the order.
    const orderItems = normalized.map(item => {
      const product = products.find(p => p.id === item.id);
      product.stock -= item.quantity;
      return { id: product.id, name: product.name, quantity: item.quantity, unitPrice: product.price, lineTotal: product.price * item.quantity };
    });

    const order = {
      id: nextOrderId++,
      createdAt: new Date().toISOString(),
      items: orderItems,
      subtotal: calculation.subtotal,
      total: calculation.subtotal,
      status: "Confirmed"
    };
    orders.push(order);
    res.status(201).json({ message: "Order confirmed!", order, cobolOutput: calculation.output });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get("*", (_req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.listen(PORT, () => console.log(`DOLLCODE is running at http://localhost:${PORT}`));
