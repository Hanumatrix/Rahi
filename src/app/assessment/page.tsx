"use client";

/**
 * AI Symptom Assessment Page
 *
 * Professional, clean interface for symptom analysis.
 * Features:
 * - Free text symptom input
 * - Common symptom selection
 * - AI-powered analysis with detailed results
 * - Medical guidance and next steps
 */

import { useState, useCallback } from "react";
import Link from "next/link";
import { useAuth } from "@/hooks/useAuth";
import { SymptomAnalyzer, type AnalysisResult } from "@/lib/ai-engine";
import { saveAssessmentOffline } from "@/lib/indexeddb";
import OfflineIndicator from "@/components/OfflineIndicator";

const analyzer = new SymptomAnalyzer();
const commonSymptoms = analyzer.getCommonSymptoms();

export default function AssessmentPage() {
  const { user } = useAuth();
  const [symptomText, setSymptomText] = useState("");
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>([]);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const toggleSymptom = useCallback((symptom: string) => {
    setSelectedSymptoms((prev) =>
      prev.includes(symptom)
        ? prev.filter((s) => s !== symptom)
        : [...prev, symptom],
    );
  }, []);

  const handleAnalyze = useCallback(async () => {
    if (!symptomText && selectedSymptoms.length === 0) return;

    setIsAnalyzing(true);
    setResult(null);

    await new Promise((resolve) => setTimeout(resolve, 800));

    try {
      const analysisResult = analyzer.analyze(symptomText, selectedSymptoms);
      setResult(analysisResult);
    } catch (error) {
      console.error("Analysis error:", error);
    }

    setIsAnalyzing(false);
  }, [symptomText, selectedSymptoms]);

  const handleClear = useCallback(() => {
    setSymptomText("");
    setSelectedSymptoms([]);
    setResult(null);
  }, []);

  const getUrgencyInfo = (urgency: string) => {
    switch (urgency) {
      case "low":
        return {
          label: "Low Priority",
          color: "text-green-400",
          bgColor: "bg-green-500/10 border-green-500/20",
          advice:
            "This condition is typically manageable with self-care or a routine consultation.",
        };
      case "medium":
        return {
          label: "Moderate Priority",
          color: "text-yellow-400",
          bgColor: "bg-yellow-500/10 border-yellow-500/20",
          advice:
            "Consider scheduling a consultation within the next few days if symptoms persist.",
        };
      case "high":
        return {
          label: "High Priority",
          color: "text-red-400",
          bgColor: "bg-red-500/10 border-red-500/20",
          advice:
            "Seek medical attention promptly. Contact a healthcare provider as soon as possible.",
        };
      default:
        return {
          label: "Unknown",
          color: "text-gray-400",
          bgColor: "bg-gray-500/10 border-gray-500/20",
          advice: "Please consult a healthcare professional.",
        };
    }
  };

  return (
    <div className="min-h-screen">
      <OfflineIndicator />
      {/* Header */}
      <header className="app-header">
        <div className="app-header-inner">
          <Link href={user?.role === 'doctor' ? '/dashboard/doctor' : '/dashboard/patient'} className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-500 to-purple-500 flex items-center justify-center text-white font-bold text-xs">
              RC
            </div>
            <span className="font-semibold text-white">Rahi</span>
          </Link>

          <nav className="flex items-center gap-6">
            <Link
              href="/assessment/history"
              className="text-sm text-gray-400 hover:text-white transition"
            >
              History
            </Link>
            <Link
              href="/dashboard"
              className="text-sm text-gray-400 hover:text-white transition"
            >
              Dashboard
            </Link>
          </nav>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-10">
        {/* Page Title */}
        <div className="mb-10">
          <h1 className="text-3xl font-bold text-white mb-2">
            AI Symptom Assessment
          </h1>
          <p className="text-gray-400">
            Describe your symptoms to receive AI-powered health guidance. This
            tool works offline.
          </p>
        </div>

        <div className="grid lg:grid-cols-5 gap-8">
          {/* Input Section - 3 columns */}
          <div className="lg:col-span-3 space-y-6">
            {/* Symptom Description */}
            <div className="p-6 rounded-xl bg-white/[0.02] border border-white/5">
              <h2 className="text-lg font-medium text-white mb-4">
                Describe Your Symptoms
              </h2>
              <textarea
                value={symptomText}
                onChange={(e) => setSymptomText(e.target.value)}
                placeholder="Describe your symptoms in detail. Include information such as:&#10;• What symptoms are you experiencing?&#10;• How long have you had them?&#10;• How severe are they (mild, moderate, severe)?&#10;• Any other relevant health information"
                className="w-full min-h-[160px] p-4 rounded-lg bg-black/40 border border-white/10 text-white placeholder-gray-500 focus:border-cyan-500/50 focus:outline-none resize-none transition"
                maxLength={2000}
              />
              <div className="flex justify-between mt-2 text-xs text-gray-500">
                <span>Be as specific as possible for better results</span>
                <span>{symptomText.length}/2000</span>
              </div>
            </div>

            {/* Common Symptoms */}
            <div className="p-6 rounded-xl bg-white/[0.02] border border-white/5">
              <h2 className="text-lg font-medium text-white mb-2">
                Select Common Symptoms
              </h2>
              <p className="text-sm text-gray-500 mb-4">
                Click to select any symptoms you are experiencing
              </p>
              <div className="flex flex-wrap gap-2">
                {commonSymptoms.map((symptom) => (
                  <button
                    key={symptom}
                    onClick={() => toggleSymptom(symptom)}
                    className={`px-3 py-1.5 rounded-full text-sm transition-all ${
                      selectedSymptoms.includes(symptom)
                        ? "bg-cyan-500/20 text-cyan-400 border border-cyan-500/40"
                        : "bg-white/5 text-gray-400 border border-white/10 hover:bg-white/10"
                    }`}
                  >
                    {selectedSymptoms.includes(symptom) && "✓ "}
                    {symptom}
                  </button>
                ))}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-4">
              <button
                onClick={handleAnalyze}
                disabled={
                  isAnalyzing || (!symptomText && selectedSymptoms.length === 0)
                }
                className="flex-1 py-3.5 px-6 rounded-xl font-medium text-white bg-gradient-to-r from-cyan-600 to-cyan-500 hover:from-cyan-500 hover:to-cyan-400 disabled:opacity-40 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2"
              >
                {isAnalyzing ? (
                  <>
                    <div className="spinner !w-5 !h-5"></div>
                    Analyzing...
                  </>
                ) : (
                  "Analyze Symptoms"
                )}
              </button>
              <button
                onClick={handleClear}
                disabled={isAnalyzing}
                className="py-3.5 px-6 rounded-xl font-medium text-gray-400 bg-white/5 border border-white/10 hover:bg-white/10 transition"
              >
                Clear
              </button>
            </div>
          </div>

          {/* Results Section - 2 columns */}
          <div className="lg:col-span-2">
            {result ? (
              <div className="p-6 rounded-xl bg-white/[0.02] border border-white/5 animate-in sticky top-24">
                <h2 className="text-lg font-medium text-white mb-6">
                  Analysis Results
                </h2>

                {/* AI Explanation at Top */}
                <div className="mb-6">
                  <p className="text-xs text-gray-500 uppercase tracking-wider mb-2">
                    AI Analysis
                  </p>
                  <p className="text-sm text-gray-300 leading-relaxed">
                    {result.explanation}
                  </p>
                </div>

                {/* Predicted Condition */}
                <div className="mb-6">
                  <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">
                    Suggested Condition
                  </p>
                  <h3 className="text-2xl font-semibold gradient-text">
                    {result.condition}
                  </h3>
                  <p className="text-sm text-gray-400 mt-2">
                    {result.description}
                  </p>
                </div>

                {/* Confidence */}
                <div className="mb-6">
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-gray-400">Confidence Level</span>
                    <span className="text-white font-medium">
                      {Math.round(result.confidence * 100)}%
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-gray-800 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-cyan-500 to-purple-500 rounded-full transition-all duration-700"
                      style={{ width: `${result.confidence * 100}%` }}
                    />
                  </div>
                </div>

                {/* Urgency */}
                <div
                  className={`p-4 rounded-lg mb-6 border ${getUrgencyInfo(result.urgency).bgColor}`}
                >
                  <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">
                    Priority Level
                  </p>
                  <p
                    className={`font-medium ${getUrgencyInfo(result.urgency).color}`}
                  >
                    {getUrgencyInfo(result.urgency).label}
                  </p>
                  <p className="text-sm text-gray-400 mt-2">
                    {getUrgencyInfo(result.urgency).advice}
                  </p>
                </div>

                {/* Recommended Specialist */}
                <div className="p-4 rounded-lg bg-white/5 mb-6">
                  <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">
                    Recommended Specialist
                  </p>
                  <p className="font-medium text-white">{result.doctorType}</p>
                </div>

                {/* Key Symptoms Identified */}
                {result.topSymptomMatches.length > 0 && (
                  <div className="mb-6">
                    <p className="text-xs text-gray-500 uppercase tracking-wider mb-2">
                      Key Symptoms Identified
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {result.topSymptomMatches.map((symptom, i) => (
                        <span
                          key={i}
                          className="px-2 py-1 rounded bg-cyan-500/10 text-cyan-400 text-xs"
                        >
                          {symptom}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Other Possibilities */}
                {result.allPredictions.length > 1 && (
                  <div className="mb-6">
                    <p className="text-xs text-gray-500 uppercase tracking-wider mb-2">
                      Other Possible Conditions
                    </p>
                    <div className="space-y-2">
                      {result.allPredictions.slice(1, 4).map((pred, i) => (
                        <div key={i} className="flex justify-between text-sm">
                          <span className="text-gray-400">{pred.disease}</span>
                          <span className="text-gray-500">
                            {Math.round(pred.probability * 100)}%
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Actions */}
                <div className="pt-4 border-t border-white/5 space-y-3">
                  <Link
                    href="/appointments"
                    className="block w-full py-3 px-4 rounded-lg text-center font-medium text-white bg-gradient-to-r from-cyan-600 to-cyan-500 hover:from-cyan-500 hover:to-cyan-400 transition"
                  >
                    Book Consultation with {result.doctorType}
                  </Link>
                  <button
                    onClick={async () => {
                      if (!result) return;
                      try {
                        await saveAssessmentOffline({
                          symptomText,
                          selectedSymptoms,
                          predictedCondition: result.condition,
                          confidence: result.confidence,
                          urgency: result.urgency,
                          recommendedDoctorType: result.doctorType,
                          aiExplanation: result.explanation,
                          topSymptomMatches: result.topSymptomMatches,
                        });
                        alert(
                          "Assessment saved to history! You can view it offline.",
                        );
                      } catch (error) {
                        console.error("Failed to save assessment:", error);
                        alert("Failed to save assessment. Please try again.");
                      }
                    }}
                    className="block w-full py-3 px-4 rounded-lg text-center font-medium text-gray-400 bg-white/5 border border-white/10 hover:bg-white/10 transition"
                  >
                    Save to History
                  </button>
                </div>

                {/* Disclaimer */}
                <p className="text-xs text-gray-500 mt-6 p-3 rounded-lg bg-white/5">
                  This is AI-generated guidance and should not replace
                  professional medical advice. Please consult a healthcare
                  provider for diagnosis and treatment.
                </p>
              </div>
            ) : (
              <div className="p-8 rounded-xl bg-white/[0.02] border border-white/5 text-center sticky top-24">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-cyan-500/20 to-purple-500/20 flex items-center justify-center mx-auto mb-4">
                  <svg
                    className="w-8 h-8 text-cyan-400"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1.5}
                      d="M9.75 3.104v5.714a2.25 2.25 0 01-.659 1.591L5 14.5M9.75 3.104c-.251.023-.501.05-.75.082m.75-.082a24.301 24.301 0 014.5 0m0 0v5.714c0 .597.237 1.17.659 1.591L19.8 15.3M14.25 3.104c.251.023.501.05.75.082M19.8 15.3l-1.57.393A9.065 9.065 0 0112 15a9.065 9.065 0 00-6.23.693L5 14.5m14.8.8l1.402 1.402c1.232 1.232.65 3.318-1.067 3.611A48.309 48.309 0 0112 21c-2.773 0-5.491-.235-8.135-.687-1.718-.293-2.3-2.379-1.067-3.61L5 14.5"
                    />
                  </svg>
                </div>
                <h3 className="text-lg font-medium text-white mb-2">
                  Ready to Analyze
                </h3>
                <p className="text-sm text-gray-400 mb-6">
                  Describe your symptoms or select from common symptoms, then
                  click "Analyze" to get AI-powered health guidance.
                </p>
                <div className="text-left p-4 rounded-lg bg-white/5">
                  <p className="text-xs text-gray-500 uppercase tracking-wider mb-3">
                    Tips for Better Results
                  </p>
                  <ul className="text-sm text-gray-400 space-y-2">
                    <li>• Describe symptoms in detail</li>
                    <li>• Include duration and severity</li>
                    <li>• Mention any related symptoms</li>
                    <li>• Note any recent health changes</li>
                  </ul>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
