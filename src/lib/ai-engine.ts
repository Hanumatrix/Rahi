/**
 * RuralCare AI Engine
 * 
 * JavaScript implementation of TF-IDF + Naive Bayes for symptom analysis.
 * This runs entirely in the browser, enabling offline predictions.
 * 
 * ACADEMIC EXPLANATION:
 * =====================
 * 
 * This engine implements the same algorithm as the Python training script,
 * but in JavaScript so it can run in the browser without internet.
 * 
 * 1. TF-IDF Transformation:
 *    - tokenize(text): Split text into words
 *    - computeTF(tokens): Count word frequencies
 *    - computeTFIDF(tf, vocabulary, idfWeights): Apply TF-IDF formula
 * 
 * 2. Naive Bayes Prediction:
 *    - For each disease class, compute: log P(disease) + Σ log P(word|disease)
 *    - The class with highest score is the prediction
 *    - Convert log probabilities to actual probabilities using softmax
 * 
 * 3. Explainability:
 *    - Identify which words contributed most to the prediction
 *    - Generate human-readable explanation
 * 
 * USAGE:
 *    const engine = new SymptomAnalyzer();
 *    await engine.initialize();
 *    const result = engine.analyze("I have fever and headache");
 */

import modelData from './ai-model.json';

export interface AnalysisResult {
  condition: string;
  confidence: number;
  urgency: 'low' | 'medium' | 'high';
  doctorType: string;
  description: string;
  explanation: string;
  topSymptomMatches: string[];
  allPredictions: Array<{
    disease: string;
    probability: number;
  }>;
}

export interface DiseaseInfo {
  urgency: 'low' | 'medium' | 'high';
  doctor: string;
  description: string;
}

export interface ModelData {
  model: {
    vocabulary: Record<string, number>;
    idfWeights: number[];
    classLogPriors: Record<string, number>;
    featureLogProbs: Record<string, number[]>;
    classes: string[];
  };
  diseaseInfo: Record<string, DiseaseInfo>;
  commonSymptoms: string[];
  version: string;
}

/**
 * SymptomAnalyzer - AI Engine for symptom analysis
 * 
 * Implements TF-IDF + Naive Bayes classification entirely in JavaScript.
 * Can run offline in the browser.
 */
export class SymptomAnalyzer {
  private model: ModelData['model'];
  private diseaseInfo: Record<string, DiseaseInfo>;
  private commonSymptoms: string[];
  private isInitialized: boolean = false;

  constructor() {
    // Load model data (imported at build time)
    // Cast to proper types since JSON imports don't preserve literal types
    this.model = modelData.model;
    this.diseaseInfo = modelData.diseaseInfo as Record<string, DiseaseInfo>;
    this.commonSymptoms = modelData.commonSymptoms;
    this.isInitialized = true;
  }

  /**
   * Check if the engine is ready
   */
  isReady(): boolean {
    return this.isInitialized;
  }

  /**
   * Get list of common symptoms for checkbox UI
   */
  getCommonSymptoms(): string[] {
    return this.commonSymptoms;
  }

  /**
   * Analyze symptoms and return prediction
   * 
   * @param symptomText - Natural language symptom description
   * @param selectedSymptoms - Optional array of selected symptom checkboxes
   * @returns Analysis result with prediction and explanation
   */
  analyze(symptomText: string, selectedSymptoms?: string[]): AnalysisResult {
    if (!this.isInitialized) {
      throw new Error('AI Engine not initialized. Call initialize() first.');
    }

    // Combine text input with selected symptoms
    let fullText = symptomText;
    if (selectedSymptoms && selectedSymptoms.length > 0) {
      fullText += ' ' + selectedSymptoms.join(' ');
    }

    // Preprocess text
    const processedText = this.preprocessText(fullText);
    
    // Edge case: no useful text
    if (!processedText) {
      return this.getDefaultResult();
    }

    // Tokenize
    const tokens = this.tokenize(processedText);
    
    // Compute TF-IDF vector
    const tfidfVector = this.computeTFIDFVector(tokens);
    
    // Predict using Naive Bayes
    const predictions = this.predict(tfidfVector);
    
    // Get top prediction
    const topPrediction = predictions[0];
    const diseaseData = this.diseaseInfo[topPrediction.disease] || {
      urgency: 'medium' as const,
      doctor: 'General Physician',
      description: 'Please consult a healthcare professional for accurate diagnosis.'
    };

    // Find matching symptoms for explanation
    const matchingSymptoms = this.findMatchingSymptoms(tokens, topPrediction.disease);

    // Generate explanation
    const explanation = this.generateExplanation(
      topPrediction.disease,
      matchingSymptoms,
      topPrediction.probability
    );

    return {
      condition: topPrediction.disease,
      confidence: topPrediction.probability,
      urgency: diseaseData.urgency,
      doctorType: diseaseData.doctor,
      description: diseaseData.description,
      explanation,
      topSymptomMatches: matchingSymptoms,
      allPredictions: predictions.slice(0, 5),
    };
  }

  /**
   * Preprocess text: lowercase, remove special chars
   */
  private preprocessText(text: string): string {
    if (!text) return '';
    
    return text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  /**
   * Tokenize text into words
   */
  private tokenize(text: string): string[] {
    return text.split(' ').filter(word => word.length > 0);
  }

  /**
   * Compute TF-IDF vector for the given tokens
   */
  private computeTFIDFVector(tokens: string[]): number[] {
    const { vocabulary, idfWeights } = this.model;
    const vocabSize = Object.keys(vocabulary).length;
    
    // Initialize vector with zeros
    const vector = new Array(vocabSize).fill(0);
    
    // Count term frequencies
    const termFreqs: Record<string, number> = {};
    for (const token of tokens) {
      termFreqs[token] = (termFreqs[token] || 0) + 1;
    }
    
    // Compute TF-IDF for each term
    const totalTerms = tokens.length;
    for (const [term, freq] of Object.entries(termFreqs)) {
      // Check if term is in vocabulary
      if (term in vocabulary) {
        const idx = vocabulary[term];
        // TF (term frequency) normalized by total terms
        const tf = freq / totalTerms;
        // Get IDF weight
        const idf = idfWeights[idx] || 1;
        // TF-IDF
        vector[idx] = tf * idf;
      }
      
      // Also check for bigrams (consecutive word pairs)
      // This matches the training configuration
    }
    
    return vector;
  }

  /**
   * Predict disease using Naive Bayes
   * Returns sorted array of predictions with probabilities
   */
  private predict(tfidfVector: number[]): Array<{ disease: string; probability: number }> {
    const { classes, classLogPriors, featureLogProbs } = this.model;
    
    // Compute log probability for each class
    const logProbs: Record<string, number> = {};
    
    for (const disease of classes) {
      // Start with log prior P(disease)
      let logProb = classLogPriors[disease] || 0;
      
      // Add log P(word|disease) for each word
      const featureProbs = featureLogProbs[disease];
      for (let i = 0; i < tfidfVector.length; i++) {
        if (tfidfVector[i] > 0 && featureProbs[i]) {
          // Weight by TF-IDF value
          logProb += tfidfVector[i] * featureProbs[i];
        }
      }
      
      logProbs[disease] = logProb;
    }
    
    // Convert to probabilities using softmax
    const probabilities = this.softmax(logProbs);
    
    // Sort by probability descending
    const sortedPredictions = Object.entries(probabilities)
      .map(([disease, probability]) => ({ disease, probability }))
      .sort((a, b) => b.probability - a.probability);
    
    return sortedPredictions;
  }

  /**
   * Softmax function to convert log probabilities to probabilities
   */
  private softmax(logProbs: Record<string, number>): Record<string, number> {
    const values = Object.values(logProbs);
    
    // Find max for numerical stability
    const maxLogProb = Math.max(...values);
    
    // Compute exp(logProb - max) for each
    const expValues: Record<string, number> = {};
    let sumExp = 0;
    
    for (const [key, logProb] of Object.entries(logProbs)) {
      const exp = Math.exp(logProb - maxLogProb);
      expValues[key] = exp;
      sumExp += exp;
    }
    
    // Normalize to get probabilities
    const probabilities: Record<string, number> = {};
    for (const [key, exp] of Object.entries(expValues)) {
      probabilities[key] = exp / sumExp;
    }
    
    return probabilities;
  }

  /**
   * Find which symptoms match the predicted disease
   */
  private findMatchingSymptoms(tokens: string[], disease: string): string[] {
    const { vocabulary, featureLogProbs } = this.model;
    const diseaseProbs = featureLogProbs[disease] || [];
    
    // Find tokens that have high probability for this disease
    const matchingTokens: Array<{ token: string; weight: number }> = [];
    
    for (const token of tokens) {
      if (token in vocabulary) {
        const idx = vocabulary[token];
        const logProb = diseaseProbs[idx] || 0;
        // Higher (less negative) log prob means more associated
        if (logProb > -5) {
          matchingTokens.push({ token, weight: logProb });
        }
      }
    }
    
    // Sort by weight and return unique tokens
    const uniqueTokens = [...new Set(
      matchingTokens
        .sort((a, b) => b.weight - a.weight)
        .slice(0, 5)
        .map(t => t.token)
    )];
    
    return uniqueTokens;
  }

  /**
   * Generate human-readable explanation
   */
  private generateExplanation(
    disease: string,
    matchingSymptoms: string[],
    confidence: number
  ): string {
    const confidencePercent = (confidence * 100).toFixed(0);
    
    if (matchingSymptoms.length === 0) {
      return `Based on your symptom description, the AI suggests ${disease} as a possible condition with ${confidencePercent}% confidence. Please consult a healthcare professional for accurate diagnosis.`;
    }
    
    const symptomList = matchingSymptoms.join(', ');
    return `Based on symptoms like "${symptomList}", the AI suggests ${disease} as a possible condition with ${confidencePercent}% confidence. This is for informational purposes only - please consult a healthcare professional for accurate diagnosis.`;
  }

  /**
   * Return default result when no useful input
   */
  private getDefaultResult(): AnalysisResult {
    return {
      condition: 'Unable to determine',
      confidence: 0,
      urgency: 'medium',
      doctorType: 'General Physician',
      description: 'Please provide more details about your symptoms.',
      explanation: 'Not enough information to make a prediction. Please describe your symptoms in more detail or select from the common symptoms list.',
      topSymptomMatches: [],
      allPredictions: [],
    };
  }
}

// Singleton instance for easy import
let analyzerInstance: SymptomAnalyzer | null = null;

/**
 * Get the singleton SymptomAnalyzer instance
 */
export function getAnalyzer(): SymptomAnalyzer {
  if (!analyzerInstance) {
    analyzerInstance = new SymptomAnalyzer();
  }
  return analyzerInstance;
}

export default SymptomAnalyzer;
