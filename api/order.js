export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  const { reference, phone, network, gb } = req.body || {};
  const map = { MTN: "YELLO", Telecel: "TELECEL", AT: "AT_PREMIUM" };
  const capacity = Number(gb);
  if (!reference || !/^0\d{9}$/.test(phone || "") || !map[network] || ![1,2,3,5,10,20].includes(capacity)) {
    return res.status(400).json({ error: "Invalid order details" });
  }
  const verify = await fetch("https://api.paystack.co/transaction/verify/" + encodeURIComponent(reference), {
    headers: { Authorization: "Bearer " + process.env.PAYSTACK_SECRET_KEY }
  });
  const payment = await verify.json();
  if (!payment.status || payment.data.status !== "success" || payment.data.currency !== "GHS" || payment.data.amount < capacity * 9 * 100) {
    return res.status(400).json({ error: "Payment not verified" });
  }
  const order = await fetch("https://api.datamartgh.shop/api/store/v1/orders", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + process.env.DATAMART_API_KEY,
      "Content-Type": "application/json",
      "X-Idempotency-Key": reference
    },
    body: JSON.stringify({ phoneNumber: phone, network: map[network], capacity })
  });
  const result = await order.json();
  return res.status(order.status).json(result);
}
