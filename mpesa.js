const express = require("express");
const axios = require("axios");
const bodyParser = require("body-parser");
require("dotenv").config();

const app = express();
app.use(bodyParser.json());

const shortCode = process.env.MPESA_SHORTCODE; // e.g., "174379"
const consumerKey = process.env.MPESA_CONSUMER_KEY;
const consumerSecret = process.env.MPESA_CONSUMER_SECRET;
const passKey = process.env.MPESA_PASSKEY; // from Safaricom
const callbackUrl = process.env.MPESA_CALLBACK_URL; // your endpoint for payment confirmation

// 1️⃣ Get Access Token
async function getAccessToken() {
  const auth = Buffer.from(`${consumerKey}:${consumerSecret}`).toString("base64");
  const { data } = await axios.get(
    "https://sandbox.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials",
    { headers: { Authorization: `Basic ${auth}` } }
  );
  return data.access_token;
}

// 2️⃣ Initiate STK Push
app.post("/stkpush", async (req, res) => {
  const { phone, amount } = req.body;

  const token = await getAccessToken();

  const timestamp = new Date().toISOString().replace(/[-:TZ.]/g, "").slice(0, 14);
  const password = Buffer.from(shortCode + passKey + timestamp).toString("base64");

  const stkPushRequest = {
    BusinessShortCode: shortCode,
    Password: password,
    Timestamp: timestamp,
    TransactionType: "CustomerPayBillOnline",
    Amount: amount,
    PartyA: phone,
    PartyB: shortCode,
    PhoneNumber: phone,
    CallBackURL: callbackUrl,
    AccountReference: "QuickPass",
    TransactionDesc: "QuickPass Ticket Payment",
  };

  try {
    const { data } = await axios.post(
      "https://sandbox.safaricom.co.ke/mpesa/stkpush/v1/processrequest",
      stkPushRequest,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    res.json(data);
  } catch (error) {
    console.error(error.response?.data || error.message);
    res.status(500).json({ error: "STK Push failed" });
  }
});

app.listen(3000, () => console.log("M-Pesa backend running on port 3000"));
