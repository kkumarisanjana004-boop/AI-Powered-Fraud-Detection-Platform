# AI-Powered Fraud Detection Platform

A fraud detection website that scores transactions in real time with a machine learning model, explains why each one was flagged, and lets an analyst work through a review queue. It also shows how well the model performs and how the decision threshold changes the trade-off between catching fraud and annoying genuine customers.

It runs entirely in the browser with plain HTML, CSS and JavaScript. The model is trained when the page loads, so there is no backend, no build step and no libraries. All data is synthetic.

## Features
- **Live monitor:** a stream of simulated transactions, each scored from 0 to 100 and labelled Approve (under 40), Review (40 to 79) or Block (80+)
- **Explainable decisions:** every flagged transaction shows its top reasons, such as "5 transactions in the last hour"
- **Review queue:** analysts can confirm fraud or mark a transaction legitimate
- **Attack simulations:** card testing (many small, failing payments) and account takeover (new device, foreign location, large amount)
- **Check a transaction:** enter your own details and see the score, decision and factor contributions
- **Model performance:** ROC AUC, precision, recall, F1, confusion matrix, score distribution and the money stopped, missed and wrongly flagged, all changing with a threshold slider
- **Feature importance:** shows what the model learned

## How it works
1. A generator creates synthetic transactions with features such as unusual amount, late-night hour, foreign location, new device, recent transaction count, failed attempts, high-risk category, card not present and new account.
2. A logistic regression model is trained in JavaScript with gradient descent on 2,800 transactions (6% fraud), using class weights because fraud is rare.
3. It is tested on 1,200 unseen transactions. The risk score is the model output scaled to 0 to 100.
4. Reasons come from each feature's contribution (standardised value × coefficient) to the score.

## Project structure
```
ai-fraud-detection-platform/
├── index.html
├── css/style.css
├── js/
│   ├── model.js   # data generator, training, scoring, metrics
│   └── app.js     # live monitor, checker, performance charts
├── LICENSE
└── README.md
```

## Run locally
Open `index.html` in a browser, or run `python -m http.server 8000` in the folder and visit http://localhost:8000.

## Deploy on GitHub Pages
1. Push the folder to a GitHub repository (keep `index.html` at the root).
2. Go to **Settings → Pages**.
3. Choose **Deploy from a branch**, select `main` and `/ (root)`, and save.
4. The site goes live at `https://<your-username>.github.io/<repo-name>/`.

## Limitations and roadmap
- The data is synthetic and the patterns were designed by me, so the metrics show how the system works, not how it would perform on real transactions. Real fraud is rarer, messier and changes over time.
- Risk scores are not calibrated probabilities, because class weights push scores upward.
- Next steps: train on a public dataset (for example the Kaggle credit card fraud data), compare with random forest or gradient boosting, add a backend and database, and add cost-based threshold optimisation.

## License
MIT
