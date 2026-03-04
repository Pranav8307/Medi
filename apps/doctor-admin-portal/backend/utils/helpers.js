import bcrypt from 'bcryptjs';

export const hashPassword = async (password) => {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(password, salt);
};

export const comparePassword = async (password, hashedPassword) => {
  return bcrypt.compare(password, hashedPassword);
};

export const validateEmail = (email) => {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email);
};

export const generateSuccessResponse = (message, data = null, statusCode = 200) => {
  return {
    success: true,
    message,
    data,
    statusCode,
  };
};

export const generateErrorResponse = (message, statusCode = 400, data = null) => {
  return {
    success: false,
    message,
    data,
    statusCode,
  };
};

export const calculateAverageRating = (reviews) => {
  if (reviews.length === 0) return 0;
  const sum = reviews.reduce((acc, review) => acc + review.rating, 0);
  return (sum / reviews.length).toFixed(1);
};

export const getMonthlyStats = (appointments, key = 'createdAt') => {
  const stats = {};
  appointments.forEach((apt) => {
    const month = new Date(apt[key]).toLocaleString('default', { month: 'short' });
    stats[month] = (stats[month] || 0) + 1;
  });
  return stats;
};

/**
 * AI Risk Scoring Engine
 * Calculates health risk score based on vital signs and health metrics
 * Returns score 0-100 with risk level categorization
 */
export const calculateHealthScore = (healthData) => {
  let score = 100; // Start with perfect score, deduct for risk factors

  const {
    bloodPressure = { systolic: 0, diastolic: 0 },
    heartRate = 0,
    temperature = 0,
    bloodSugar = 0,
    bmi = 0,
    weight = 0,
    height = 0,
  } = healthData;

  // Blood Pressure Risk Assessment (Normal: 120/80)
  const { systolic = 0, diastolic = 0 } = bloodPressure;
  
  if (systolic > 180 || diastolic > 120) {
    score -= 30; // Critical hypertension
  } else if (systolic > 160 || diastolic > 100) {
    score -= 20; // High hypertension
  } else if (systolic > 140 || diastolic > 90) {
    score -= 10; // Elevated
  } else if (systolic < 90 || diastolic < 60) {
    score -= 8; // Low blood pressure
  }

  // Heart Rate Risk Assessment (Normal: 60-100)
  if (heartRate > 120 || heartRate < 40) {
    score -= 15; // Abnormal
  } else if (heartRate > 100 || heartRate < 50) {
    score -= 8; // Elevated/Low
  }

  // Temperature Risk Assessment (Normal: 98.6°F / 37°C)
  if (temperature > 103 || temperature < 95) {
    score -= 20; // Danger zone
  } else if (temperature > 101 || temperature < 96) {
    score -= 10; // Fever/Hypothermia
  }

  // Blood Sugar Risk Assessment (Normal fasting: 70-100 mg/dL)
  if (bloodSugar > 300 || bloodSugar < 70) {
    score -= 25; // Severe risk
  } else if (bloodSugar > 250 || bloodSugar < 80) {
    score -= 15; // High risk
  } else if (bloodSugar > 200 || bloodSugar < 90) {
    score -= 8; // Elevated/Low
  }

  // BMI Risk Assessment
  if (bmi > 0) {
    if (bmi < 18.5 || bmi > 40) {
      score -= 12; // Underweight or obese
    } else if (bmi < 20 || bmi > 30) {
      score -= 6; // Overweight
    }
  }

  // Ensure score stays in 0-100 range
  score = Math.max(0, Math.min(100, score));

  // Determine risk level
  let riskLevel = 'Low';
  if (score < 30) {
    riskLevel = 'High';
  } else if (score < 60) {
    riskLevel = 'Medium';
  } else {
    riskLevel = 'Low';
  }

  return {
    healthScore: Math.round(score),
    riskLevel,
    scoreBreakdown: {
      bloodPressureRisk: calculateBPRisk(systolic, diastolic),
      heartRateRisk: calculateHRRisk(heartRate),
      temperatureRisk: calculateTempRisk(temperature),
      bloodSugarRisk: calculateBSRisk(bloodSugar),
      bmiRisk: calculateBMIRisk(bmi),
    },
  };
};

/**
 * Helper functions for detailed risk assessment
 */
const calculateBPRisk = (systolic, diastolic) => {
  if (systolic > 180 || diastolic > 120) return 'Critical';
  if (systolic > 160 || diastolic > 100) return 'High';
  if (systolic > 140 || diastolic > 90) return 'Elevated';
  if (systolic < 90 || diastolic < 60) return 'Low';
  return 'Normal';
};

const calculateHRRisk = (heartRate) => {
  if (heartRate > 120 || heartRate < 40) return 'Abnormal';
  if (heartRate > 100 || heartRate < 50) return 'Elevated';
  return 'Normal';
};

const calculateTempRisk = (temperature) => {
  if (temperature > 103 || temperature < 95) return 'Danger';
  if (temperature > 101 || temperature < 96) return 'Warning';
  return 'Normal';
};

const calculateBSRisk = (bloodSugar) => {
  if (bloodSugar > 300 || bloodSugar < 70) return 'Severe';
  if (bloodSugar > 250 || bloodSugar < 80) return 'High';
  if (bloodSugar > 200 || bloodSugar < 90) return 'Elevated';
  return 'Normal';
};

const calculateBMIRisk = (bmi) => {
  if (bmi <= 0) return 'Unknown';
  if (bmi < 18.5 || bmi > 40) return 'High Risk';
  if (bmi < 20 || bmi > 30) return 'Overweight';
  return 'Normal';
};

/**
 * Generate AI health summary based on health data
 */
export const generateHealthSummary = (healthData, riskLevel) => {
  const summaries = [];
  const { bloodPressure = {}, heartRate = 0, bloodSugar = 0, bmi = 0 } = healthData;
  const { systolic = 0, diastolic = 0 } = bloodPressure;

  // Blood Pressure Summary
  if (systolic > 140 || diastolic > 90) {
    summaries.push(`⚠️ High blood pressure detected (${systolic}/${diastolic}). Immediate lifestyle changes and medication review recommended.`);
  } else if (asis < 90 || diastolic < 60) {
    summaries.push(`⚠️ Low blood pressure detected. Medical attention advised.`);
  }

  // Blood Sugar Summary
  if (bloodSugar > 250 || bloodSugar < 80) {
    summaries.push(`⚠️ Abnormal blood sugar levels detected (${bloodSugar} mg/dL). Dietary adjustments and monitoring essential.`);
  }

  // Heart Rate Summary
  if (heartRate > 100) {
    summaries.push(`⚠️ Elevated heart rate (${heartRate} bpm). Stress management and rest recommended.`);
  } else if (heartRate < 50 && heartRate > 0) {
    summaries.push(`⚠️ Low heart rate (${heartRate} bpm). Medical evaluation recommended.`);
  }

  // BMI Summary
  if (bmi > 30 && bmi <= 40) {
    summaries.push(`⚠️ Overweight status (BMI: ${bmi.toFixed(1)}). Exercise and dietary modifications recommended.`);
  } else if (bmi > 40) {
    summaries.push(`🚨 Obesity detected (BMI: ${bmi.toFixed(1)}). Urgent medical consultation recommended.`);
  }

  // Risk Level Summary
  if (riskLevel === 'High') {
    summaries.push(`🚨 Overall risk level is HIGH. Frequent monitoring and immediate medical intervention recommended.`);
  } else if (riskLevel === 'Medium') {
    summaries.push(`⚠️ Overall risk level is MEDIUM. Enhanced monitoring and preventive measures recommended.`);
  }

  // Add positive note
  if (summaries.length === 0) {
    summaries.push(`✅ Vitals within normal range. Continue regular health monitoring and maintain healthy lifestyle.`);
  }

  return summaries.join('\n\n');
};
