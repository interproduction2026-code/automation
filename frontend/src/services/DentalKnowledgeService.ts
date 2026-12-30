export interface KnowledgeLookupResult {
  answered: boolean;
  text: string;
}

/**
 * Safe dental information helper for MOCK AI MODE (English & Tamil).
 * Returns `answered: false` when the question is unknown so the chatbot
 * escalates to Dr. Jeba Alan instead of guessing.
 */
export function lookupDentalAnswer(question: string, language: 'en' | 'ta'): KnowledgeLookupResult {
  const lower = question.toLowerCase();

  if (language === 'ta') {
    if (/துலக்க|பல் துலக்கு|பிரஷ்/.test(question)) {
      return {
        answered: true,
        text: 'பொதுவாக ஒரு நாளைக்கு இரண்டு முறை (காலை மற்றும் இரவு) ஃப்ளோரைடு பற்பசையுடன் மென்மையான பிரஷ் கொண்டு 2 நிமிடங்கள் பல் துலக்குவது நல்லது. தினமும் ஒருமுறை ஃப்ளோஸ் செய்வதும் ஈறு ஆரோக்கியத்திற்கு உதவும்.\n\nகுறிப்பு: இது பொதுவான தகவல் மட்டுமே; நேரடி ஆலோசனைக்கு SHINE ARK Dental Clinic-ஐ அணுகவும்.',
      };
    }
    if (/வேர் சிகிச்சை|ரூட் கெனால்/.test(question)) {
      return {
        answered: true,
        text: 'ரூட் கெனால் (Root Canal) சிகிச்சை என்பது பல்லின் உள்ளே பாதிக்கப்பட்ட பகுதியைச் சுத்தம் செய்து, பல்லைப் பாதுகாக்கும் செயல்முறையாகும். இது பொதுவாக பல்லை எடுக்காமல் காப்பாற்ற உதவும்.\n\nகுறிப்பு: உங்கள் பல்லின் நிலைக்கு ஏற்ப Dr. Jeba Alan நேரடியாக ஆலோசனை வழங்குவார்.',
      };
    }
    if (/வலி|கூச்சம்|சென்சிட்டிவிட்டி/.test(question)) {
      return {
        answered: true,
        text: 'பல் வலி அல்லது கூச்சம் ஈறு விலகுதல், சொத்தை அல்லது எனாமல் தேய்மானம் போன்ற காரணங்களால் ஏற்படலாம். மிகவும் குளிர்/சூடான உணவுகளைத் தவிர்த்து, மென்மையாகப் பல் துலக்குங்கள்.\n\nவலி தொடர்ந்தால், SHINE ARK Dental Clinic-இல் Dr. Jeba Alan அவர்களிடம் பரிசோதனை செய்துகொள்வது நல்லது.',
      };
    }
    return { answered: false, text: '' };
  }

  if (/brush|brushing|how many times/.test(lower)) {
    return {
      answered: true,
      text: 'Most dentists recommend brushing twice a day (morning and before bed) for about 2 minutes using a soft-bristled toothbrush and fluoride toothpaste, and flossing once daily.',
    };
  }
  if (/root canal|rct/.test(lower)) {
    return {
      answered: true,
      text: 'A root canal treatment cleans and disinfects the inside of a tooth whose inner tissue is inflamed or infected, then seals it to save the tooth and relieve discomfort.',
    };
  }
  if (/tooth pain|toothache|sensitivity|sensitive/.test(lower)) {
    return {
      answered: true,
      text: 'Tooth sensitivity or pain can happen due to worn enamel, receding gums, or a cavity. Using toothpaste for sensitive teeth and avoiding very hot/cold foods may help temporarily. Please consult Dr. Jeba Alan if it persists.',
    };
  }
  if (/toothpaste|mouthwash|oral care|hygiene|floss/.test(lower)) {
    return {
      answered: true,
      text: 'Good daily oral care includes brushing twice daily with fluoride toothpaste, flossing once a day, gentle tongue cleaning, and routine check-ups every 6 months.',
    };
  }
  if (/gum|bleeding gum|gingivitis/.test(lower)) {
    return {
      answered: true,
      text: 'Gentle brushing along the gumline and daily flossing help keep gums healthy. If your gums bleed frequently, feel swollen, or stay tender, a check-up with Dr. Jeba Alan is recommended.',
    };
  }
  if (/extraction|pull|remove tooth|wisdom/.test(lower)) {
    return {
      answered: true,
      text: 'A tooth extraction (including wisdom teeth) removes a damaged or impacted tooth. Afterward, rest, eat soft foods for a few days, and follow your dentist’s aftercare instructions.',
    };
  }
  if (/implant/.test(lower)) {
    return {
      answered: true,
      text: 'A dental implant is a biocompatible post placed in the jawbone to support a replacement tooth. Dr. Jeba Alan evaluates suitability during a consultation.',
    };
  }
  if (/braces|aligner|orthodontic/.test(lower)) {
    return {
      answered: true,
      text: 'Braces and clear aligners gradually align teeth to improve bite, comfort, and ease of cleaning. An orthodontic consultation determines the best plan and duration.',
    };
  }
  if (/appointment|prepare|first visit/.test(lower)) {
    return {
      answered: true,
      text: 'Arrive about 10 minutes early, bring any prior X-rays or reports if available, and share your current medications or allergies with the clinic team.',
    };
  }

  return { answered: false, text: '' };
}

export function answerDentalQuestionLocal(question: string, language: 'en' | 'ta'): string {
  const res = lookupDentalAnswer(question, language);
  return res.answered
    ? res.text
    : 'Thank you for your question. Our doctor will review this and get back to you shortly.';
}
