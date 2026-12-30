"""
Multilingual AI Financial Intelligence Chatbot for MuleTrace India.
Supports 9 languages: English, Hindi, Marathi, Tamil, Telugu, Bengali, Gujarati, Kannada, Spanish.
Connects directly to live synthetic dashboard metrics, NetworkX cluster summaries, ML metrics,
SQLite alert counts, and the scam-message analyzer.
"""
from __future__ import annotations

import re
from typing import Dict, List, Optional

from scam_analyzer import analyze_scam_message


SUPPORTED_LANGUAGES = [
    {"code": "en", "name": "English", "native": "English", "speech": "en-IN"},
    {"code": "hi", "name": "Hindi", "native": "हिन्दी", "speech": "hi-IN"},
    {"code": "mr", "name": "Marathi", "native": "मराठी", "speech": "mr-IN"},
    {"code": "ta", "name": "Tamil", "native": "தமிழ்", "speech": "ta-IN"},
    {"code": "te", "name": "Telugu", "native": "తెలుగు", "speech": "te-IN"},
    {"code": "bn", "name": "Bengali", "native": "বাংলা", "speech": "bn-IN"},
    {"code": "gu", "name": "Gujarati", "native": "ગુજરાતી", "speech": "gu-IN"},
    {"code": "kn", "name": "Kannada", "native": "ಕನ್ನಡ", "speech": "kn-IN"},
    {"code": "es", "name": "Spanish", "native": "Español", "speech": "es-ES"},
]

LANG_CODES = {l["code"] for l in SUPPORTED_LANGUAGES}


def detect_script_language(text: str, preferred: str = "en") -> str:
    """Auto-detect language from Unicode script if user types in a regional script."""
    if preferred in LANG_CODES and preferred != "auto":
        return preferred
    if re.search(r"[\u0B80-\u0BFF]", text):
        return "ta"
    if re.search(r"[\u0C00-\u0C7F]", text):
        return "te"
    if re.search(r"[\u0980-\u09FF]", text):
        return "bn"
    if re.search(r"[\u0A80-\u0AFF]", text):
        return "gu"
    if re.search(r"[\u0C80-\u0CFF]", text):
        return "kn"
    if re.search(r"[\u0900-\u097F]", text):
        # Simple Marathi vs Hindi heuristic
        if any(w in text for w in ["आहे", "नाही", "माहिती", "कसे", "काय", "सांगा", "मला"]):
            return "mr"
        return "hi"
    if any(w in text.lower() for w in ["hola", "qué", "estafa", "cuenta", "alerta", "ayuda", "modelo"]):
        return "es"
    return "en"


# Localized response templates for every intent across all 9 languages
T: Dict[str, Dict[str, str]] = {
    "greeting": {
        "en": "Hello! I am the **MuleTrace AI Assistant**. I can summarize live synthetic metrics, explain mule-account networks, check alert queues, share ML benchmarks, or scan suspicious messages for scams. What would you like to explore?",
        "hi": "नमस्ते! मैं **MuleTrace AI सहायक** हूँ। मैं लाइव सिंथेटिक आँकड़े, म्यूल-अकाउंट नेटवर्क, अलर्ट स्थिति, ML मॉडल स्कोर और संदिग्ध संदेशों की स्कैम जाँच में आपकी मदद कर सकता हूँ। आप क्या जानना चाहते हैं?",
        "mr": "नमस्कार! मी **MuleTrace AI सहाय्यक** आहे. मी तुम्हाला थेट सिंथेटिक आकडेवारी, म्यूल-अकाउंट नेटवर्क, अलर्ट स्थिती, ML मॉडेल निकाल आणि संशयास्पद मेसेजची स्कॅम तपासणी करण्यात मदत करू शकतो. तुम्हाला काय जाणून घ्यायचे आहे?",
        "ta": "வணக்கம்! நான் **MuleTrace AI உதவியாளர்**. நேரடி சிந்தெடிக் புள்ளிவிவரங்கள், மியூல்-கணக்கு நெட்வொர்க்குகள், எச்சரிக்கைகள், ML மாதிரி மதிப்பெண்கள் மற்றும் சந்தேகத்திற்கிடமான செய்தி பகுப்பாய்வுக்கு உதவ முடியும்.",
        "te": "నమస్కారం! నేను **MuleTrace AI సహాయకుడిని**. లైవ్ సింథటిక్ గణాంకాలు, మ్యూల్-ఖాతా నెట్‌వర్క్‌లు, అలర్ట్‌లు, ML మోడల్ స్కోర్‌లు మరియు అనుమానాస్పద మెసేజ్ స్కామ్ తనిఖీలో సహాయం చేస్తాను.",
        "bn": "নমস্কার! আমি **MuleTrace AI সহকারী**। আমি লাইভ সিন্থেটিক ডেটা, মিউল-অ্যাকাউন্ট নেটওয়ার্ক, অ্যালার্ট তালিকা, ML স্কোর এবং সন্দেহজনক মেসেজ স্ক্যাম যাচাইয়ে সাহায্য করতে পারি।",
        "gu": "નમસ્તે! હું **MuleTrace AI સહાયક** છું. હું લાઇવ સિન્થેટિક આંકડા, મ્યુલ-એકાઉન્ટ નેટવર્ક, એલર્ટ્સ, ML સ્કોર અને શંકાસ્પદ મેસેજ તપાસમાં મદદ કરી શકું છું.",
        "kn": "ನಮಸ್ಕಾರ! ನಾನು **MuleTrace AI ಸಹಾಯಕ**. ನಾನು ಲೈವ್ ಸಿಂಥೆಟಿಕ್ ಅಂಕಿಅಂಶಗಳು, ಮ್ಯೂಲ್-ಖಾತೆ ನೆಟ್‌ವರ್ಕ್‌ಗಳು, ಅಲರ್ಟ್‌ಗಳು, ML ಸ್ಕೋರ್‌ಗಳು ಮತ್ತು ಅನುಮಾನಾಸ್ಪದ ಸಂದೇಶ ಪರಿಶೀಲನೆಯಲ್ಲಿ ಸಹಾಯ ಮಾಡಬಲ್ಲೆ.",
        "es": "¡Hola! Soy el **Asistente IA de MuleTrace**. Puedo resumir métricas sintéticas en vivo, explicar redes de cuentas mula, revisar alertas, mostrar resultados ML y analizar mensajes sospechosos.",
    },
    "stats": {
        "en": "📊 **Live Synthetic Overview (Demo Data)**\n• Transactions analysed: **{total_tx}** (Volume: ₹{vol_l} Lakh)\n• Suspicious transactions (score ≥ 70): **{susp_tx}**\n• High-risk masked accounts: **{hr_acc}**\n• Coordinated mule networks: **{clusters}**\n• Open review alerts: **{open_alerts}** / {total_alerts}\n\nNote: These are experimental synthetic indicators requiring human review.",
        "hi": "📊 **लाइव सिंथेटिक सारांश (डेमो डेटा)**\n• विश्लेषित लेनदेन: **{total_tx}** (कुल राशि: ₹{vol_l} लाख)\n• संदिग्ध लेनदेन (स्कोर ≥ 70): **{susp_tx}**\n• उच्च-जोखिम वाले मास्क्ड खाते: **{hr_acc}**\n• पहचाने गए म्यूल नेटवर्क: **{clusters}**\n• खुले अलर्ट (समीक्षा हेतु): **{open_alerts}** / {total_alerts}\n\nनोट: ये प्रयोगात्मक संकेत हैं, अंतिम निर्णय मानव समीक्षक द्वारा लिया जाता है।",
        "mr": "📊 **थेट सिंथेटिक आढावा (डेमो डेटा)**\n• तपासलेले व्यवहार: **{total_tx}** (एकूण रक्कम: ₹{vol_l} लाख)\n• संशयास्पद व्यवहार (स्कोर ≥ 70): **{susp_tx}**\n• उच्च-जोखीम मास्क्ड खाती: **{hr_acc}**\n• ओळखलेले म्यूल नेटवर्क: **{clusters}**\n• प्रलंबित अलर्ट्स: **{open_alerts}** / {total_alerts}\n\nटीप: हे केवळ तपासाचे संकेत आहेत; मानवी पुनरावलोकन आवश्यक आहे.",
        "ta": "📊 **நேரடி சிந்தெடிக் சுருக்கம் (டெமோ)**\n• பகுப்பாய்வு செய்யப்பட்ட பரிவர்த்தனைகள்: **{total_tx}** (₹{vol_l} லட்சம்)\n• சந்தேகத்திற்கிடமானவை (≥ 70): **{susp_tx}**\n• அதிக ஆபத்துள்ள கணக்குகள்: **{hr_acc}**\n• மியூல் நெட்வொர்க்குகள்: **{clusters}**\n• திறந்த எச்சரிக்கைகள்: **{open_alerts}** / {total_alerts}",
        "te": "📊 **లైవ్ సింథటిక్ సారాంశం (డెమో)**\n• విశ్లేషించిన లావాదేవీలు: **{total_tx}** (₹{vol_l} లక్షలు)\n• అనుమానాస్పద లావాదేవీలు (≥ 70): **{susp_tx}**\n• అధిక రిస్క్ ఖాతాలు: **{hr_acc}**\n• మ్యూల్ నెట్‌వర్క్‌లు: **{clusters}**\n• ఓపెన్ అలర్ట్‌లు: **{open_alerts}** / {total_alerts}",
        "bn": "📊 **লাইভ সিন্থেটিক সারাংশ (ডেমো)**\n• বিশ্লেষিত লেনদেন: **{total_tx}** (₹{vol_l} লক্ষ)\n• সন্দেহজনক লেনদেন (≥ 70): **{susp_tx}**\n• উচ্চ-ঝুঁকিপূর্ণ অ্যাকাউন্ট: **{hr_acc}**\n• মিউল নেটওয়ার্ক: **{clusters}**\n• খোলা অ্যালার্ট: **{open_alerts}** / {total_alerts}",
        "gu": "📊 **લાઇવ સિન્થેટિક સારાંશ (ડેમો)**\n• તપાસેલા વ્યવહારો: **{total_tx}** (₹{vol_l} લાખ)\n• શંકાસ્પદ વ્યવહારો (≥ 70): **{susp_tx}**\n• ઉચ્ચ-જોખમ ખાતા: **{hr_acc}**\n• મ્યુલ નેટવર્ક: **{clusters}**\n• ખુલ્લા એલર્ટ્સ: **{open_alerts}** / {total_alerts}",
        "kn": "📊 **ಲೈವ್ ಸಿಂಥೆಟಿಕ್ ಸಾರಾಂಶ (ಡೆಮೊ)**\n• ವಿಶ್ಲೇಷಿಸಿದ ವಹಿವಾಟುಗಳು: **{total_tx}** (₹{vol_l} ಲಕ್ಷ)\n• ಅನುಮಾನಾಸ್ಪದ ವಹಿವಾಟುಗಳು (≥ 70): **{susp_tx}**\n• ಹೆಚ್ಚಿನ ಅಪಾಯದ ಖಾತೆಗಳು: **{hr_acc}**\n• ಮ್ಯೂಲ್ ನೆಟ್‌ವರ್ಕ್‌ಗಳು: **{clusters}**\n• ತೆರೆದ ಅಲರ್ಟ್‌ಗಳು: **{open_alerts}** / {total_alerts}",
        "es": "📊 **Resumen Sintético en Vivo (Demo)**\n• Transacciones analizadas: **{total_tx}** (₹{vol_l} Lakh)\n• Sospechosas (puntuación ≥ 70): **{susp_tx}**\n• Cuentas enmascaradas de alto riesgo: **{hr_acc}**\n• Redes mula detectadas: **{clusters}**\n• Alertas abiertas: **{open_alerts}** / {total_alerts}",
    },
    "network": {
        "en": "🕸️ **Detected Mule-Account Networks ({count} clusters)**\n{lines}\n\nOpen the **Mule Network Graph** to click nodes, inspect pass-through ratios, PageRank, and connected accounts.",
        "hi": "🕸️ **पहचाने गए म्यूल-अकाउंट नेटवर्क ({count} क्लस्टर)**\n{lines}\n\nनोड्स, पास-थ्रू अनुपात और जुड़े खातों को देखने के लिए **Mule Network Graph** खोलें।",
        "mr": "🕸️ **ओळखलेले म्यूल-अकाउंट नेटवर्क ({count} क्लस्टर)**\n{lines}\n\nखाती, पास-थ्रू गुणोत्तर आणि जोडलेले नोड्स पाहण्यासाठी **Mule Network Graph** उघडा.",
        "ta": "🕸️ **கண்டறியப்பட்ட மியூல் நெட்வொர்க்குகள் ({count})**\n{lines}\n\nவிரிவான வரைபடத்தைக் காண **Mule Network Graph** பக்கத்தைத் திறக்கவும்.",
        "te": "🕸️ **గుర్తించిన మ్యూల్ నెట్‌వర్క్‌లు ({count})**\n{lines}\n\nపూర్తి గ్రాఫ్ చూడటానికి **Mule Network Graph** తెరవండి.",
        "bn": "🕸️ **শনাক্তকৃত মিউল নেটওয়ার্ক ({count} টি)**\n{lines}\n\nবিস্তারিত গ্রাফ দেখতে **Mule Network Graph** খুলুন।",
        "gu": "🕸️ **ઓળખાયેલા મ્યુલ નેટવર્ક ({count})**\n{lines}\n\nગ્રાફ જોવા માટે **Mule Network Graph** ખોલો.",
        "kn": "🕸️ **ಪತ್ತೆಯಾದ ಮ್ಯೂಲ್ ನೆಟ್‌ವರ್ಕ್‌ಗಳು ({count})**\n{lines}\n\nವಿವರವಾದ ಗ್ರಾಫ್ ನೋಡಲು **Mule Network Graph** ತೆರೆಯಿರಿ.",
        "es": "🕸️ **Redes de Cuentas Mula Detectadas ({count})**\n{lines}\n\nAbre el **Grafo de Red Mula** para inspeccionar nodos y transferencias dirigidas.",
    },
    "alerts": {
        "en": "🚨 **Alert Queue Status ({total} total)**\n• New: **{new}** • Under Investigation: **{inv}** • Escalated: **{esc}**\n• Reviewed: **{rev}** • Cleared: **{clr}**\n\nAnalysts can add notes and update case status with immutable SQLite audit logging.",
        "hi": "🚨 **अलर्ट स्थिति ({total} कुल)**\n• नए: **{new}** • जाँच में: **{inv}** • एस्केलेटेड: **{esc}**\n• समीक्षित: **{rev}** • क्लियर: **{clr}**\n\nविश्लेषक नोट्स जोड़ सकते हैं और ऑडिट लॉग के साथ स्थिति बदल सकते हैं।",
        "mr": "🚨 **अलर्ट स्थिती ({total} एकूण)**\n• नवीन: **{new}** • तपासाधीन: **{inv}** • एस्केलेटेड: **{esc}**\n• पुनरावलोकन झालेले: **{rev}** • क्लिअर: **{clr}**",
        "ta": "🚨 **எச்சரிக்கை நிலை ({total})**\n• புதியவை: **{new}** • விசாரணையில்: **{inv}** • தீவிரப்படுத்தப்பட்டவை: **{esc}** • தீர்க்கப்பட்டவை: **{clr}**",
        "te": "🚨 **అలర్ట్ స్థితి ({total})**\n• కొత్తవి: **{new}** • విచారణలో: **{inv}** • ఎస్కలేటెడ్: **{esc}** • క్లియర్: **{clr}**",
        "bn": "🚨 **অ্যালার্ট স্থিতি ({total})**\n• নতুন: **{new}** • তদন্তাধীন: **{inv}** • এসকেলেটেড: **{esc}** • ক্লিয়ার: **{clr}**",
        "gu": "🚨 **એલર્ટ સ્થિતિ ({total})**\n• નવા: **{new}** • તપાસ હેઠળ: **{inv}** • એસ્કેલેટેડ: **{esc}** • ક્લિયર: **{clr}**",
        "kn": "🚨 **ಅಲರ್ಟ್ ಸ್ಥಿತಿ ({total})**\n• ಹೊಸದು: **{new}** • ತನಿಖೆಯಲ್ಲಿ: **{inv}** • ಎಸ್ಕಲೇಟೆಡ್: **{esc}** • ಕ್ಲಿಯರ್: **{clr}**",
        "es": "🚨 **Estado de Alertas ({total} en total)**\n• Nuevas: **{new}** • En investigación: **{inv}** • Escaladas: **{esc}** • Revisadas: **{rev}** • Resueltas: **{clr}**",
    },
    "ml": {
        "en": "🧠 **AI Model Performance (Held-Out Synthetic Split)**\n{lines}\n\nFeatures are time-aware (causal) to prevent future data leakage. Combined Graph + ML achieves the highest PR-AUC by uniting Scikit-learn with NetworkX topology.",
        "hi": "🧠 **AI मॉडल प्रदर्शन (हेल्ड-आउट सिंथेटिक टेस्ट)**\n{lines}\n\nभविष्य के डेटा लीक को रोकने के लिए टाइम-अवेयर फीचर्स का उपयोग किया गया है।",
        "mr": "🧠 **AI मॉडेल कामगिरी (सिंथेटिक टेस्ट निकाल)**\n{lines}\n\nडेटा लीकेज टाळण्यासाठी टाइम-अवेअर फीचर्स वापरली आहेत.",
        "ta": "🧠 **AI மாதிரி செயல்திறன் (சிந்தெடிக் சோதனை)**\n{lines}",
        "te": "🧠 **AI మోడల్ పనితీరు (సింథటిక్ పరీక్ష)**\n{lines}",
        "bn": "🧠 **AI মডেল পারফরম্যান্স (সিন্থেটিক টেস্ট)**\n{lines}",
        "gu": "🧠 **AI મોડેલ પ્રદર્શન (સિન્થેટિક ટેસ્ટ)**\n{lines}",
        "kn": "🧠 **AI ಮಾದರಿ ಕಾರ್ಯಕ್ಷಮತೆ (ಸಿಂಥೆಟಿಕ್ ಪರೀಕ್ಷೆ)**\n{lines}",
        "es": "🧠 **Rendimiento de Modelos IA (Evaluación Sintética)**\n{lines}",
    },
    "mule_info": {
        "en": "🛡️ **What is a Money Mule Account?**\nA money mule account is used — knowingly or unknowingly — to receive, layer, or forward proceeds of fraud. Many people are deceived via fake work-from-home jobs or commission offers.\n\n• **Safety Tip:** Never share your bank account/UPI or forward money for a fee.\n• **India Cybercrime Helpline:** Dial **1930** or visit **cybercrime.gov.in**.\n• **Responsible AI:** MuleTrace never labels people as criminals automatically; all flags require human review.",
        "hi": "🛡️ **मनी म्यूल अकाउंट क्या होता है?**\nमनी म्यूल खाता वह है जिसका उपयोग जानबूझकर या अनजाने में धोखाधड़ी के पैसे प्राप्त करने, घुमाने या आगे भेजने के लिए किया जाता है। कई लोग फर्जी नौकरी या कमीशन के लालच में फँस जाते हैं।\n\n• **सुरक्षा सुझाव:** कमीशन के लिए अपना बैंक खाता/UPI किसी को न दें।\n• **साइबर क्राइम हेल्पलाइन:** **1930** पर कॉल करें या **cybercrime.gov.in** पर रिपोर्ट करें।",
        "mr": "🛡️ **मनी म्यूल खाते म्हणजे काय?**\nमनी म्यूल खाते म्हणजे फसवणुकीचे पैसे घेण्यासाठी किंवा पुढे पाठवण्यासाठी (कळत-नकळत) वापरले जाणारे खाते. अनेक लोक खोट्या नोकरीच्या किंवा कमिशनच्या आमिषाला बळी पडतात.\n\n• **सुरक्षा सल्ला:** कमिशनसाठी तुमचे बँक खाते/UPI कोणालाही वापरू देऊ नका.\n• **सायबर क्राईम हेल्पलाइन:** **1930** किंवा **cybercrime.gov.in**.",
        "ta": "🛡️ **மணி மியூல் கணக்கு என்றால் என்ன?**\nமோசடி பணத்தை பெறவோ மாற்றவோ அறிந்தோ அறியாமலோ பயன்படுத்தப்படும் வங்கிக் கணக்கு. கமிஷனுக்காக உங்கள் கணக்கை பகிர வேண்டாம்.\n• உதவி எண்: **1930** (cybercrime.gov.in).",
        "te": "🛡️ **మనీ మ్యూల్ ఖాతా అంటే ఏమిటి?**\nమోసపూరిత డబ్బును స్వీకరించడానికి లేదా బదిలీ చేయడానికి ఉపయోగించే ఖాతా. కమిషన్ కోసం మీ బ్యాంక్/UPI ఖాతాను ఎవరికీ ఇవ్వవద్దు.\n• హెల్ప్‌లైన్: **1930** (cybercrime.gov.in).",
        "bn": "🛡️ **মানি মিউল অ্যাকাউন্ট কী?**\nপ্রতারণার টাকা গ্রহণ বা স্থানান্তর করতে জেনে বা না জেনে ব্যবহৃত ব্যাংক অ্যাকাউন্ট। কমিশনের লোভে আপনার অ্যাকাউন্ট/UPI শেয়ার করবেন না।\n• হেল্পলাইন: **1930** (cybercrime.gov.in)।",
        "gu": "🛡️ **મની મ્યુલ ખાતું એટલે શું?**\nછેતરપિંડીના પૈસા મેળવવા અથવા આગળ મોકલવા માટે જાણે-અજાણે વપરાતું ખાતું. કમિશન માટે તમારું બેંક/UPI ખાતું કોઈને ન આપો.\n• હેલ્પલાઇન: **1930** (cybercrime.gov.in).",
        "kn": "🛡️ **ಮನಿ ಮ್ಯೂಲ್ ಖಾತೆ ಎಂದರೇನು?**\nವಂಚನೆಯ ಹಣವನ್ನು ಸ್ವೀಕರಿಸಲು ಅಥವಾ ವರ್ಗಾಯಿಸಲು ಬಳಸುವ ಖಾತೆ. ಕಮಿಷನ್ ಆಸೆಗೆ ನಿಮ್ಮ ಖಾತೆ/UPI ಹಂಚಿಕೊಳ್ಳಬೇಡಿ.\n• ಸಹಾಯವಾಣಿ: **1930** (cybercrime.gov.in).",
        "es": "🛡️ **¿Qué es una Cuenta Mula?**\nEs una cuenta usada (a sabiendas o por engaño) para recibir y mover fondos ilícitos. Nunca compartas tu cuenta por comisión.\n• **IA Responsable:** MuleTrace solo genera alertas explicables para revisión humana.",
    },
    "privacy": {
        "en": "🔒 **Privacy & KYC Safeguards**\nMuleTrace India uses **100% synthetic data** with pseudonymised IDs (`MT-XXXX-...`). Zero real Aadhaar, PAN, phone numbers, bank statements, or private messages are collected or stored. KYC mismatches are treated solely as review indicators.",
        "hi": "🔒 **गोपनीयता और KYC सुरक्षा**\nMuleTrace India पूरी तरह **सिंथेटिक डेटा** और मास्क्ड IDs (`MT-XXXX-...`) का उपयोग करता है। कोई भी असली आधार, पैन, फोन नंबर या निजी संदेश संग्रहीत नहीं किया जाता।",
        "mr": "🔒 **गोपनीयता आणि KYC सुरक्षा**\nMuleTrace India फक्त **सिंथेटिक डेटा** आणि मास्क्ड IDs (`MT-XXXX-...`) वापरते. कोणताही खरा आधार, पॅन, फोन नंबर किंवा वैयक्तिक मेसेज साठवला जात नाही.",
        "ta": "🔒 **தனியுரிமை பாதுகாப்பு:** முழுமையாக சிந்தெடிக் தரவு மட்டுமே. உண்மையான ஆதார்/பான்/தொலைபேசி எண்கள் சேமிக்கப்படுவதில்லை.",
        "te": "🔒 **గోప్యత భద్రత:** పూర్తిగా సింథటిక్ డేటా మాత్రమే. నిజమైన ఆధార్/పాన్/ఫోన్ నంబర్లు నిల్వ చేయబడవు.",
        "bn": "🔒 **গোপনীয়তা সুরক্ষা:** সম্পূর্ণ সিন্থেটিক ডেটা। কোনো আসল আধার/প্যান/ফোন নম্বর সংরক্ষণ করা হয় না।",
        "gu": "🔒 **ગોપનીયતા સુરક્ષા:** સંપૂર્ણ સિન્થેટિક ડેટા. કોઈ અસલી આધાર/પાન/ફોન નંબર સંગ્રહિત થતો નથી.",
        "kn": "🔒 **ಗೌಪ್ಯತೆ ರಕ್ಷಣೆ:** ಸಂಪೂರ್ಣ ಸಿಂಥೆಟಿಕ್ ಡೇಟಾ. ನಿಜವಾದ ಆಧಾರ್/ಪ್ಯಾನ್/ಫೋನ್ ಸಂಖ್ಯೆಗಳನ್ನು ಸಂಗ್ರಹಿಸಲಾಗುವುದಿಲ್ಲ.",
        "es": "🔒 **Privacidad y KYC:** Todo el entorno utiliza datos sintéticos enmascarados (`MT-XXXX-...`). No se recopilan datos reales ni documentos de identidad.",
    },
    "scam_result": {
        "en": "🔍 **Inline Scam Message Analysis**\n• Category: **{cat}**\n• Risk Level: **{lvl}** (Score: **{score}/100**)\n• Explanation: {exp}\n• Safety Action: {act}",
        "hi": "🔍 **स्कैम संदेश विश्लेषण**\n• श्रेणी: **{cat}**\n• जोखिम स्तर: **{lvl}** (स्कोर: **{score}/100**)\n• सलाह: {act}",
        "mr": "🔍 **स्कॅम मेसेज तपासणी**\n• प्रकार: **{cat}**\n• जोखीम पातळी: **{lvl}** (स्कोर: **{score}/100**)\n• सल्ला: {act}",
        "ta": "🔍 **செய்தி பகுப்பாய்வு**\n• வகை: **{cat}** | ஆபத்து: **{lvl}** ({score}/100)\n• பாதுகாப்பு நடவடிக்கை: {act}",
        "te": "🔍 **మెసేజ్ విశ్లేషణ**\n• వర్గం: **{cat}** | రిస్క్: **{lvl}** ({score}/100)\n• భద్రతా సూచన: {act}",
        "bn": "🔍 **মেসেজ বিশ্লেষণ**\n• বিভাগ: **{cat}** | ঝুঁকি: **{lvl}** ({score}/100)\n• পরামর্শ: {act}",
        "gu": "🔍 **મેસેજ વિશ્લેષણ**\n• પ્રકાર: **{cat}** | જોખમ: **{lvl}** ({score}/100)\n• સલાહ: {act}",
        "kn": "🔍 **ಸಂದೇಶ ವಿಶ್ಲೇಷಣೆ**\n• ವರ್ಗ: **{cat}** | ಅಪಾಯ: **{lvl}** ({score}/100)\n• ಸಲಹೆ: {act}",
        "es": "🔍 **Análisis de Mensaje Sospechoso**\n• Categoría: **{cat}** | Riesgo: **{lvl}** ({score}/100)\n• Acción recomendada: {act}",
    },
    "fallback": {
        "en": "I can help with live **dashboard stats**, **mule networks**, **alert status**, **AI model metrics**, **money-mule safety (1930)**, **privacy/KYC**, or you can **paste any suspicious message** here to scan it instantly!",
        "hi": "मैं **लाइव आँकड़े**, **म्यूल नेटवर्क**, **अलर्ट स्थिति**, **AI मॉडल स्कोर**, **साइबर सुरक्षा (1930)**, और **गोपनीयता/KYC** में मदद कर सकता हूँ — या किसी **संदिग्ध संदेश** को यहाँ पेस्ट करके तुरंत जाँचें!",
        "mr": "मी **थेट आकडेवारी**, **म्यूल नेटवर्क**, **अलर्ट स्थिती**, **AI मॉडेल निकाल**, **सायबर सुरक्षा (1930)**, आणि **KYC** बद्दल मदत करू शकतो — किंवा कोणताही **संशयास्पद मेसेज** येथे पेस्ट करून तपासा!",
        "ta": "நான் **புள்ளிவிவரங்கள்**, **மியூல் நெட்வொர்க்**, **எச்சரிக்கைகள்**, **AI மதிப்பெண்**, **பாதுகாப்பு (1930)** பற்றி உதவலாம் — அல்லது சந்தேக செய்தியை இங்கே ஒட்டவும்!",
        "te": "నేను **గణాంకాలు**, **మ్యూల్ నెట్‌వర్క్**, **అలర్ట్‌లు**, **AI స్కోర్**, **భద్రత (1930)** గురించి సహాయం చేస్తాను — లేదా అనుమానాస్పద మెసేజ్‌ను ఇక్కడ పేస్ట్ చేయండి!",
        "bn": "আমি **পরিসংখ্যান**, **মিউল নেটওয়ার্ক**, **অ্যালার্ট**, **AI স্কোর**, **সুরক্ষা (1930)** নিয়ে সাহায্য করতে পারি — অথবা সন্দেহজনক মেসেজ এখানে পেস্ট করুন!",
        "gu": "હું **આંકડા**, **મ્યુલ નેટવર્ક**, **એલર્ટ્સ**, **AI સ્કોર**, **સુરક્ષા (1930)** વિશે મદદ કરી શકું છું — અથવા શંકાસ્પદ મેસેજ અહીં પેસ્ટ કરો!",
        "kn": "ನಾನು **ಅಂಕಿಅಂಶಗಳು**, **ಮ್ಯೂಲ್ ನೆಟ್‌ವರ್ಕ್**, **ಅಲರ್ಟ್‌ಗಳು**, **AI ಸ್ಕೋರ್**, **ಭದ್ರತೆ (1930)** ಬಗ್ಗೆ ಸಹಾಯ ಮಾಡಬಲ್ಲೆ — ಅಥವಾ ಅನುಮಾನಾಸ್ಪದ ಸಂದೇಶವನ್ನು ಇಲ್ಲಿ ಪೇಸ್ಟ್ ಮಾಡಿ!",
        "es": "Puedo ayudarte con **métricas en vivo**, **redes mula**, **alertas**, **métricas IA**, **seguridad** o **pegar un mensaje sospechoso** para analizarlo al instante.",
    },
}

NAV_LABELS = {
    "network": {"en": "Open Mule Network Graph", "hi": "नेटवर्क ग्राफ खोलें", "mr": "नेटवर्क ग्राफ उघडा", "es": "Abrir Grafo Mula"},
    "alerts": {"en": "Open Alert Management", "hi": "अलर्ट प्रबंधन खोलें", "mr": "अलर्ट व्यवस्थापन उघडा", "es": "Abrir Alertas"},
    "ai-lab": {"en": "Open AI Fraud Lab", "hi": "AI फ्रॉड लैब खोलें", "mr": "AI फ्रॉड लॅब उघडा", "es": "Abrir Laboratorio IA"},
    "scam": {"en": "Open Scam Analyzer", "hi": "स्कैम विश्लेषक खोलें", "mr": "स्कॅम विश्लेषक उघडा", "es": "Abrir Analizador"},
    "kyc": {"en": "Open KYC Review", "hi": "KYC समीक्षा खोलें", "mr": "KYC पुनरावलोकन उघडा", "es": "Abrir Revisión KYC"},
    "trails": {"en": "View Money Trails", "hi": "मनी ट्रेल देखें", "mr": "मनी ट्रेल पहा", "es": "Ver Trazabilidad"},
}


def generate_chat_reply(
    message: str,
    language: str,
    state: Dict,
    alerts_summary: Dict,
) -> Dict:
    lang = detect_script_language(message, language)
    q = message.strip().lower()

    def nav_btn(tab: str, cluster_id: Optional[str] = None) -> Dict:
        lbl = NAV_LABELS.get(tab, {}).get(lang) or NAV_LABELS.get(tab, {}).get("en", "Open Module")
        return {"tab": tab, "label": lbl, "cluster_id": cluster_id}

    # 1. Check if the user pasted a suspicious scam message (longer text with scam indicators)
    scam_triggers = [
        "part-time", "work from home", "rate hotels", "telegram", "otp", "kyc will expire",
        "account will be blocked", "digital arrest", "parcel", "qr code", "upi pin",
        "collect request", "commission", "prepaid task", "forward", "click http", "olx", "army",
        "earn rs", "vendor id", "security deposit", "arrest", "blocked",
    ]
    if len(q) >= 32 and sum(1 for k in scam_triggers if k in q) >= 1:
        res = analyze_scam_message(message)
        reply = T["scam_result"][lang].format(
            cat=res["category"],
            lvl=res["risk_level"],
            score=res["risk_score"],
            exp=res["explanation"],
            act=res["recommended_action"],
        )
        return {
            "reply": reply,
            "language": lang,
            "intent": "scam_check",
            "scam_badge": {"category": res["category"], "risk_level": res["risk_level"], "risk_score": res["risk_score"]},
            "action": nav_btn("scam"),
        }

    # 2. Greeting
    if re.search(r"^(hi|hello|hey|namaste|namaskar|hola|vanakkam|নমস্কার|नमस्ते|नमस्कार|வணக்கம்|నమస్కారం|નમસ્તે|ನಮಸ್ಕಾರ)\b", q):
        return {"reply": T["greeting"][lang], "language": lang, "intent": "greeting", "action": nav_btn("network")}

    # 3. Live Stats / Dashboard KPIs
    if any(w in q for w in [
        "stat", "kpi", "overview", "summary", "how many", "total", "dashboard", "count",
        "आँकड़े", "सारांश", "कुल", "कितने", "आकडेवारी", "एकूण", "புள்ளிவிவர", "గణాంక",
        "পরিসংখ্যান", "આંકડા", "ಅಂಕಿಅಂಶ", "resumen", "cuántas", "estadística",
    ]):
        txs = state["transactions"]
        susp_tx = sum(1 for t in txs if t["risk_score"] >= 70)
        hr_acc = sum(1 for s in state["combined_scores"].values() if s >= 70)
        vol_l = round(sum(t["amount"] for t in txs) / 100000.0, 2)
        reply = T["stats"][lang].format(
            total_tx=len(txs),
            vol_l=vol_l,
            susp_tx=susp_tx,
            hr_acc=hr_acc,
            clusters=len(state["graph"]["clusters"]),
            open_alerts=alerts_summary["open"],
            total_alerts=alerts_summary["total"],
        )
        return {"reply": reply, "language": lang, "intent": "stats", "action": nav_btn("network")}

    # 4. Mule Networks / Clusters / Graph
    if any(w in q for w in [
        "network", "cluster", "graph", "ring", "hub", "net-mule", "trail",
        "नेटवर्क", "क्लस्टर", "ग्राफ", "நெட்வொர்க்", "నెట్‌వర్క్", "নেটওয়ার্ক", "નેટવર્ક", "ನೆಟ್‌ವರ್ಕ್", "red", "grafo",
    ]):
        clusters = state["graph"]["clusters"]
        lines = "\n".join(
            f"• **{c['cluster_id']}** — {c['name']} ({c['member_count']} acc, Risk **{c['network_risk_score']}**, ₹{c['total_volume']/100000:.2f}L)"
            for c in clusters
        )
        reply = T["network"][lang].format(count=len(clusters), lines=lines)
        return {"reply": reply, "language": lang, "intent": "network", "action": nav_btn("network", "NET-MULE-01")}

    # 5. Alerts
    if any(w in q for w in [
        "alert", "escalat", "case", "queue", "investigat",
        "अलर्ट", "केस", "जाँच", "तपास", "எச்சரிக்கை", "అలర్ట్", "অ্যালার্ট", "એલર્ટ", "ಅಲರ್ಟ್", "alerta",
    ]):
        c = alerts_summary["counts"]
        reply = T["alerts"][lang].format(
            total=alerts_summary["total"],
            new=c.get("New", 0),
            inv=c.get("Under Investigation", 0),
            esc=c.get("Escalated", 0),
            rev=c.get("Reviewed", 0),
            clr=c.get("Cleared", 0),
        )
        return {"reply": reply, "language": lang, "intent": "alerts", "action": nav_btn("alerts")}

    # 6. AI / ML Model metrics
    if any(w in q for w in [
        "model", "accuracy", "f1", "precision", "recall", "auc", "random forest", "isolation", "ml", "ai",
        "मॉडल", "सटीकता", "मॉडेल", "மாதிரி", "మోడల్", "মডেল", "મોડેલ", "ಮಾದರಿ", "modelo",
    ]):
        models = state["ml_meta"]["evaluation"]["models"]
        lines = "\n".join(
            f"• **{m['name']}** — F1: **{m['f1_score']}%** | PR-AUC: **{m['pr_auc']}%** | FPR: {m['false_positive_rate']}%"
            for m in models
        )
        reply = T["ml"][lang].format(lines=lines)
        return {"reply": reply, "language": lang, "intent": "ml", "action": nav_btn("ai-lab")}

    # 7. Privacy / KYC / Aadhaar / PAN
    if any(w in q for w in [
        "kyc", "privacy", "aadhaar", "pan", "data", "safe", "mask", "pii",
        "गोपनीयता", "आधार", "पैन", "सुरक्षा", "தனியுரிமை", "గోప్యత", "গোপনীয়তা", "ગોપનીયતા", "ಗೌಪ್ಯತೆ", "privacidad",
    ]):
        return {"reply": T["privacy"][lang], "language": lang, "intent": "privacy", "action": nav_btn("kyc")}

    # 8. Money Mule definition / RBI / 1930 / Help / Scam Tips
    if any(w in q for w in [
        "mule", "what is", "1930", "rbi", "scam", "job", "fraud", "report", "help", "cyber",
        "म्यूल", "धोखाधड़ी", "नौकरी", "मदद", "काय", "कसे", "फसवणूक", "மியூல்", "మ్యూల్", "মিউল", "મ્યુલ", "ಮ್ಯೂಲ್", "mula", "estafa", "ayuda",
    ]):
        return {"reply": T["mule_info"][lang], "language": lang, "intent": "mule_info", "action": nav_btn("scam")}

    return {"reply": T["fallback"][lang], "language": lang, "intent": "fallback", "action": nav_btn("overview")}
