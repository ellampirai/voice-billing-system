import { useEffect, useState } from "react";
import { parseSpeech } from "./parse.js";
import { recommend, forecast } from "./ml.js";

const money = (n) => "₹" + Number(n).toFixed(2);
async function api(path, body) {
  const res = await fetch("/api/" + path, body && {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error);
  return data;
}

export default function App() {
  const [tab, setTab] = useState("Billing");
  const [products, setProducts] = useState([]);
  const [bills, setBills] = useState([]);
  const [sales, setSales] = useState([]);
  const [cart, setCart] = useState([]);
  const [text, setText] = useState("");
  const [msg, setMsg] = useState("");
  const [listening, setListening] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = () => Promise.all([api("products"), api("bills"), api("sales")])
    .then(([p, b, s]) => { setProducts(p); setBills(b); setSales(s); })
    .catch(() => setMsg("Cannot reach the server. Start MySQL and run npm run server."));
  useEffect(() => { load(); }, []);

  function addItems(said) {
    const found = parseSpeech(said, products);
    if (!found.length) return setMsg(`No product found in "${said}"`);
    setCart((old) => found.reduce((list, { product, qty }) => {
      const has = list.find((i) => i.id === product.id);
      return has ? list.map((i) => i === has ? { ...i, qty: i.qty + qty } : i)
                 : [...list, { ...product, qty }];
    }, old));
    setMsg(`Added: ${found.map((f) => `${f.qty} ${f.product.name}`).join(", ")}`);
  }

  function listen() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return setMsg("Voice input needs Chrome or Edge. Type the items instead.");
    const rec = new SR();
    rec.lang = "en-IN";
    rec.onresult = (e) => addItems(e.results[0][0].transcript);
    rec.onerror = (e) => setMsg("Microphone error: " + e.error);
    rec.onend = () => setListening(false);
    setListening(true);
    rec.start();
  }

  const total = cart.reduce((s, i) => s + i.qty * i.price * (1 + i.gst / 100), 0);

  async function checkout() {
    setBusy(true);
    try {
      const bill = await api("bills", { items: cart });
      setCart([]);
      setMsg(`Bill #${bill.id} saved: ${money(bill.total)}`);
      await load();
    } catch (e) { setMsg(e.message); }
    setBusy(false);
  }

  async function addProduct(e) {
    e.preventDefault();
    const form = e.target;
    try {
      await api("products", Object.fromEntries(new FormData(form)));
      form.reset();
      await load();
    } catch (err) { setMsg(err.message); }
  }

  return (
    <main>
      <header>
        <h1>Voice Billing</h1>
        <nav>{["Billing", "Products", "History", "Insights"].map((t) =>
          <button key={t} className={t === tab ? "on" : ""} onClick={() => setTab(t)}>{t}</button>)}</nav>
      </header>
      <p role="status">{msg}</p>

      {tab === "Billing" && <div className="split">
        <section>
          <button className="mic" onClick={listen} disabled={listening}>
            {listening ? "Listening…" : "Speak items"}</button>
          <p>Say “two milk and one bread”.</p>
          <form onSubmit={(e) => { e.preventDefault(); addItems(text); setText(""); }}>
            <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Or type here" />
            <button>Add</button>
          </form>
        </section>
        <section className="receipt">
          <h2>Current bill</h2>
          {!cart.length && <p>No items yet.</p>}
          {cart.map((i) => <div className="row" key={i.id}>
            <span>{i.qty} × {i.name}</span>
            <span>{money(i.qty * i.price * (1 + i.gst / 100))}</span>
            <button aria-label={"Remove " + i.name}
              onClick={() => setCart(cart.filter((c) => c.id !== i.id))}>✕</button>
          </div>)}
          {recommend(sales, cart.map((i) => i.name)).map(([name, c]) =>
            <p key={name}><button onClick={() => addItems(name)}>Add {name}</button> bought together {Math.round(c * 100)}% of the time</p>)}
          <div className="row total"><span>Total with GST</span><span>{money(total)}</span></div>
          <button className="pay" disabled={!cart.length || busy} onClick={checkout}>Save bill</button>
        </section>
      </div>}

      {tab === "Products" && <section>
        <form onSubmit={addProduct}>
          <input name="name" placeholder="Name" required />
          <input name="price" type="number" step="0.01" min="0" placeholder="Price" required />
          <input name="gst" type="number" step="0.01" min="0" placeholder="GST %" required />
          <input name="stock" type="number" min="0" placeholder="Stock" required />
          <button>Add product</button>
        </form>
        {products.map((p) => <div className="row" key={p.id}>
          <span>{p.name}</span><span>{money(p.price)}, GST {Number(p.gst)}%</span><span>{p.stock} left</span>
        </div>)}
      </section>}

      {tab === "Insights" && <section>
        <h2>Demand forecast for tomorrow</h2>
        {products.map((p) => {
          const d = forecast(sales, p.name);
          return <div className="row" key={p.id}><span>{p.name}</span><span>{d.toFixed(1)} units</span>
            <span>{d ? `${Math.floor(p.stock / d)} days of stock` : "no forecast"}</span></div>;
        })}
      </section>}

      {tab === "History" && <section>
        {!bills.length && <p>No bills saved yet.</p>}
        {bills.map((b) => <div className="row" key={b.id}>
          <span>Bill #{b.id}</span><span>{new Date(b.created_at).toLocaleString("en-IN")}</span><span>{money(b.total)}</span>
        </div>)}
      </section>}
    </main>
  );
}
