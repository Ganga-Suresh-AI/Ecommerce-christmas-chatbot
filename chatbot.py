
import re
import pandas as pd

from pathlib import Path
from langchain_ollama import ChatOllama
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import StrOutputParser


# Load product dataset
DATA_PATH = Path(__file__).with_name("products.csv")
df = pd.read_csv(DATA_PATH)

# Initialize AI model
llm = ChatOllama(
    model="llama3.2",
    temperature=0
)

# Search products
def search_products(question):

    query = question.lower()

    # Search across product information
    search_columns = [
        "Product_Name",
        "Category",
        "Brand",
        "Key_Specifications",
        "Compatibility_Notes"
    ]

    searchable = df[search_columns].fillna("").astype(str).agg(
        " ".join, axis=1
    ).str.lower()

    # Score products based on matching words
    words = re.findall(r"[a-zA-Z0-9]+", query)

    stopwords = {
        "show", "me", "find", "the", "a", "an", "is",
        "are", "for", "with", "and", "or", "under",
        "below", "above", "best", "products", "product",
        "want", "need", "please", "can", "you", "what",
        "which", "have", "has", "do", "does", "in",
        "my", "to", "of", "on", "by", "from"
    }

    keywords = [word for word in words if word not in stopwords]

    scores = pd.Series(0, index=df.index)

    for word in keywords:
        scores += searchable.str.contains(
            re.escape(word), regex=True
        ).astype(int)

    results = df.loc[scores > 0].copy()
    results["search_score"] = scores[scores > 0]

    # Filter by budget when specified
    budget = re.search(
        r"(?:under|below|less than|within)\s*₹?\s*([\d,]+)",
        query
    )

    if budget:
        max_price = int(budget.group(1).replace(",", ""))
        results = results[
            results["Offer_Price_INR"] <= max_price
        ]

    # Filter by minimum rating when specified
    rating = re.search(r"(?:rating|rated)\s*(?:above|over|at least)?\s*(\d(?:\.\d)?)", query)

    if rating:
        results = results[
            results["Rating"] >= float(rating.group(1))
        ]

    # Prioritize relevant products
    results = results.sort_values(
        by=["search_score", "Rating"],
        ascending=[False, False]
    )

    return results.head(10)


# Create LangChain prompt
prompt = ChatPromptTemplate.from_messages([
    (
        "system",
        """
        You are a friendly and intelligent Christmas e-commerce shopping assistant.

        Answer customer questions using ONLY the product information provided.

        Rules:
        1. Never invent product names, prices, discounts or stock information.
        2. Recommend products based on the customer's requirements.
        3. Mention product name, brand, offer price and discount when relevant.
        4. Include ratings and availability when useful.
        5. Help customers compare products.
        6. If no matching products are provided, clearly say so.
        7. Be friendly, conversational and concise.
        8. Use Indian Rupees (₹) for prices.

        Product information:
        {products}
        """
    ),
    ("human", "{question}")
])

chain = prompt | llm | StrOutputParser()


# Main chatbot function
def chat(question):

    products = search_products(question)

    if products.empty:
        product_context = "No matching products found in the dataset."
    else:
        columns = [
            "Product_Name",
            "Category",
            "Brand",
            "MRP_INR",
            "Offer_Price_INR",
            "Discount_Pct",
            "Xmas_Promo_Code",
            "Stock_Status",
            "Stock_Qty",
            "Rating",
            "Key_Specifications",
            "Warranty",
            "Delivery_Estimate"
        ]

        product_context = products[columns].to_string(
            index=False
        )

    response = chain.invoke({
        "products": product_context,
        "question": question
    })

    return response


# Run chatbot in terminal
if __name__ == "__main__":

    print("\n🎄 Welcome to Christmas Shopping Assistant!")
    print("Ask me anything about our products.")
    print("Type 'exit' to stop.\n")

    while True:

        user_question = input("You: ")

        if user_question.lower() in ["exit", "quit", "bye"]:
            print("Bot: Happy Shopping! 🎁")
            break

        try:
            answer = chat(user_question)
            print("\nBot:", answer, "\n")

        except Exception as e:
            print("Error:", e)