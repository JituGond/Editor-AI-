import { AppLanguage } from '../types/editor';

export interface TranslationBundle {
  appName: string;
  viralSalesVideos: string;
  tryIt: string;
  newProject: string;
  marketingVideo: string;
  tabs: {
    entertainment: string;
    marketing: string;
  };
  sections: {
    aiTemplates: string;
    trending: string;
    aiAutoCut: string;
    productAds: string;
    seeAll: string;
  };
  nav: {
    home: string;
    templates: string;
    drafts: string;
    myProjects: string;
    mine: string;
  };
  captain: {
    title: string;
    subtitle: string;
    uploadHint: string;
    chooseStyle: string;
    styles: {
      vlog: string;
      podcast: string;
      'talking-head': string;
      live: string;
    };
    goBtn: string;
    processing: string;
    removeFiller: string;
    cutBoring: string;
    autoBRoll: string;
    zoomLines: string;
    boldCaptions: string;
    lowBgm: string;
    openEditor: string;
    beforeAfter: string;
  };
  quickActions: {
    longVideoEdit: string;
    shortVideoEdit: string;
    caption: string;
    bRoll: string;
  };
  pro: {
    topBtn: string;
    youArePro: string;
    freePlan: string;
    freeLimit: string;
    freeWatermark: string;
    proPlan: string;
    proPrice: string;
    proDesc: string;
    yearlyPlan: string;
    yearlyPrice: string;
    yearlyDesc: string;
    mostPopular: string;
    bestValue: string;
    payNow: string;
    paymentMethods: string;
    unlockedToast: string;
    limitReached: string;
  };
  projects: {
    myProjects: string;
    allEditedVideos: string;
    share: string;
    shareTo: string;
    youtube: string;
    instagram: string;
    whatsapp: string;
  };
  tools: {
    'image-to-video': string;
    'text-to-video': string;
    'video-gen': string;
    'ai-auto-cut': string;
    'ai-ultra-hd': string;
    retouch: string;
    'ai-remover': string;
    'ai-captions': string;
    stabilize: string;
    'ai-voice-cloning': string;
    'text-to-speech': string;
    'optical-flow': string;
    'script-to-video': string;
  };
  cards: {
    aiStory: string;
    motionControl: string;
    characterTransformation: string;
    multiPersonCollab: string;
    danceTrends: string;
    musicTrends: string;
    iconicMoments: string;
    aiShortDramas: string;
    fruitPeopleStory: string;
    fairyTales: string;
    travelVlogs: string;
    dailyLife: string;
    knowledgeLearning: string;
    viralMarketing: string;
    beauty: string;
    fashion: string;
    food: string;
    productAds: string;
  };
  workspace: {
    importMedia: string;
    trim: string;
    cutSplit: string;
    merge: string;
    exportBtn: string;
    noWatermark: string;
    saveToGallery: string;
    max30Min: string;
    autoSaved: string;
    play: string;
    pause: string;
    addScene: string;
    generate: string;
    apply: string;
    back: string;
    videoTrack: string;
    audioTrack: string;
    captionTrack: string;
  };
  autoCut: {
    cutLevel: string;
    light: string;
    lightDesc: string;
    medium: string;
    mediumDesc: string;
    strong: string;
    strongDesc: string;
    original: string;
    afterCut: string;
    cutLabel: string;
    keptLabel: string;
    parts: string;
    previewCut: string;
    stopPreview: string;
    undoRestore: string;
    saveMp4: string;
    previewBeforeSave: string;
    exportingProgress: string;
    pleaseWait: string;
    saveToGallery: string;
    saveToFile: string;
    savedSuccessfully: string;
    downloadFailedRetry: string;
    verifyingFile: string;
  };
}

export const TRANSLATIONS: Record<AppLanguage, TranslationBundle> = {
  en: {
    appName: 'Editor AI',
    viralSalesVideos: 'Viral Sales Videos',
    tryIt: 'Try it',
    newProject: 'New Project',
    marketingVideo: 'Marketing Video',
    tabs: {
      entertainment: 'Entertainment',
      marketing: 'Marketing',
    },
    sections: {
      aiTemplates: 'AI Creative Studio',
      trending: 'Trending',
      aiAutoCut: 'AI Auto Cut',
      productAds: 'Product Ads',
      seeAll: 'All',
    },
    nav: {
      home: 'Home',
      templates: 'Templates',
      drafts: 'Drafts',
      myProjects: 'My Projects',
      mine: 'Mine',
    },
    captain: {
      title: 'AI CAPTAIN - Full Auto Edit',
      subtitle: 'Auto cut silence & umm/ahh, add B-Roll, zoom, bold captions & music',
      uploadHint: 'Vlog, Podcast, Live, Talking Head, Speech',
      chooseStyle: 'Choose Video Style',
      styles: {
        vlog: 'Vlog',
        podcast: 'Podcast',
        'talking-head': 'Talking Head',
        live: 'Live',
      },
      goBtn: 'GO · Full Auto Edit',
      processing: 'AI CAPTAIN Editing...',
      removeFiller: 'Silence + Umm, Ahh Removed',
      cutBoring: 'Boring Parts Cut',
      autoBRoll: 'Auto B-Roll Added',
      zoomLines: 'Zoom In / Out on Key Lines',
      boldCaptions: 'Bold Captions (Odia/EN/HI)',
      lowBgm: 'Low-Volume Background Music',
      openEditor: 'Open Preview & Export MP4',
      beforeAfter: 'Before / After',
    },
    quickActions: {
      longVideoEdit: 'Long Video Edit',
      shortVideoEdit: 'Short Video Edit',
      caption: 'Caption',
      bRoll: 'B-Roll',
    },
    pro: {
      topBtn: 'PRO ₹99/mo',
      youArePro: 'You Are Pro',
      freePlan: 'FREE Plan',
      freeLimit: '3 Videos / Month',
      freeWatermark: 'With Watermark',
      proPlan: 'PRO Plan',
      proPrice: '₹99 / Month',
      proDesc: 'Unlimited Video · No Watermark · All AI Features',
      yearlyPlan: 'YEARLY Plan',
      yearlyPrice: '₹499 / Year',
      yearlyDesc: 'Unlimited Everything · Save 58%',
      mostPopular: 'Most Popular',
      bestValue: 'Best Value',
      payNow: 'Unlock Pro Instantly',
      paymentMethods: 'UPI · PhonePe · GPay · Paytm · Card',
      unlockedToast: 'You Are Pro! All AI features & No Watermark unlocked.',
      limitReached: 'Free limit (3 videos/month) reached. Upgrade to Pro!',
    },
    projects: {
      myProjects: 'My Projects',
      allEditedVideos: 'All Edited Videos & Exports',
      share: 'Share',
      shareTo: 'Share Video To',
      youtube: 'YouTube',
      instagram: 'Instagram',
      whatsapp: 'WhatsApp',
    },
    tools: {
      'image-to-video': 'Image to Video',
      'text-to-video': 'Text to Video',
      'video-gen': 'Video Gen',
      'ai-auto-cut': 'AI Auto Cut',
      'ai-ultra-hd': 'AI Ultra HD',
      retouch: 'Retouch',
      'ai-remover': 'AI Remover',
      'ai-captions': 'AI Captions',
      stabilize: 'Stabilize',
      'ai-voice-cloning': 'AI Voice Cloning',
      'text-to-speech': 'Text-to-Speech',
      'optical-flow': 'Optical Flow',
      'script-to-video': 'Script to Video',
    },
    cards: {
      aiStory: 'AI Story',
      motionControl: 'Motion Control',
      characterTransformation: 'Character Transformation',
      multiPersonCollab: 'Multi-Person Collab',
      danceTrends: 'Dance Trends',
      musicTrends: 'Music Trends',
      iconicMoments: 'Iconic Moments',
      aiShortDramas: 'AI Short Dramas',
      fruitPeopleStory: 'Fruit People Story',
      fairyTales: 'Fairy Tales',
      travelVlogs: 'Travel Vlogs',
      dailyLife: 'Daily Life',
      knowledgeLearning: 'Knowledge Learning',
      viralMarketing: 'Viral Marketing',
      beauty: 'Beauty',
      fashion: 'Fashion',
      food: 'Food',
      productAds: 'Product Ads',
    },
    workspace: {
      importMedia: 'Import',
      trim: 'Trim',
      cutSplit: 'Cut',
      merge: 'Merge',
      exportBtn: 'Export',
      noWatermark: 'No Watermark',
      saveToGallery: 'Save to Gallery (.mp4)',
      max30Min: '30 Min Support',
      autoSaved: 'Draft Auto-Saved',
      play: 'Play',
      pause: 'Pause',
      addScene: 'Add to Timeline',
      generate: 'Generate with AI',
      apply: 'Apply Effect',
      back: 'Back',
      videoTrack: 'Video',
      audioTrack: 'Audio',
      captionTrack: 'Captions',
    },
    autoCut: {
      cutLevel: 'Cut Level',
      light: 'Light',
      lightDesc: 'Silence + Waste only',
      medium: 'Medium',
      mediumDesc: 'Silence + Inactive + Blurry',
      strong: 'Strong',
      strongDesc: 'Cut all waste parts',
      original: 'Original',
      afterCut: 'After Cut',
      cutLabel: 'Cut',
      keptLabel: 'Kept',
      parts: 'parts',
      previewCut: 'Preview Cut Video',
      stopPreview: 'Stop Preview',
      undoRestore: 'Undo · Restore Original',
      saveMp4: 'Save Video (.mp4)',
      previewBeforeSave: 'Preview exported MP4 video before saving to Gallery',
      exportingProgress: 'Exporting',
      pleaseWait: 'Please Wait',
      saveToGallery: 'Save to Gallery',
      saveToFile: 'Save to File',
      savedSuccessfully: 'Saved Successfully',
      downloadFailedRetry: 'Download Failed, Try Again',
      verifyingFile: 'Verifying full video duration...',
    },
  },
  hi: {
    appName: 'Editor AI',
    viralSalesVideos: 'वायरल सेल्स वीडियो',
    tryIt: 'आज़माएं',
    newProject: 'नया प्रोजेक्ट',
    marketingVideo: 'मार्केटिंग वीडियो',
    tabs: {
      entertainment: 'मनोरंजन',
      marketing: 'मार्केटिंग',
    },
    sections: {
      aiTemplates: 'AI क्रिएटिव स्टूडियो',
      trending: 'ट्रेंडिंग',
      aiAutoCut: 'AI ऑटो कट',
      productAds: 'प्रोडक्ट विज्ञापन',
      seeAll: 'सभी',
    },
    nav: {
      home: 'होम',
      templates: 'टेम्पलेट्स',
      drafts: 'ड्राफ्ट्स',
      myProjects: 'माय प्रोजेक्ट्स',
      mine: 'प्रोफाइल',
    },
    captain: {
      title: 'AI CAPTAIN - फुल ऑटो एडिट',
      subtitle: 'साइलेंस और Umm/Ahh हटाएं, B-Roll, ज़ूम, बोल्ड कैप्शन और म्यूज़िक जोड़ें',
      uploadHint: 'व्लॉग, पॉडकास्ट, लाइव, टॉकिंग हेड, स्पीच',
      chooseStyle: 'वीडियो स्टाइल चुनें',
      styles: {
        vlog: 'Vlog',
        podcast: 'Podcast',
        'talking-head': 'Talking Head',
        live: 'Live',
      },
      goBtn: 'GO · ऑटो एडिट शुरू करें',
      processing: 'AI CAPTAIN एडिट कर रहा है...',
      removeFiller: 'साइलेंस + Umm, Ahh हटाया गया',
      cutBoring: 'बोरिंग हिस्सा काटा गया',
      autoBRoll: 'ऑटो B-Roll जोड़ा गया',
      zoomLines: 'खास लाइनों पर Zoom In / Out',
      boldCaptions: 'बोल्ड कैप्शन (Odia/HI/EN)',
      lowBgm: 'लो-वॉल्यूम बैकग्राउंड म्यूज़िक',
      openEditor: 'प्रीव्यू खोलें और MP4 एक्सपोर्ट करें',
      beforeAfter: 'पहले / बाद में',
    },
    quickActions: {
      longVideoEdit: 'लॉन्ग वीडियो एडिट',
      shortVideoEdit: 'शॉर्ट वीडियो एडिट',
      caption: 'कैप्शन',
      bRoll: 'B-Roll',
    },
    pro: {
      topBtn: 'PRO ₹99/माह',
      youArePro: 'You Are Pro',
      freePlan: 'FREE प्लान',
      freeLimit: '3 वीडियो / माह',
      freeWatermark: 'वॉटरमार्क के साथ',
      proPlan: 'PRO प्लान',
      proPrice: '₹99 / माह',
      proDesc: 'अनलिमिटेड वीडियो · बिना वॉटरमार्क · सभी AI फीचर्स',
      yearlyPlan: 'सालाना प्लान',
      yearlyPrice: '₹499 / वर्ष',
      yearlyDesc: 'सबसे किफायती · 58% बचत',
      mostPopular: 'Most Popular',
      bestValue: 'Best Value',
      payNow: 'अभी Pro अनलॉक करें',
      paymentMethods: 'UPI · PhonePe · GPay · Paytm · Card',
      unlockedToast: 'You Are Pro! सभी AI फीचर्स और बिना वॉटरमार्क अनलॉक।',
      limitReached: 'फ्री लिमिट (3 वीडियो/माह) पूरी हो गई। Pro अपग्रेड करें!',
    },
    projects: {
      myProjects: 'माय प्रोजेक्ट्स',
      allEditedVideos: 'सभी एडिट किए गए वीडियो',
      share: 'शेयर',
      shareTo: 'वीडियो शेयर करें',
      youtube: 'YouTube',
      instagram: 'Instagram',
      whatsapp: 'WhatsApp',
    },
    tools: {
      'image-to-video': 'फोटो से वीडियो',
      'text-to-video': 'टेक्स्ट से वीडियो',
      'video-gen': 'वीडियो जेन',
      'ai-auto-cut': 'AI ऑटो कट',
      'ai-ultra-hd': 'AI अल्ट्रा HD',
      retouch: 'रीटच',
      'ai-remover': 'AI रिमूवर',
      'ai-captions': 'AI कैप्शन',
      stabilize: 'स्टेबिलाइज़',
      'ai-voice-cloning': 'AI वॉइस क्लोन',
      'text-to-speech': 'टेक्स्ट से आवाज़',
      'optical-flow': 'ऑप्टिकल फ्लो',
      'script-to-video': 'स्क्रिप्ट से वीडियो',
    },
    cards: {
      aiStory: 'AI स्टोरी',
      motionControl: 'मोशन कंट्रोल',
      characterTransformation: 'कैरेक्टर ट्रांसफॉर्मेशन',
      multiPersonCollab: 'मल्टी-पर्सन कोलैब',
      danceTrends: 'डांस ट्रेंड्स',
      musicTrends: 'म्यूज़िक ट्रेंड्स',
      iconicMoments: 'आइकॉनिक मोमेंट्स',
      aiShortDramas: 'AI शॉर्ट ड्रामा',
      fruitPeopleStory: 'फ्रूट पीपल स्टोरी',
      fairyTales: 'परी कथाएँ',
      travelVlogs: 'ट्रैवल व्लॉग्स',
      dailyLife: 'डेली लाइफ',
      knowledgeLearning: 'नॉलेज लर्निंग',
      viralMarketing: 'वायरल मार्केटिंग',
      beauty: 'ब्यूटी',
      fashion: 'फैशन',
      food: 'फूड',
      productAds: 'प्रोडक्ट ऐड्स',
    },
    workspace: {
      importMedia: 'इम्पोर्ट',
      trim: 'ट्रिम',
      cutSplit: 'कट',
      merge: 'मर्ज',
      exportBtn: 'एक्सपोर्ट',
      noWatermark: 'बिना वॉटरमार्क',
      saveToGallery: 'गैलरी में सेव करें (.mp4)',
      max30Min: '30 मिनट सपोर्ट',
      autoSaved: 'ड्राफ्ट ऑटो-सेव्ड',
      play: 'चलाएं',
      pause: 'रोकें',
      addScene: 'टाइमलाइन में जोड़ें',
      generate: 'AI से बनाएं',
      apply: 'लागू करें',
      back: 'वापस',
      videoTrack: 'वीडियो',
      audioTrack: 'ऑडियो',
      captionTrack: 'कैप्शन',
    },
    autoCut: {
      cutLevel: 'कट लेवल',
      light: 'लाइट',
      lightDesc: 'सिर्फ साइलेंस + बेकार हिस्सा',
      medium: 'मीडियम',
      mediumDesc: 'साइलेंस + निष्क्रिय + धुंधला',
      strong: 'स्ट्रॉन्ग',
      strongDesc: 'सभी बेकार हिस्से काटें',
      original: 'असली',
      afterCut: 'कट के बाद',
      cutLabel: 'कटे',
      keptLabel: 'रखे',
      parts: 'हिस्से',
      previewCut: 'कट वीडियो देखें',
      stopPreview: 'प्रीव्यू रोकें',
      undoRestore: 'पूर्ववत करें · असली वापस लाएं',
      saveMp4: 'वीडियो सेव करें (.mp4)',
      previewBeforeSave: 'गैलरी में सेव करने से पहले एक्सपोर्टेड MP4 वीडियो देखें',
      exportingProgress: 'एक्सपोर्ट हो रहा है',
      pleaseWait: 'कृपया प्रतीक्षा करें',
      saveToGallery: 'गैलरी में सेव करें',
      saveToFile: 'फ़ाइल में सेव करें',
      savedSuccessfully: 'सफलतापूर्वक सेव हुआ',
      downloadFailedRetry: 'डाउनलोड विफल, फिर से प्रयास करें',
      verifyingFile: 'पूरे वीडियो की अवधि सत्यापित हो रही है...',
    },
  },
  or: {
    appName: 'Editor AI',
    viralSalesVideos: 'ଭାଇରାଲ୍ ସେଲ୍ସ ଭିଡିଓ',
    tryIt: 'ଚେଷ୍ଟା କରନ୍ତୁ',
    newProject: 'ନୂଆ ପ୍ରୋଜେକ୍ଟ',
    marketingVideo: 'ମାର୍କେଟିଂ ଭିଡିଓ',
    tabs: {
      entertainment: 'ମନୋରଞ୍ଜନ',
      marketing: 'ମାର୍କେଟିଂ',
    },
    sections: {
      aiTemplates: 'AI କ୍ରିଏଟିଭ୍ ଷ୍ଟୁଡିଓ',
      trending: 'ଟ୍ରେଣ୍ଡିଂ',
      aiAutoCut: 'AI ଅଟୋ କଟ୍',
      productAds: 'ପ୍ରଡକ୍ଟ ବିଜ୍ଞାପନ',
      seeAll: 'ସବୁ',
    },
    nav: {
      home: 'ହୋମ୍',
      templates: 'ଟେମ୍ପଲେଟ୍',
      drafts: 'ଡ୍ରାଫ୍ଟସ୍',
      myProjects: 'ମୋ ପ୍ରୋଜେକ୍ଟ',
      mine: 'ମୋର',
    },
    captain: {
      title: 'AI CAPTAIN - ଫୁଲ୍ ଅଟୋ ଏଡିଟ୍',
      subtitle: 'ନୀରବତା ଓ Umm/Ahh କାଟନ୍ତୁ, B-Roll, ଜୁମ୍, ବୋଲ୍ଡ କ୍ୟାପସନ୍ ଓ ମ୍ୟୁଜିକ୍ ଯୋଡ଼ନ୍ତୁ',
      uploadHint: 'ଭ୍ଲଗ୍, ପଡକାଷ୍ଟ, ଲାଇଭ୍, ଟକିଂ ହେଡ୍, ସ୍ପିଚ୍',
      chooseStyle: 'ଭିଡିଓ ଷ୍ଟାଇଲ୍ ବାଛନ୍ତୁ',
      styles: {
        vlog: 'Vlog',
        podcast: 'Podcast',
        'talking-head': 'Talking Head',
        live: 'Live',
      },
      goBtn: 'GO · ଫୁଲ୍ ଅଟୋ ଏଡିଟ୍',
      processing: 'AI CAPTAIN ଏଡିଟ୍ କରୁଛି...',
      removeFiller: 'ନୀରବତା + Umm, Ahh ହଟାଗଲା',
      cutBoring: 'ଅଦରକାରୀ ଅଂଶ କଟ୍ ହେଲା',
      autoBRoll: 'ଅଟୋ B-Roll ଯୋଡ଼ାଗଲା',
      zoomLines: 'ମୁଖ୍ୟ ଲାଇନ୍‌ରେ Zoom In / Out',
      boldCaptions: 'ବୋଲ୍ଡ କ୍ୟାପସନ୍ (ଓଡ଼ିଆ/EN/HI)',
      lowBgm: 'କମ୍ ଭଲ୍ୟୁମ୍ ବ୍ୟାକଗ୍ରାଉଣ୍ଡ ମ୍ୟୁଜିକ୍',
      openEditor: 'ପ୍ରିଭ୍ୟୁ ଦେଖନ୍ତୁ ଓ MP4 ଏକ୍ସପୋର୍ଟ କରନ୍ତୁ',
      beforeAfter: 'ପୂର୍ବରୁ / ପରେ',
    },
    quickActions: {
      longVideoEdit: 'ଲଙ୍ଗ୍ ଭିଡିଓ ଏଡିଟ୍',
      shortVideoEdit: 'ସର୍ଟ ଭିଡିଓ ଏଡିଟ୍',
      caption: 'କ୍ୟାପସନ୍',
      bRoll: 'B-Roll',
    },
    pro: {
      topBtn: 'PRO ₹99/ମାସ',
      youArePro: 'You Are Pro',
      freePlan: 'FREE ପ୍ଲାନ୍',
      freeLimit: 'ମାସକୁ 3 ଭିଡିଓ',
      freeWatermark: 'ୱାଟରମାର୍କ ସହିତ',
      proPlan: 'PRO ପ୍ଲାନ୍',
      proPrice: '₹99 / ମାସ',
      proDesc: 'ଅନଲିମିଟେଡ୍ ଭିଡିଓ · ୱାଟରମାର୍କ ନାହିଁ · ସବୁ AI ଫିଚର୍',
      yearlyPlan: 'ବାର୍ଷିକ ପ୍ଲାନ୍',
      yearlyPrice: '₹499 / ବର୍ଷ',
      yearlyDesc: 'ସବୁଠୁ ଭଲ ଅଫର୍ · 58% ସଞ୍ଚୟ',
      mostPopular: 'Most Popular',
      bestValue: 'Best Value',
      payNow: 'ତୁରନ୍ତ Pro ଅନଲକ୍ କରନ୍ତୁ',
      paymentMethods: 'UPI · PhonePe · GPay · Paytm · Card',
      unlockedToast: 'You Are Pro! ସବୁ AI ଫିଚର୍ ଓ ବିନା ୱାଟରମାର୍କ ଅନଲକ୍ ହେଲା।',
      limitReached: 'ଫ୍ରି ସୀମା (ମାସକୁ 3 ଭିଡିଓ) ଶେଷ। Pro ନିଅନ୍ତୁ!',
    },
    projects: {
      myProjects: 'ମୋ ପ୍ରୋଜେକ୍ଟ',
      allEditedVideos: 'ସବୁ ଏଡିଟ୍ ହୋଇଥିବା ଭିଡିଓ',
      share: 'ସେୟାର୍',
      shareTo: 'ଭିଡିଓ ସେୟାର୍ କରନ୍ତୁ',
      youtube: 'YouTube',
      instagram: 'Instagram',
      whatsapp: 'WhatsApp',
    },
    tools: {
      'image-to-video': 'ଫଟୋରୁ ଭିଡିଓ',
      'text-to-video': 'ଟେକ୍ସଟରୁ ଭିଡିଓ',
      'video-gen': 'ଭିଡିଓ ଜେନ୍',
      'ai-auto-cut': 'AI ଅଟୋ କଟ୍',
      'ai-ultra-hd': 'AI ଅଲ୍ଟ୍ରା HD',
      retouch: 'ରିଟଚ୍',
      'ai-remover': 'AI ରିମୁଭର୍',
      'ai-captions': 'AI କ୍ୟାପସନ୍',
      stabilize: 'ଷ୍ଟାବିଲାଇଜ୍',
      'ai-voice-cloning': 'AI ଭଏସ୍ କ୍ଲୋନ୍',
      'text-to-speech': 'ଟେକ୍ସଟ୍-ଟୁ-ସ୍ପିଚ୍',
      'optical-flow': 'ଅପ୍ଟିକାଲ୍ ଫ୍ଲୋ',
      'script-to-video': 'ସ୍କ୍ରିପ୍ଟରୁ ଭିଡିଓ',
    },
    cards: {
      aiStory: 'AI କାହାଣୀ',
      motionControl: 'ମୋସନ୍ କଣ୍ଟ୍ରୋଲ୍',
      characterTransformation: 'ଚରିତ୍ର ପରିବର୍ତ୍ତନ',
      multiPersonCollab: 'ମଲ୍ଟି-ପର୍ସନ୍ କୋଲାବ୍',
      danceTrends: 'ଡ୍ୟାନ୍ସ ଟ୍ରେଣ୍ଡସ୍',
      musicTrends: 'ମ୍ୟୁଜିକ୍ ଟ୍ରେଣ୍ଡସ୍',
      iconicMoments: 'ଆଇକନିକ୍ ମୁହୂର୍ତ୍ତ',
      aiShortDramas: 'AI ସର୍ଟ ଡ୍ରାମା',
      fruitPeopleStory: 'ଫ୍ରୁଟ୍ ପିପୁଲ୍ ଷ୍ଟୋରୀ',
      fairyTales: 'ପରୀ କାହାଣୀ',
      travelVlogs: 'ଟ୍ରାଭେଲ୍ ଭ୍ଲଗ୍',
      dailyLife: 'ଦୈନନ୍ଦିନ ଜୀବନ',
      knowledgeLearning: 'ଜ୍ଞାନ ଶିକ୍ଷା',
      viralMarketing: 'ଭାଇରାଲ୍ ମାର୍କେଟିଂ',
      beauty: 'ବ୍ୟୁଟି',
      fashion: 'ଫ୍ୟାସନ୍',
      food: 'ଖାଦ୍ୟ',
      productAds: 'ପ୍ରଡକ୍ଟ ଆଡ୍ସ',
    },
    workspace: {
      importMedia: 'ଇମ୍ପୋର୍ଟ',
      trim: 'ଟ୍ରିମ୍',
      cutSplit: 'କଟ୍',
      merge: 'ମର୍ଜ',
      exportBtn: 'ଏକ୍ସପୋର୍ଟ',
      noWatermark: 'ୱାଟରମାର୍କ ନାହିଁ',
      saveToGallery: 'ଗ୍ୟାଲେରୀରେ ସେଭ୍ (.mp4)',
      max30Min: '30 ମିନିଟ୍ ସପୋର୍ଟ',
      autoSaved: 'ଡ୍ରାଫ୍ଟ ଅଟୋ-ସେଭ୍',
      play: 'ଚଲାନ୍ତୁ',
      pause: 'ରୋକନ୍ତୁ',
      addScene: 'ଟାଇମଲାଇନ୍‌ରେ ଯୋଡ଼ନ୍ତୁ',
      generate: 'AI ରେ ତିଆରି',
      apply: 'ଲାଗୁ କରନ୍ତୁ',
      back: 'ପଛକୁ',
      videoTrack: 'ଭିଡିଓ',
      audioTrack: 'ଅଡିଓ',
      captionTrack: 'କ୍ୟାପସନ୍',
    },
    autoCut: {
      cutLevel: 'କଟ୍ ସ୍ତର (Cut Level)',
      light: 'ଲାଇଟ୍ (Light)',
      lightDesc: 'କେବଳ ନୀରବତା + ଖାଲି ଅଂଶ',
      medium: 'ମିଡିଅମ୍ (Medium)',
      mediumDesc: 'ନୀରବତା + ନିଷ୍କ୍ରିୟ + ଅସ୍ପଷ୍ଟ',
      strong: 'ଷ୍ଟ୍ରଙ୍ଗ୍ (Strong)',
      strongDesc: 'ସବୁ ଅଦରକାରୀ ଅଂଶ କଟ୍',
      original: 'ମୂଳ',
      afterCut: 'କଟ୍ ପରେ',
      cutLabel: 'କଟ୍',
      keptLabel: 'ରଖାଗଲା',
      parts: 'ଅଂଶ',
      previewCut: 'କଟ୍ ଭିଡିଓ ଦେଖନ୍ତୁ',
      stopPreview: 'ପ୍ରିଭ୍ୟୁ ବନ୍ଦ',
      undoRestore: 'ପୂର୍ବବସ୍ଥା (Restore Original)',
      saveMp4: 'ଭିଡିଓ ସେଭ୍ (.mp4)',
      previewBeforeSave: 'ଗ୍ୟାଲେରୀରେ ସେଭ୍ କରିବା ପୂର୍ବରୁ MP4 ଭିଡିଓ ଦେଖନ୍ତୁ',
      exportingProgress: 'ଏକ୍ସପୋର୍ଟ ହେଉଛି',
      pleaseWait: 'ଦୟାକରି ଅପେକ୍ଷା କରନ୍ତୁ',
      saveToGallery: 'ଗ୍ୟାଲେରୀରେ ସେଭ୍ କରନ୍ତୁ',
      saveToFile: 'ଫାଇଲ୍‌ରେ ସେଭ୍ କରନ୍ତୁ',
      savedSuccessfully: 'ସଫଳତାର ସହ ସେଭ୍ ହେଲା',
      downloadFailedRetry: 'ଡାଉନଲୋଡ୍ ବିଫଳ, ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ',
      verifyingFile: 'ସମ୍ପୂର୍ଣ୍ଣ ଭିଡିଓ ଅବଧି ଯାଞ୍ଚ ହେଉଛି...',
    },
  },
};
