// Hospital Management System - AI Simulated Engine
// Handles Chatbot, Symptom Checker, OCR, and Report Summarization.

const AIService = {
  // 1. AI Symptom Checker & Disease Predictor
  checkSymptoms(query) {
    const cleanQuery = query.toLowerCase();
    let bestMatch = null;
    let maxMatchCount = 0;

    // Search keywords in symptom database
    for (const key in window.AI_SYMPTOM_DB) {
      const category = window.AI_SYMPTOM_DB[key];
      let matchCount = 0;
      category.keywords.forEach(keyword => {
        if (cleanQuery.includes(keyword)) {
          matchCount++;
        }
      });

      if (matchCount > maxMatchCount) {
        maxMatchCount = matchCount;
        bestMatch = {
          category: key,
          ...category
        };
      }
    }

    if (bestMatch && maxMatchCount > 0) {
      // Scale probability based on how many keywords matched
      const matchedRatio = Math.min(maxMatchCount / 3, 1.0);
      const predictions = bestMatch.predictions.map(p => {
        const baseProb = parseInt(p.probability);
        const adjustedProb = Math.round(baseProb * matchedRatio);
        return {
          ...p,
          probability: `${Math.max(adjustedProb, 10)}%`
        };
      });

      // Sort predictions by probability
      predictions.sort((a, b) => parseInt(b.probability) - parseInt(a.probability));

      return {
        matched: true,
        category: bestMatch.category,
        specialty: bestMatch.specialty,
        predictions: predictions,
        medicines: bestMatch.medicines,
        advice: bestMatch.advice
      };
    }

    // Fallback if no symptoms matched
    return {
      matched: false,
      category: "general",
      specialty: "General Medicine",
      predictions: [
        { disease: "Undetermined Mild Viral Infection", probability: "50%", severity: "Low" },
        { disease: "Stress-Related Somatic Symptoms", probability: "30%", severity: "Low" }
      ],
      medicines: [
        { name: "Multivitamin Supplements", dose: "1 capsule daily", purpose: "General wellness" },
        { name: "Hydration Salts (ORS)", dose: "As needed in water", purpose: "Electrolyte replenishment" }
      ],
      advice: "We could not find specific matches for your symptoms. Please rest, stay hydrated, and consult a General Practitioner if symptoms persist or worsen."
    };
  },

  // 2. AI Chatbot Medical Assistant
  getResponse(message) {
    const input = message.toLowerCase();
    
    // Check if user is asking about symptoms directly
    const symptomKeywords = ["pain", "cough", "fever", "headache", "ache", "sore", "tired", "vomit", "dizzy", "nausea", "rash", "itch", "breath"];
    const containsSymptom = symptomKeywords.some(kw => input.includes(kw));

    if (containsSymptom) {
      const results = this.checkSymptoms(message);
      let response = `Based on the symptoms you mentioned, my diagnostic analysis suggests a possible match for **${results.predictions[0].disease}** (Confidence: ${results.predictions[0].probability}, Severity: ${results.predictions[0].severity}). <br/><br/>`;
      
      response += `I recommend booking a consultation with a specialist in **${results.specialty}**. <br/><br/>`;
      response += `**Suggested Action Plan:**<br/>${results.advice}<br/><br/>`;
      response += `**Precautionary Medicines:**<br/>`;
      results.medicines.forEach(med => {
        response += `• *${med.name}* (${med.dose}) - ${med.purpose}<br/>`;
      });
      return response;
    }

    // General query replies
    if (input.includes("hello") || input.includes("hi") || input.includes("hey")) {
      return "Hello! I am your AI Medical Assistant. How can I help you today? You can describe symptoms you're feeling, ask about doctors, or request advice on general wellness.";
    }

    if (input.includes("appointment") || input.includes("book")) {
      return "To book an appointment, please head over to the **Book Appointment** tab in your dashboard, select a specialist, date, and time slot. Let me know if you want me to recommend a specialty based on how you feel!";
    }

    if (input.includes("billing") || input.includes("invoice") || input.includes("cost") || input.includes("pay")) {
      return "You can view and pay your invoices from the **Billing** section of your Patient Dashboard. We accept credit cards, insurance claims, and bank transfers online.";
    }

    if (input.includes("doctor") || input.includes("specialist")) {
      return "Our hospital features highly qualified specialists in **Cardiology, Pediatrics, Neurology, Orthopedics, and General Medicine**. You can check their availability in the doctor portal.";
    }

    if (input.includes("thank") || input.includes("thanks")) {
      return "You're very welcome! Stay healthy. If you have any other questions or need further diagnostic screening, feel free to ask.";
    }

    // Default conversational responses
    return "I appreciate you sharing that. As your AI health assistant, I recommend describing any symptoms you're feeling (e.g. 'I have chest pain and shortness of breath') so I can run a diagnostic symptom check, or ask me about booking appointments, doctors, or bills.";
  },

  // 3. Simulated Prescription OCR Parser
  // Returns structured prescription metadata from simulated files
  parsePrescriptionOCR(fileName, textContent = "") {
    // If textContent is provided, try to extract, otherwise check standard files
    let result = {
      doctorName: "Dr. Elena Rostova",
      clinicName: "City General Hospital - Outpatient Clinic",
      patientName: "John Doe",
      date: new Date().toLocaleDateString(),
      drugs: [
        { name: "Amoxicillin 500mg", dose: "1 capsule", frequency: "Three times daily", duration: "7 days" },
        { name: "Ibuprofen 400mg", dose: "1 tablet", frequency: "Every 6 hours as needed for pain", duration: "5 days" }
      ],
      instructions: "Take antibiotics with food. Finish the entire course even if feeling better.",
      confidence: "98.4%"
    };

    const fn = fileName.toLowerCase();
    if (fn.includes("carter") || fn.includes("cardio") || textContent.toLowerCase().includes("carter")) {
      result = {
        doctorName: "Dr. Alexander Carter",
        clinicName: "Apex Cardiology Center",
        patientName: "Jane Smith",
        date: new Date().toLocaleDateString(),
        drugs: [
          { name: "Atorvastatin 20mg", dose: "1 tablet", frequency: "Once daily at bedtime", duration: "30 days" },
          { name: "Lisinopril 10mg", dose: "1 tablet", frequency: "Once daily in the morning", duration: "30 days" }
        ],
        instructions: "Monitor blood pressure weekly. Report any muscle pain immediately.",
        confidence: "96.8%"
      };
    } else if (fn.includes("pediatric") || fn.includes("jenkins") || textContent.toLowerCase().includes("jenkins")) {
      result = {
        doctorName: "Dr. Sarah Jenkins",
        clinicName: "St. Jude Kids Care",
        patientName: "Bobby Doe (Minor)",
        date: new Date().toLocaleDateString(),
        drugs: [
          { name: "Amoxicillin Oral Suspension 250mg/5mL", dose: "5 mL", frequency: "Every 12 hours", duration: "10 days" },
          { name: "Acetaminophen Drops 160mg/5mL", dose: "2.5 mL", frequency: "Every 4 hours as needed for fever", duration: "3 days" }
        ],
        instructions: "Shake suspension well before using. Keep refrigerated.",
        confidence: "99.1%"
      };
    }

    return result;
  },

  // 4. AI Medical Report Summarizer
  // Simulates clinical summary of lab/blood/radiology reports
  summarizeReport(fileName, fileText = "") {
    const fn = fileName.toLowerCase();
    const content = fileText.toLowerCase();

    // Default Blood Panel summary
    let summary = {
      reportType: "Comprehensive Metabolic Panel (CMP)",
      date: new Date().toLocaleDateString(),
      vitals: { BP: "122/80 mmHg", Pulse: "72 bpm", Temp: "98.6 °F" },
      abnormalities: [
        { test: "Total Cholesterol", value: "245 mg/dL", range: "< 200 mg/dL", status: "High" },
        { test: "LDL Cholesterol", value: "155 mg/dL", range: "< 100 mg/dL", status: "High" },
        { test: "Vitamin D, 25-Hydroxy", value: "18 ng/mL", range: "30 - 100 ng/mL", status: "Low" }
      ],
      clinicalSummary: "Patient exhibits elevated total and LDL cholesterol levels (hyperlipidemia), which increases long-term cardiovascular risk. Vitamin D levels are severely deficient. Kidney and liver functions are within normal physiological parameters. Blood glucose is stable.",
      recommendations: [
        "Initiate low-saturated fat diet (Mediterranean-style) and daily aerobic exercise for 30 minutes.",
        "Supplement with Cholecalciferol (Vitamin D3) 2000 IU daily for 8 weeks, then recheck levels.",
        "Schedule follow-up lipid profile check in 12 weeks."
      ],
      aiCertainty: "95%"
    };

    if (fn.includes("ecg") || fn.includes("cardiac") || content.includes("ecg") || content.includes("heart")) {
      summary = {
        reportType: "Electrocardiogram (ECG) Analysis",
        date: new Date().toLocaleDateString(),
        vitals: { BP: "135/88 mmHg", Pulse: "58 bpm", Temp: "98.4 °F" },
        abnormalities: [
          { test: "Heart Rate", value: "58 bpm", range: "60 - 100 bpm", status: "Mild Bradycardia" },
          { test: "PR Interval", value: "210 ms", range: "120 - 200 ms", status: "Mildly Prolonged" }
        ],
        clinicalSummary: "ECG strip indicates normal sinus rhythm with mild resting bradycardia (58 bpm), which is common in athletic or resting individuals. The PR interval is at the upper limit (210 ms), suggesting a borderline first-degree AV block. No ST-segment elevations or depressions noted, ruling out acute ischemic distress.",
        recommendations: [
          "Correlate clinically with symptoms of dizziness or syncope.",
          "Avoid high doses of beta-blockers or calcium channel blockers without clinical supervision.",
          "Routine cardiology review in 6 months."
        ],
        aiCertainty: "97%"
      };
    } else if (fn.includes("urine") || fn.includes("urinalysis") || content.includes("urine") || content.includes("kidney")) {
      summary = {
        reportType: "Urinalysis Lab Report",
        date: new Date().toLocaleDateString(),
        vitals: { BP: "118/76 mmHg", Pulse: "78 bpm", Temp: "99.1 °F" },
        abnormalities: [
          { test: "Leukocyte Esterase", value: "Trace", range: "Negative", status: "Abnormal" },
          { test: "Bacteria", value: "Moderate", range: "None", status: "Abnormal" },
          { test: "White Blood Cells", value: "10-15 /hpf", range: "< 5 /hpf", status: "Elevated" }
        ],
        clinicalSummary: "Laboratory results indicate significant bacteriuria and pyuria, strongly suggestive of a mild lower Urinary Tract Infection (UTI). Nitrite is negative, and red blood cells are within normal limits. Renal clearance is healthy.",
        recommendations: [
          "Increase oral hydration intake to flush urinary system.",
          "Consult with General Practitioner regarding a short course of oral antibiotics (e.g., Nitrofurantoin).",
          "Follow up if fever or flank pain develops."
        ],
        aiCertainty: "94%"
      };
    }

    return summary;
  }
};

// Export to global scope
window.AIService = AIService;
