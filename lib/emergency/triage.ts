export interface EmergencyScenario {
  id: string;
  title: string;
  hindiTitle: string;
  category: 'medical' | 'police' | 'fire' | 'blood' | 'women_child' | 'mental_health' | 'civic_utility' | 'animal';
  keywords: string[];
  severity: 'critical' | 'high' | 'moderate';
  primaryHotlines: {
    number: string;
    label: string;
    badge: string;
    color: string;
  }[];
  immediateGuidance: {
    step: string;
    description: string;
  }[];
  whatToTellOperator: string[];
  suggestedContactIds: string[];
  goldenHourTip: string;
}

export const EMERGENCY_SCENARIOS: EmergencyScenario[] = [
  {
    id: 'road-accident',
    title: 'Road Accident / Crash / Severe Trauma',
    hindiTitle: 'सड़क दुर्घटना / एक्सीडेंट / गंभीर चोट',
    category: 'medical',
    severity: 'critical',
    keywords: [
      'accident', 'crash', 'road accident', 'car accident', 'bike crash', 'hit and run',
      'chot', 'injury', 'trauma', 'bleeding', 'fracture', 'head injury', 'behoshi',
      'unconscious', 'khoon nikal raha', 'ambulance', 'pcr', 'collision', 'truck accident'
    ],
    primaryHotlines: [
      { number: '108', label: 'Ambulance Service', badge: 'Free Medical 24x7', color: 'bg-emerald-600' },
      { number: '112', label: 'National Police Dispatch', badge: 'Immediate PCR', color: 'bg-blue-600' },
      { number: '1033', label: 'National Highway Helpline', badge: 'Towing & Crane', color: 'bg-amber-600' },
    ],
    immediateGuidance: [
      {
        step: '1. Ensure Scene Safety',
        description: 'Park your vehicle safely with hazard lights on. Put stones or warning triangles 20m before the crash site to prevent secondary collisions.',
      },
      {
        step: '2. Call 108 & 112 Instantly',
        description: 'Call 108 for ambulance and 112 for police. State exact highway milestone, road name, or nearby landmark.',
      },
      {
        step: '3. Do NOT Move Victim Abruptly',
        description: 'If spinal or neck injury is suspected, DO NOT pull the neck or remove a tight helmet forcefully. Apply clean cloth pressure to severe bleeding wounds.',
      },
      {
        step: '4. Legal Protection (Good Samaritan)',
        description: 'Under Supreme Court guidelines, anyone helping an accident victim is legally protected from police harassment and does not need to pay hospital deposit.',
      },
    ],
    whatToTellOperator: [
      'Exact road name, kilometer stone, or nearest landmark (petrol pump, toll plaza, bridge)',
      'Number of victims and whether any are trapped inside the vehicle',
      'Consciousness status (breathing, unconscious, heavy bleeding)',
    ],
    suggestedContactIds: ['nat-108', 'nat-112', 'idr-my-hosp', 'idr-traffic', 'bhp-aiims', 'mum-kem-hosp', 'blr-victoria', 'del-aiims-trauma'],
    goldenHourTip: 'The first 60 minutes after severe trauma are the "Golden Hour". Getting the patient to a multi-trauma hospital within this window triples survival chances.',
  },

  {
    id: 'cyber-fraud',
    title: 'Cyber Financial Fraud / Bank OTP Scam / Account Hack',
    hindiTitle: 'ऑनलाइन बैंक फ्रॉड / पैसे कट गए / साइबर अपराध',
    category: 'police',
    severity: 'critical',
    keywords: [
      'cyber', 'fraud', 'bank fraud', 'paise kat gaye', 'otp scam', 'upi fraud',
      'account hacked', 'credit card fraud', 'debit card', 'atm skimming', 'scam',
      'cheating', 'fake call', 'money deducted', 'lottery scam', 'phishing', 'cyber crime'
    ],
    primaryHotlines: [
      { number: '1930', label: 'National Cyber Crime Helpline', badge: 'Freeze Bank Tokens', color: 'bg-sky-600' },
      { number: '112', label: 'Police Control Room', badge: 'Local Crime Alert', color: 'bg-blue-600' },
    ],
    immediateGuidance: [
      {
        step: '1. Call 1930 Within Golden Hour',
        description: 'Dial 1930 immediately (within 2-3 hours). The national portal triggers a banking token hold across RBI partner gateways before scammers withdraw cash.',
      },
      {
        step: '2. Block Your Cards & Net Banking',
        description: 'Open your mobile banking app and freeze your debit/credit card and UPI IDs instantly, or call your bank\'s 24x7 lost card emergency number.',
      },
      {
        step: '3. Keep Transaction Proofs Ready',
        description: 'Note down: Bank Account No, Bank Name, Fraud Transaction UTR/Ref No, Time of debit, and the fraudulent mobile number/URL.',
      },
      {
        step: '4. Register at cybercrime.gov.in',
        description: 'File an official online FIR on the Ministry of Home Affairs national cyber crime portal (cybercrime.gov.in).',
      },
    ],
    whatToTellOperator: [
      'Your Bank Name & 16-digit Account / Card details',
      'Exact amount deducted and Time of transaction',
      'Transaction UTR or Reference number from the SMS alert',
      'The caller\'s mobile number or website link used',
    ],
    suggestedContactIds: ['nat-1930', 'nat-100', 'idr-police-cr', 'bhp-police-cr', 'mum-police-cr', 'blr-police-cr', 'del-police-cr'],
    goldenHourTip: 'In cyber financial fraud, the first 2 hours are the Golden Hour. Calling 1930 promptly gives a 70%+ chance of freezing the defrauded funds in inter-bank transfer.',
  },

  {
    id: 'heart-attack',
    title: 'Chest Pain / Heart Attack / Stroke / Breathlessness',
    hindiTitle: 'सीने में दर्द / हार्ट अटैक / स्ट्रोक / सांस फूलना',
    category: 'medical',
    severity: 'critical',
    keywords: [
      'heart', 'heart attack', 'chest pain', 'cardiac', 'stroke', 'saans', 'breathing',
      'chati me dard', 'heart pain', 'left arm pain', 'sweating', 'pulse drop',
      'bp low', 'asthma attack', 'breathlessness', 'paralysis face', 'speech slurred'
    ],
    primaryHotlines: [
      { number: '108', label: 'Cardiac Ambulance', badge: 'ALS Life Support', color: 'bg-emerald-600' },
      { number: '112', label: 'Emergency Response', badge: 'Fast Transit', color: 'bg-red-600' },
    ],
    immediateGuidance: [
      {
        step: '1. Rest in "W-Position"',
        description: 'Make the patient sit on the floor leaning against a wall with knees bent and supported. Do NOT let them walk or exert.',
      },
      {
        step: '2. Call 108 & Request ALS Ambulance',
        description: 'Ask specifically for an Advanced Life Support (ALS) ambulance with a defibrillator and oxygen cylinder.',
      },
      {
        step: '3. Loosen Constrictive Clothing',
        description: 'Loosen collars, ties, belts, and open windows to maximize fresh airflow. Reassure the patient to keep anxiety low.',
      },
      {
        step: '4. Check for FAST Stroke Signs',
        description: 'Face drooping, Arm weakness, Speech difficulty -> Time to call emergency hospital immediately (Door-to-balloon time matters).',
      },
    ],
    whatToTellOperator: [
      'Patient age, gender, and exact symptoms (crushing chest pain, arm pain, cold sweat)',
      'Whether the patient is conscious and breathing',
      'Exact home address, apartment floor, and landmark for ambulance navigation',
    ],
    suggestedContactIds: ['nat-108', 'idr-bombay-hosp', 'idr-medanta', 'bhp-aiims', 'mum-lilavati', 'blr-manipal', 'del-aiims-trauma'],
    goldenHourTip: 'Angioplasty or thrombolysis within 90 minutes of onset saves heart muscle from permanent necrosis. Rush directly to an emergency cardiac center with a 24x7 Cath Lab.',
  },

  {
    id: 'snake-bite',
    title: 'Snake Bite / Scorpion Sting / Poisoning',
    hindiTitle: 'सांप का काटना / बिच्छू का डंक / जहर का असर',
    category: 'medical',
    severity: 'critical',
    keywords: [
      'snake', 'snake bite', 'saap', 'scorpion', 'venom', 'poison', 'zeher',
      'insect bite', 'cobra', 'viper', 'krait', 'chemical ingestion', 'pesticide'
    ],
    primaryHotlines: [
      { number: '108', label: 'Govt Anti-Snake Venom Center', badge: 'ASV Treatment', color: 'bg-emerald-600' },
      { number: '1800-116-117', label: 'AIIMS Poison Info Centre', badge: 'Tox Protocol', color: 'bg-teal-600' },
    ],
    immediateGuidance: [
      {
        step: '1. DO NOT Cut, Suck, or Tourniquet',
        description: 'Never tie tight rubber bands or cut the wound — this stops circulation and causes gangrene. Wash gently with clean water.',
      },
      {
        step: '2. Immobilize the Bitten Limb',
        description: 'Keep the bitten limb still below heart level using a splint or loose bandage. Restrict movement to slow venom dispersion through the lymphatic system.',
      },
      {
        step: '3. Remove Rings & Tight Clothes',
        description: 'Remove bangles, rings, and watches before swelling begins.',
      },
      {
        step: '4. Rush to Govt District/Medical Hospital',
        description: 'Anti-Snake Venom (ASV) is available 24x7 free at Government Medical Colleges and District Hospitals (e.g. MY Hospital in Indore, Hamidia in Bhopal).',
      },
    ],
    whatToTellOperator: [
      'Time of bite and body part bitten (foot, hand, leg)',
      'Visible symptoms: local swelling, bleeding, drooping eyelids (ptosis), difficulty swallowing',
      'Snake appearance if seen safely (do NOT try to catch or kill the snake)',
    ],
    suggestedContactIds: ['nat-108', 'nat-poison', 'idr-my-hosp', 'idr-snake', 'bhp-hamidia', 'mum-kem-hosp', 'del-safdarjung'],
    goldenHourTip: 'Polyvalent Anti-Snake Venom (ASV) administered in a hospital within 2-4 hours neutralizes Cobra, Krait, Russell\'s Viper, and Saw-scaled Viper venom effectively.',
  },

  {
    id: 'women-distress',
    title: 'Women in Distress / Harassment / Stalking / Domestic Abuse',
    hindiTitle: 'महिला सुरक्षा / छेड़छाड़ / पीछा करना / घरेलू हिंसा',
    category: 'women_child',
    severity: 'high',
    keywords: [
      'women', 'harassment', 'stalking', 'eve teasing', 'domestic violence', 'molestation',
      'mahila', 'threat', 'assault', 'eve-teasing', 'picha kar raha', 'safety', 'danger',
      'female emergency', 'abuse', 'rape threat'
    ],
    primaryHotlines: [
      { number: '1091', label: 'Women Safety Helpline', badge: 'Confidential 24x7', color: 'bg-purple-600' },
      { number: '112', label: 'Police Quick Response', badge: 'PCR Dispatch', color: 'bg-blue-600' },
      { number: '181', label: 'Domestic Violence Relief', badge: 'Govt Support', color: 'bg-pink-600' },
    ],
    immediateGuidance: [
      {
        step: '1. Move to a Safe Crowded Public Area',
        description: 'Walk into the nearest open shop, metro station, petrol pump, or restaurant. Avoid dark alleys and deserted paths.',
      },
      {
        step: '2. Dial 1091 or 112 Immediately',
        description: 'Dial 1091 or 112. The call center dispatches the nearest female patrol van or local police interceptor.',
      },
      {
        step: '3. Share Live Location with Family',
        description: 'Share your WhatsApp or Google Maps 8-hour live location with 2-3 trusted contacts immediately.',
      },
      {
        step: '4. Scream or Raise an Audible Alarm',
        description: 'Do not hesitate to attract public attention or make loud phone calls to alert bystanders.',
      },
    ],
    whatToTellOperator: [
      'Your exact location and direction of movement',
      'Description of the harasser / vehicle registration number if visible',
      'Whether you are currently in immediate physical danger',
    ],
    suggestedContactIds: ['nat-1091', 'nat-100', 'nat-112', 'idr-police-cr', 'bhp-police-cr', 'mum-police-cr', 'del-police-cr'],
    goldenHourTip: 'Dial 112 or 1091 directly. Most Indian cities have dedicated women interceptor fleets (like Indore & Bhopal Sanjeevani/Urja desks) that arrive in 5-10 minutes.',
  },

  {
    id: 'fire-gas',
    title: 'Fire Outbreak / LPG Gas Cylinder Leakage',
    hindiTitle: 'आग लगना / एलपीजी गैस सिलेंडर रिसाव / धमाका',
    category: 'fire',
    severity: 'critical',
    keywords: [
      'fire', 'aag', 'gas leak', 'lpg', 'cylinder', 'gas smell', 'short circuit',
      'smoke', 'meter fire', 'explosion', 'building fire', 'dhuan', 'fire brigade'
    ],
    primaryHotlines: [
      { number: '101', label: 'Fire Brigade', badge: 'Emergency Rescue', color: 'bg-orange-600' },
      { number: '1906', label: 'LPG Emergency Helpline', badge: '24x7 Gas Leak', color: 'bg-red-600' },
      { number: '112', label: 'National Disaster Support', badge: 'Police & Evac', color: 'bg-blue-600' },
    ],
    immediateGuidance: [
      {
        step: '1. NO Sparks or Electric Switches',
        description: 'In gas leakage: DO NOT turn ON or OFF any electrical switch, fan, or light. Even a micro-spark can trigger an explosive vapor cloud ignition.',
      },
      {
        step: '2. Open Windows & Doors Wide',
        description: 'Create maximum ventilation so heavy LPG gas (heavier than air) dissipates quickly.',
      },
      {
        step: '3. Evacuate All Occupants Immediately',
        description: 'Guide all residents, children, and elderly outside. Use stairs, NEVER use elevators during a fire building evacuation.',
      },
      {
        step: '4. Call 101 & 1906 from Outside',
        description: 'Make all phone calls once you are in open air at a safe distance from the premises.',
      },
    ],
    whatToTellOperator: [
      'Complete building address, floor number, and landmark',
      'Nature of fire (electrical, LPG gas cylinder, chemicals, general)',
      'Whether any people or children are trapped inside',
    ],
    suggestedContactIds: ['nat-101', 'nat-lpg', 'idr-fire', 'bhp-fire', 'mum-fire', 'blr-fire', 'del-fire'],
    goldenHourTip: 'In building fires, smoke inhalation is deadlier than flames. Drop low to the floor where air is cooler and cover mouth with a damp cloth while escaping.',
  },

  {
    id: 'urgent-blood',
    title: 'Urgent Blood Required / Rare Blood Group / Platelets',
    hindiTitle: 'इमरजेंसी ब्लड की जरूरत / प्लेटलेट्स / खून चाहिए',
    category: 'blood',
    severity: 'high',
    keywords: [
      'blood', 'khoon', 'platelets', 'sdp', 'plasma', 'blood bank', 'red cross',
      'rare group', 'o negative', 'o-', 'ab negative', 'b negative', 'dengue platelets',
      'blood donor', 'transfusion', 'prbc'
    ],
    primaryHotlines: [
      { number: '104', label: 'National Blood Bank Helpline', badge: 'Central Registry', color: 'bg-rose-600' },
      { number: '1910', label: 'NACO Blood Locator', badge: 'Govt Verified', color: 'bg-red-600' },
    ],
    immediateGuidance: [
      {
        step: '1. Get Requisition Form from Doctor',
        description: 'Ensure you have the signed Blood Requisition Form mentioning Patient Name, Hospital Name, IPD No., Blood Group, and Component (PRBC / SDP / FFP).',
      },
      {
        step: '2. Call Local Red Cross Society First',
        description: 'District Red Cross Blood Banks maintain 24-hour donor lists and tested units across government & private hospital chains.',
      },
      {
        step: '3. Dial 104 for Inter-Bank Inventory',
        description: 'State Health Helpline 104 checks computerized live blood stock across all licensed blood centers in the district.',
      },
      {
        step: '4. Arrange Replacement Donors',
        description: 'Most blood banks require healthy replacement donors (age 18-60, weight 45kg+, hemoglobin 12.5g/dL+) to replenish stock.',
      },
    ],
    whatToTellOperator: [
      'Exact Blood Group (including Rh factor: positive or negative)',
      'Specific Component: Whole Blood, Packed Red Cells (PRBC), or Single Donor Platelets (SDP)',
      'Treating hospital name and units required urgently',
    ],
    suggestedContactIds: ['nat-104', 'idr-redcross-blood', 'idr-model-blood', 'bhp-redcross', 'mum-blood', 'blr-lions-blood', 'del-redcross'],
    goldenHourTip: 'For rare groups (O-, A-, B-, AB-), contact the Indian Red Cross Society immediately — they manage voluntary rare-donor WhatsApp and telephone registries.',
  },

  {
    id: 'mental-health',
    title: 'Mental Health Crisis / Suicide Prevention / Severe Panic',
    hindiTitle: 'मानसिक तनाव / पैनिक अटैक / आत्महत्या विचार / डिप्रेशन',
    category: 'mental_health',
    severity: 'high',
    keywords: [
      'mental', 'suicide', 'depression', 'panic', 'stress', 'anxiety', 'ghabrahat',
      'himmat toot rahi', 'lonely', 'breakdown', 'psychiatric', 'counseling',
      'suicidal', 'kill myself', 'crying', 'hopeless'
    ],
    primaryHotlines: [
      { number: '14416', label: 'Tele-MANAS (Govt of India)', badge: 'Free 24x7 Toll-Free', color: 'bg-indigo-600' },
      { number: '1800-891-4416', label: 'Tele-MANAS Alternate', badge: 'Trained Psychiatrists', color: 'bg-purple-600' },
      { number: '080-46110007', label: 'NIMHANS 24x7 Helpline', badge: 'Apex Mental Health', color: 'bg-teal-600' },
    ],
    immediateGuidance: [
      {
        step: '1. You Are NOT Alone — Help Is 100% Free',
        description: 'Call 14416 right now. Accredited clinical psychologists and counselors are available 24x7 to listen empathetically without judgment in multiple Indian languages.',
      },
      {
        step: '2. Ground Yourself (5-4-3-2-1 Rule)',
        description: 'Look around and name: 5 things you can see, 4 you can touch, 3 you can hear, 2 you can smell, and take 1 deep slow breath.',
      },
      {
        step: '3. Stay in a Safe Company',
        description: 'Call a friend, family member, or neighbor to sit with you. Delay any irreversible decision — emotional pain peaks and subsides.',
      },
    ],
    whatToTellOperator: [
      'How you are feeling right now and if you feel unsafe being alone',
      'Your preferred language (Hindi, English, regional)',
    ],
    suggestedContactIds: ['nat-telemanas', 'blr-nimhans'],
    goldenHourTip: 'Tele-MANAS (14416) is a free initiative launched under the National Mental Health Programme. Over 1,000 certified mental health professionals are on duty 24 hours a day.',
  },

  {
    id: 'injured-animal',
    title: 'Injured Animal / Stray Dog Hit / Cow Emergency',
    hindiTitle: 'सड़क पर घायल जानवर / कुत्ता एक्सीडेंट / गाय का इलाज',
    category: 'animal',
    severity: 'moderate',
    keywords: [
      'animal', 'dog', 'kutta', 'cow', 'injured animal', 'animal accident',
      'stray animal', 'bird rescue', 'cat', 'veterinary', 'animal ambulance',
      'pfa', 'spca', 'ghayal janwar'
    ],
    primaryHotlines: [
      { number: '1962', label: 'Toll-Free Animal Ambulance', badge: 'Govt Vet Helpline', color: 'bg-teal-600' },
      { number: '+91 98201 22602', label: 'National Wildlife & Animal Helpline', badge: '24x7 NGO', color: 'bg-emerald-600' },
    ],
    immediateGuidance: [
      {
        step: '1. Protect Animal from Traffic',
        description: 'Safely redirect traffic around the animal using a cardboard box, stones, or hazard signs. Do not endanger yourself on high-speed roads.',
      },
      {
        step: '2. Handle with Caution (Pain Biting)',
        description: 'Injured animals often bite out of fear or pain. Cover head loosely with a towel or cloth before touching, and lift using a sturdy bedsheet as a stretcher.',
      },
      {
        step: '3. Contact Local City Animal Ambulance',
        description: 'Call local PFA (Indore: 98260-55111, Bhopal: 94247-90000, Mumbai BSPCA: 022-24137518, Bangalore CUPA: 080-22947300).',
      },
    ],
    whatToTellOperator: [
      'Exact street landmark and city location where the animal is lying',
      'Type of animal (dog, cow, calf, bird) and visible injuries (broken leg, bleeding, unable to stand)',
    ],
    suggestedContactIds: ['nat-animal', 'idr-pfa-animal', 'bhp-animal', 'mum-bspca', 'blr-cupa', 'del-animal'],
    goldenHourTip: 'Never give human painkillers (like Paracetamol or Diclofenac) to dogs or cats — they are highly toxic and fatal to animals. Await veterinary guidance.',
  },

  {
    id: 'electric-shock',
    title: 'Electric Shock / Fallen High-Tension Wire / Transformer Sparking',
    hindiTitle: 'बिजली का करंट / टूटा हुआ तार / ट्रांसफार्मर में आग',
    category: 'civic_utility',
    severity: 'critical',
    keywords: [
      'electric', 'shock', 'current', 'wire', 'short circuit', 'transformer',
      'electric pole', 'fallen cable', 'sparking', 'electricity breakdown',
      'current lag gaya', 'bijli taar'
    ],
    primaryHotlines: [
      { number: '1912', label: 'Discom Electricity Breakdown', badge: 'Power Line Cut', color: 'bg-amber-600' },
      { number: '108', label: 'Medical Ambulance', badge: 'Cardiac Burn Care', color: 'bg-emerald-600' },
      { number: '101', label: 'Fire Service', badge: 'Electrical Fires', color: 'bg-orange-600' },
    ],
    immediateGuidance: [
      {
        step: '1. DO NOT Touch with Bare Hands',
        description: 'If the person is still in contact with the live current, do NOT touch them. Use a completely dry non-conductive wooden stick, PVC pipe, or rubber object.',
      },
      {
        step: '2. Shut Down Main Power Supply',
        description: 'Immediately turn off the main circuit breaker / MCB if safely accessible.',
      },
      {
        step: '3. Call 1912 to Cut Line Power',
        description: 'Call 1912 immediately to notify the substation engineer to remotely trip the feeder line.',
      },
      {
        step: '4. Check Breathing & Call 108',
        description: 'Electric shocks can cause cardiac arrest or ventricular fibrillation. If unconscious and not breathing, start CPR chest compressions immediately.',
      },
    ],
    whatToTellOperator: [
      'Exact pole number, transformer location, or colony address',
      'Whether a live wire is sparking on a road or touching a person/vehicle',
    ],
    suggestedContactIds: ['idr-mppkvvcl', 'bhp-discom', 'mum-best', 'blr-bescom', 'nat-108', 'nat-101'],
    goldenHourTip: 'Keep a minimum 10-meter (33 feet) distance from fallen high-voltage wires on roads, especially during rain, as current conducts through wet soil.',
  },
];

export function findMatchingScenario(query: string): EmergencyScenario | null {
  if (!query || query.trim().length < 2) return null;
  const q = query.toLowerCase().trim();

  let bestMatch: EmergencyScenario | null = null;
  let highestScore = 0;

  for (const scenario of EMERGENCY_SCENARIOS) {
    let score = 0;

    // Check direct keywords
    for (const kw of scenario.keywords) {
      if (q.includes(kw)) {
        score += kw.length >= 6 ? 10 : 5;
      }
    }

    // Check title / description matches
    if (scenario.title.toLowerCase().includes(q) || scenario.hindiTitle.toLowerCase().includes(q)) {
      score += 15;
    }

    if (score > highestScore) {
      highestScore = score;
      bestMatch = scenario;
    }
  }

  return highestScore > 0 ? bestMatch : null;
}

