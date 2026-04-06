import pandas as pd
import numpy as np
import pickle
import os

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.naive_bayes import MultinomialNB, ComplementNB
from sklearn.ensemble import (
    RandomForestClassifier,
    ExtraTreesClassifier,
    VotingClassifier
)
from sklearn.svm import LinearSVC
from sklearn.calibration import CalibratedClassifierCV
from sklearn.pipeline import Pipeline, FeatureUnion
from sklearn.model_selection import train_test_split, cross_val_score
from sklearn.metrics import accuracy_score, classification_report

# Load dataset
df = pd.read_csv("./data/Symptom2Disease.csv")

X = df["text"]
y = df["label"]

# Train test split
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42, stratify=y
)

# Combined word + char TF-IDF features
word_tfidf = TfidfVectorizer(
    max_features=5000,
    ngram_range=(1, 3),
    analyzer='word',
    stop_words="english",
    sublinear_tf=True,
    min_df=1
)

char_tfidf = TfidfVectorizer(
    max_features=5000,
    ngram_range=(2, 5),
    analyzer='char_wb',
    sublinear_tf=True,
    min_df=1
)

# Combine both feature sets
vectorizer = FeatureUnion([
    ('word', word_tfidf),
    ('char', char_tfidf)
])

print("Extracting features...")
X_train_tfidf = vectorizer.fit_transform(X_train)
X_test_tfidf = vectorizer.transform(X_test)
print(f"Feature matrix shape: {X_train_tfidf.shape}")

# Individual strong models
model_lr = LogisticRegression(max_iter=5000, C=10.0, solver='lbfgs')
model_nb = MultinomialNB(alpha=0.01)
model_cnb = ComplementNB(alpha=0.1)
model_svm = CalibratedClassifierCV(
    LinearSVC(max_iter=10000, C=1.0),
    cv=3
)
model_rf = RandomForestClassifier(
    n_estimators=300,
    max_depth=None,
    random_state=42
)
model_et = ExtraTreesClassifier(
    n_estimators=300,
    max_depth=None,
    random_state=42
)

# Soft voting ensemble (uses predicted probabilities)
ensemble = VotingClassifier(
    estimators=[
        ('lr', model_lr),
        ('nb', model_nb),
        ('cnb', model_cnb),
        ('svm', model_svm),
        ('rf', model_rf),
        ('et', model_et),
    ],
    voting='soft',
    weights=[3, 1, 1, 3, 2, 2]  # Weight stronger models more
)

# Train
print("Training hybrid model (optimized)...")
ensemble.fit(X_train_tfidf, y_train)
print("Training complete!")

# Evaluate
y_pred = ensemble.predict(X_test_tfidf)

accuracy = accuracy_score(y_test, y_pred)
print(f"\nAccuracy: {accuracy:.2%}")
print("\nClassification Report:\n")
print(classification_report(y_test, y_pred))

# Save model
os.makedirs("models", exist_ok=True)
with open("models/hybrid_model.pkl", "wb") as f:
    pickle.dump((vectorizer, ensemble), f)

print("Hybrid model saved successfully!")
