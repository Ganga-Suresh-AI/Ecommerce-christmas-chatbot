"""Flask web entry point for the Christmas storefront.

The conversational shopping logic stays in chatbot.py; this module exposes it
over HTTP and serves the static storefront.
"""

from pathlib import Path

import pandas as pd
from flask import Flask, jsonify, request, send_from_directory

import chatbot


ROOT = Path(__file__).resolve().parent
STATIC_DIR = ROOT / "static"
PRODUCTS_PATH = ROOT / "products.csv"
app = Flask(__name__, static_folder=str(STATIC_DIR), static_url_path="/static")
products_df = pd.read_csv(PRODUCTS_PATH)


@app.get("/")
def index():
    return send_from_directory(STATIC_DIR, "index.html")


@app.get("/api/products")
def products():
    records = products_df.to_dict(orient="records")
    cleaned = [
        {key: (None if pd.isna(value) else value) for key, value in row.items()}
        for row in records
    ]
    return jsonify({"products": cleaned, "count": len(cleaned)})


@app.post("/api/chat")
def chat():
    payload = request.get_json(silent=True) or {}
    question = str(payload.get("message", "")).strip()
    if not question:
        return jsonify({"error": "Please enter a message."}), 400
    if len(question) > 1000:
        return jsonify({"error": "Please keep your message under 1,000 characters."}), 400

    try:
        return jsonify({"reply": chatbot.chat(question)})
    except Exception:
        app.logger.exception("The shopping assistant could not answer the request")
        return jsonify({"error": "The festive assistant is having a little nap. Please try again."}), 503


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=False)