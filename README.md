# AI-Powered Fraud Detection Platform

A browser-based fraud-detection demonstration that scores simulated transactions, explains risk signals, and provides an analyst review queue and model-performance dashboard.

> **Important:** This is an educational portfolio project. It uses synthetic data and must not be used to make real financial or fraud decisions.

## Features

- **Live transaction monitor:** simulated transactions receive a risk score from 0–100 and an Approve, Review, or Block decision.
- **Explainable decisions:** shows the strongest feature contributions behind a transaction's risk score.
- **Analyst review queue:** lets an analyst mark reviewed items as confirmed fraud or legitimate.
- **Attack simulations:** demonstrates card-testing and account-takeover patterns.
- **Transaction checker:** enter transaction details and inspect the model's score and contributing signals.
- **Model evaluation:** displays ROC AUC, precision, recall, F1, a confusion matrix, and score distributions.
- **Threshold control:** explore how changing the decision threshold affects false positives and false negatives.

## How it works

1. JavaScript generates 4,000 synthetic transactions with a simulated fraud rate of approximately 6%.
2. The data is split into 70% training and 30% test sets.
3. A logistic regression model is trained in JavaScript using gradient descent, feature standardisation, class weighting, and L2 regularisation.
4. The model scores the held-out test set and calculates evaluation metrics.
5. The browser interface displays transaction decisions, feature contributions, and model metrics.

The model is trained locally in the browser when the page loads. There is no server or external machine-learning API.

## Project structure

All application files are in the repository root:

```text
AI-Powered-Fraud-Detection-Platform/
├── index.html       # Main website structure
├── style.css        # Layout and visual styling
├── model.js         # Synthetic data, logistic regression, scoring, metrics
├── app.js           # Dashboard interactions and visualisations
├── .gitignore       # Files excluded from Git
├── README.md        # Project documentation
└── LICENSE          # MIT license
```

## Run locally

**Option 1: Open directly**

Open `index.html` in a modern web browser.

**Option 2: Run a local web server (recommended)**

From the project folder, run:

```bash
python -m http.server 8000
```

Then open [http://localhost:8000](http://localhost:8000).

## Deploy with GitHub Pages

1. Open the repository's **Settings → Pages**.
2. Under **Build and deployment**, choose **Deploy from a branch**.
3. Select branch **main** and folder **/(root)**.
4. Save and wait for GitHub Pages to publish the site.

## Limitations and future improvements

- The transactions and fraud labels are synthetic; performance metrics do not represent real-world fraud detection.
- The synthetic patterns are deliberately generated and may be easier to distinguish than real fraud.
- Class weighting changes the model's score scale, so scores should not be interpreted as calibrated fraud probabilities.
- The app is a front-end demonstration; it has no authentication, database, server-side validation, or production monitoring.
- Future improvements could include a public real-world benchmark dataset, cross-validation, model comparisons, threshold selection based on business costs, a Python API, and a database-backed review workflow.

## License

This project is licensed under the MIT License.
