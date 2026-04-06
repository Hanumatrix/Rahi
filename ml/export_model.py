
import json
import pickle
import numpy as np
import pandas as pd
from collections import defaultdict

# ===== Load the trained model =====
print("Loading trained model...")
with open("models/hybrid_model.pkl", "rb") as f:
    vectorizer, model = pickle.load(f)

# ===== Load training data =====
print("Loading dataset...")
df = pd.read_csv("./data/Symptom2Disease.csv")
X = df["text"]
y = df["label"]

# ===== Extract vocabulary from word TF-IDF =====
# The vectorizer is a FeatureUnion with 'word' and 'char' sub-vectorizers
# For the browser model, we only use the word vocabulary since
# character n-grams are too large to export

word_tfidf = vectorizer.transformer_list[0][1]  # ('word', TfidfVectorizer)
word_vocab = word_tfidf.vocabulary_
word_idf = word_tfidf.idf_.tolist()

print(f"Word vocabulary size: {len(word_vocab)}")

# ===== Transform all data with full vectorizer =====
X_transformed = vectorizer.transform(X)

# ===== Get class-conditional feature probabilities =====
# We compute approximate Naive Bayes parameters from the ensemble
# by analyzing feature distributions per class

classes = sorted(y.unique())
print(f"Classes: {len(classes)}")

# Compute class priors
class_counts = y.value_counts()
total = len(y)
class_log_priors = {}
for cls in classes:
    class_log_priors[cls] = float(np.log(class_counts[cls] / total))

# Compute per-class feature means using only word features
# (first N features from the FeatureUnion correspond to the word vectorizer)
n_word_features = len(word_vocab)

feature_log_probs = {}
for cls in classes:
    mask = (y == cls).values
    cls_data = X_transformed[mask]
    
    # Get only the word features (first n_word_features columns)
    cls_word_features = cls_data[:, :n_word_features].toarray()
    
    # Compute mean TF-IDF per feature for this class (with Laplace smoothing)
    feature_means = cls_word_features.mean(axis=0) + 1e-6
    
    # Convert to log probabilities (normalize)
    total_mean = feature_means.sum()
    log_probs = np.log(feature_means / total_mean)
    
    feature_log_probs[cls] = log_probs.tolist()

# ===== Disease metadata =====
disease_info = {
    "Acne": {"urgency": "low", "doctor": "Dermatologist", "description": "A skin condition causing pimples, blackheads, and inflamed patches. Usually manageable with topical treatments."},
    "Arthritis": {"urgency": "medium", "doctor": "Rheumatologist", "description": "Inflammation of joints causing pain, stiffness, and swelling. Requires ongoing management."},
    "Bronchial Asthma": {"urgency": "high", "doctor": "Pulmonologist", "description": "A chronic respiratory condition causing breathing difficulty, wheezing, and chest tightness."},
    "Cervical spondylosis": {"urgency": "medium", "doctor": "Orthopedic Surgeon", "description": "Age-related wear of spinal discs in the neck causing pain and stiffness."},
    "Chicken pox": {"urgency": "medium", "doctor": "General Physician", "description": "A highly contagious viral infection causing itchy rash and blisters across the body."},
    "Common Cold": {"urgency": "low", "doctor": "General Physician", "description": "A viral infection of the upper respiratory tract. Usually resolves on its own with rest."},
    "Dengue": {"urgency": "high", "doctor": "General Physician", "description": "A mosquito-borne viral infection causing high fever, severe headache, and body pain. Seek immediate care."},
    "Dimorphic Hemorrhoids": {"urgency": "medium", "doctor": "General Surgeon", "description": "Swollen blood vessels in the rectal area causing pain, bleeding, and discomfort."},
    "Fungal infection": {"urgency": "low", "doctor": "Dermatologist", "description": "An infection caused by fungi affecting skin, nails, or other areas. Treatable with antifungal medication."},
    "Hypertension": {"urgency": "high", "doctor": "Cardiologist", "description": "Persistently elevated blood pressure. Requires ongoing monitoring and lifestyle changes."},
    "Impetigo": {"urgency": "medium", "doctor": "Dermatologist", "description": "A contagious bacterial skin infection forming sores and blisters. Common in children."},
    "Jaundice": {"urgency": "high", "doctor": "Gastroenterologist", "description": "Yellowing of skin and eyes due to liver dysfunction. Requires prompt medical evaluation."},
    "Malaria": {"urgency": "high", "doctor": "General Physician", "description": "A mosquito-borne disease causing fever, chills, and flu-like illness. Requires immediate treatment."},
    "Migraine": {"urgency": "medium", "doctor": "Neurologist", "description": "Severe recurring headaches often accompanied by nausea, sensitivity to light and sound."},
    "Pneumonia": {"urgency": "high", "doctor": "Pulmonologist", "description": "A lung infection causing cough, fever, and difficulty breathing. Can be life-threatening."},
    "Psoriasis": {"urgency": "low", "doctor": "Dermatologist", "description": "A chronic skin condition causing red, scaly patches. Requires long-term management."},
    "Typhoid": {"urgency": "high", "doctor": "General Physician", "description": "A bacterial infection from contaminated food/water causing high fever and weakness."},
    "Varicose Veins": {"urgency": "low", "doctor": "Vascular Surgeon", "description": "Enlarged, twisted veins usually in the legs. May cause discomfort and swelling."},
    "allergy": {"urgency": "medium", "doctor": "General Physician", "description": "An immune system response to substances causing symptoms like sneezing, rash, or breathing issues."},
    "diabetes": {"urgency": "high", "doctor": "Endocrinologist", "description": "A metabolic disorder affecting blood sugar regulation. Requires ongoing management."},
    "drug reaction": {"urgency": "high", "doctor": "General Physician", "description": "An adverse reaction to medication. May require immediate medical attention."},
    "gastroesophageal reflux disease": {"urgency": "medium", "doctor": "Gastroenterologist", "description": "Chronic acid reflux causing heartburn, chest discomfort, and difficulty swallowing."},
    "peptic ulcer disease": {"urgency": "medium", "doctor": "Gastroenterologist", "description": "Sores in the stomach lining causing abdominal pain, bloating, and nausea."},
    "urinary tract infection": {"urgency": "medium", "doctor": "Urologist", "description": "A bacterial infection of the urinary system causing burning sensation and frequent urination."}
}

# ===== Common symptoms for the UI =====
common_symptoms = [
    "fever", "headache", "cough", "fatigue", "nausea",
    "vomiting", "diarrhea", "body pain", "joint pain", "rash",
    "itching", "breathing difficulty", "chest pain", "abdominal pain",
    "sore throat", "runny nose", "dizziness", "weakness",
    "swelling", "loss of appetite", "weight loss", "blurred vision",
    "burning sensation", "constipation", "muscle pain", "sweating",
    "chills", "yellow skin", "dark urine", "frequent urination"
]

# ===== Build the JSON model =====
# Remap vocabulary to ensure indices are correct
vocab_export = {}
for term, idx in word_vocab.items():
    vocab_export[term] = idx

model_json = {
    "model": {
        "vocabulary": vocab_export,
        "idfWeights": word_idf,
        "classLogPriors": class_log_priors,
        "featureLogProbs": feature_log_probs,
        "classes": classes
    },
    "diseaseInfo": disease_info,
    "commonSymptoms": common_symptoms,
    "version": "2.0.0-ensemble"
}

# ===== Write to file =====
output_path = "../src/lib/ai-model.json"
print(f"Writing model to {output_path}...")

# Custom encoder for numpy types
class NumpyEncoder(json.JSONEncoder):
    def default(self, obj):
        if isinstance(obj, (np.integer,)):
            return int(obj)
        if isinstance(obj, (np.floating,)):
            return float(obj)
        if isinstance(obj, np.ndarray):
            return obj.tolist()
        return super().default(obj)

with open(output_path, "w") as f:
    json.dump(model_json, f, indent=2, cls=NumpyEncoder)

import os
file_size = os.path.getsize(output_path)
print(f"Model exported successfully!")
print(f"File size: {file_size / 1024:.1f} KB")
print(f"Vocabulary: {len(vocab_export)} terms")
print(f"Classes: {len(classes)}")
print(f"Version: 2.0.0-ensemble")
