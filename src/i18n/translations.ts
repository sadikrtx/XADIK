import type { Language } from '../types/settings';

export interface ServiceItemCopy {
  id: 'webApp' | 'aiAgent' | 'ecommerce' | 'paymentAutomation';
  title: string;
  description: string;
  bullets: [string, string, string];
}

export interface ProcessStepCopy {
  number: string;
  title: string;
  description: string;
}

export interface FaqItemCopy {
  id: string;
  question: string;
  answer: string;
}

export interface TranslationDictionary {
  nav: {
    home: string;
    services: string;
    portfolio: string;
    store: string;
    about: string;
    contact: string;
    whatsapp: string;
    openMenu: string;
    closeMenu: string;
    languageSwitcherLabel: string;
  };
  hero: {
    primaryCta: string;
    secondaryCta: string;
    chipAiProducts: string;
    chipAutoDelivery: string;
    photoAlt: string;
    scrollDown: string;
  };
  services: {
    eyebrow: string;
    title: string;
    subtitle: string;
    examplePrefix: string;
    items: ServiceItemCopy[];
  };
  portfolio: {
    eyebrow: string;
    title: string;
    subtitle: string;
    statusLive: string;
    statusComingSoon: string;
    statusAndroid: string;
    detailsButton: string;
    viewLive: string;
    backToAll: string;
    whatsInside: string;
    techUsed: string;
    viewLiveProject: string;
    comingSoonNote: string;
    androidAppNote: string;
    seeInStore: string;
    galleryTitle: string;
    resultsTitle: string;
    relatedTitle: string;
    detailCtaTitle: string;
    detailCtaButton: string;
    notFoundTitle: string;
    notFoundSubtitle: string;
    backToPortfolio: string;
  };
  about: {
    eyebrow: string;
    photoAlt: string;
    builtProjectsLabel: string;
    checks: [string, string, string];
    cta: string;
  };
  process: {
    eyebrow: string;
    title: string;
    subtitle: string;
    steps: ProcessStepCopy[];
  };
  faq: {
    eyebrow: string;
    title: string;
    items: FaqItemCopy[];
  };
  workedWith: {
    eyebrow: string;
    title: string;
    subtitle: string;
  };
  testimonials: {
    eyebrow: string;
    title: string;
    subtitle: string;
    writeReviewCta: string;
    modalTitle: string;
    closeLabel: string;
    nameLabel: string;
    namePlaceholder: string;
    productLabel: string;
    productPlaceholder: string;
    generalProductOption: string;
    ratingLabel: string;
    starAriaLabel: string;
    textLabel: string;
    textPlaceholder: string;
    submitButton: string;
    submittingButton: string;
    successToast: string;
    submitError: string;
    errors: {
      nameRequired: string;
      productRequired: string;
      ratingRequired: string;
      textRequired: string;
      textMinLength: string;
    };
  };
  contact: {
    ctaBandTitle: string;
    ctaBandButton: string;
    eyebrow: string;
    title: string;
    subtitle: string;
    infoPhoneLabel: string;
    infoWhatsappLabel: string;
    infoEmailLabel: string;
    form: {
      nameLabel: string;
      namePlaceholder: string;
      phoneLabel: string;
      phonePlaceholder: string;
      messageLabel: string;
      messagePlaceholder: string;
      submitButton: string;
      sendingButton: string;
      successMessage: string;
      errorSubmit: string;
      errors: {
        nameRequired: string;
        phoneRequired: string;
        phoneInvalid: string;
        messageRequired: string;
        messageMinLength: string;
      };
    };
  };
  footer: {
    quickLinks: string;
    solutionsTitle: string;
    legalTitle: string;
    contact: string;
    reviewsLink: string;
    locationNote: string;
    whatsappCta: string;
    allRightsReserved: string;
    payWithPayVerify: string;
    privacy: string;
    terms: string;
    closeModal: string;
  };
  checkout: {
    pageTitle: string;
    backToStore: string;
    notFoundTitle: string;
    notFoundSubtitle: string;
    priceNotSetTitle: string;
    priceNotSetSubtitle: string;
    whatsappMessageCta: string;
    summaryTitle: string;
    priceLabel: string;
    totalLabel: string;
    deliveryTypeLabel: string;
    deliveryDescriptions: {
      download: string;
      license: string;
      account: string;
      manual: string;
    };
    form: {
      sectionTitle: string;
      nameLabel: string;
      namePlaceholder: string;
      phoneLabel: string;
      phonePlaceholder: string;
      emailLabel: string;
      emailPlaceholder: string;
      methodLabel: string;
      payButtonPrefix: string;
      preparingButton: string;
      submitError: string;
      errors: {
        nameRequired: string;
        phoneRequired: string;
        phoneInvalid: string;
        emailRequired: string;
        emailInvalid: string;
        methodRequired: string;
      };
    };
    fallback: {
      title: string;
      messageTemplate: string;
      orderIdLabel: string;
      copyButton: string;
      copiedToast: string;
      whatsappCta: string;
      whatsappPrefillTemplate: string;
    };
    panel: {
      titleTemplate: string;
      sendMoneyLabel: string;
      copyButton: string;
      copiedToast: string;
      amountLabel: string;
      amountNote: string;
      step1Template: string;
      step2: string;
      step3: string;
      trxPlaceholder: string;
      trxSubmitButton: string;
      trxSubmittingButton: string;
      trxReceivedNote: string;
      trxErrorNote: string;
      waitingStatus: string;
      expiresInLabel: string;
      confirmingStatus: string;
      expiredNote: string;
      failedNote: string;
      payAgainButton: string;
      creatingNewSession: string;
      pollTroubleNote: string;
      openHostedLink: string;
      orderRefLabel: string;
    };
  };
  orderSuccess: {
    paidTitle: string;
    pendingTitle: string;
    pendingSubtitle: string;
    backToCheckout: string;
    failedTitle: string;
    failedSubtitle: string;
    payAgain: string;
    notFoundTitle: string;
    notFoundSubtitle: string;
    orderDetailsTitle: string;
    productLabel: string;
    orderIdLabel: string;
    amountPaidLabel: string;
    methodLabel: string;
    trxIdLabel: string;
    dateLabel: string;
    copyButton: string;
    copiedToast: string;
    deliveryTitle: string;
    downloadButton: string;
    downloadSaveNote: string;
    licenseKeyLabel: string;
    accountActivatedLabel: string;
    processingNote: string;
    viewMyPurchases: string;
    moreProducts: string;
  };
}

export const translations: Record<Language, TranslationDictionary> = {
  bn: {
    nav: {
      home: 'হোম',
      services: 'সার্ভিস',
      portfolio: 'পোর্টফোলিও',
      store: 'স্টোর',
      about: 'আমার সম্পর্কে',
      contact: 'যোগাযোগ',
      whatsapp: 'WhatsApp',
      openMenu: 'মেনু খুলুন',
      closeMenu: 'মেনু বন্ধ করুন',
      languageSwitcherLabel: 'ভাষা পরিবর্তন করুন',
    },
    hero: {
      primaryCta: 'প্রোডাক্ট দেখুন',
      secondaryCta: 'আমার কাজ দেখুন',
      chipAiProducts: 'AI Products',
      chipAutoDelivery: 'অটো ডেলিভারি',
      photoAlt: 'Sadik — AI Tools & Web App Builder পোর্ট্রেট',
      scrollDown: 'নিচে স্ক্রল করুন',
    },
    services: {
      eyebrow: 'আমার সার্ভিস',
      title: 'আমি যা বানিয়ে দিই',
      subtitle: 'আইডিয়া থেকে লাইভ প্রোডাক্ট — ডিজাইন, ডেভেলপমেন্ট আর অটোমেশন একসাথে।',
      examplePrefix: 'উদাহরণ:',
      items: [
        {
          id: 'webApp',
          title: 'ওয়েব অ্যাপ ডেভেলপমেন্ট',
          description: 'ব্যবসার জন্য দ্রুত, মোবাইল-ফ্রেন্ডলি ওয়েব অ্যাপ — ড্যাশবোর্ড, টুল আর কাস্টম সিস্টেম।',
          bullets: ['মোবাইল-ফার্স্ট ডিজাইন', 'দ্রুত লোডিং', 'সহজ অ্যাডমিন প্যানেল'],
        },
        {
          id: 'aiAgent',
          title: 'AI এজেন্ট ও চ্যাটবট',
          description: 'কাস্টমারের প্রশ্নের উত্তর, অর্ডার নেওয়া আর সাপোর্ট — 24/7 অটো AI এজেন্ট।',
          bullets: ['নিজের বিজনেসের ডেটায় ট্রেইনড', 'অর্ডার নিতে পারে', 'মানুষের কাছে হ্যান্ডওভার'],
        },
        {
          id: 'ecommerce',
          title: 'ই-কমার্স সলিউশন',
          description: 'অর্ডার, স্টক, স্টাফ আর রিপোর্টসহ সম্পূর্ণ অনলাইন দোকান — KenaX BD-এর মতো।',
          bullets: ['অর্ডার ও স্টক ম্যানেজমেন্ট', 'স্টাফ পারমিশন', 'সেলস রিপোর্ট'],
        },
        {
          id: 'paymentAutomation',
          title: 'পেমেন্ট অটোমেশন',
          description: 'bKash/Nagad পেমেন্ট অটো-ভেরিফাই আর অটো-ডেলিভারি — PayVerify BD-এর মতো সিস্টেম।',
          bullets: ['SMS দিয়ে অটো-ভেরিফাই', 'অটো ডেলিভারি', 'ওয়েবহুক নোটিফিকেশন'],
        },
      ],
    },
    portfolio: {
      eyebrow: 'পোর্টফোলিও',
      title: 'আমার বানানো প্রজেক্ট',
      subtitle: 'প্রতিটা প্রজেক্টই বাস্তব সমস্যার সমাধান — লাইভ লিংকে গিয়ে নিজে দেখে নিতে পারো।',
      statusLive: 'লাইভ',
      statusComingSoon: 'শীঘ্রই আসছে',
      statusAndroid: 'Android অ্যাপ',
      detailsButton: 'বিস্তারিত',
      viewLive: 'লাইভ দেখুন ↗',
      backToAll: '← সব প্রজেক্ট',
      whatsInside: 'যা যা আছে',
      techUsed: 'ব্যবহৃত টেকনোলজি',
      viewLiveProject: 'লাইভ প্রজেক্ট দেখুন',
      comingSoonNote: 'এই প্রজেক্টটি শীঘ্রই লাইভ হচ্ছে',
      androidAppNote: 'এটি একটি Android অ্যাপ',
      seeInStore: 'স্টোরে দেখুন',
      galleryTitle: 'গ্যালারি',
      resultsTitle: 'ফলাফল',
      relatedTitle: 'আরও প্রজেক্ট',
      detailCtaTitle: 'এরকম কিছু বানাতে চান?',
      detailCtaButton: 'WhatsApp-এ কথা বলুন',
      notFoundTitle: 'প্রজেক্টটি পাওয়া যায়নি',
      notFoundSubtitle: 'তুমি যে প্রজেক্টটি খুঁজছো তা এখন উপলব্ধ নয় বা সরিয়ে নেওয়া হয়েছে।',
      backToPortfolio: 'পোর্টফোলিওতে ফিরে যাও',
    },
    about: {
      eyebrow: 'আমার সম্পর্কে',
      photoAlt: 'Sadik — কালো শার্ট স্টুডিও পোর্ট্রেট',
      builtProjectsLabel: 'তৈরি করা প্রজেক্ট:',
      checks: [
        'আইডিয়া থেকে লাইভ — পুরোটা এক হাতে',
        'বাংলা ও ইংরেজি — দুই ভাষায় সাপোর্ট',
        'লাইভের পরেও সাপোর্ট ও আপডেট',
      ],
      cta: 'যোগাযোগ করুন',
    },
    process: {
      eyebrow: 'কাজের ধাপ',
      title: 'কীভাবে কাজ করি',
      subtitle: 'পরিষ্কার 4টা ধাপ — কোনো লুকোচুরি নেই, প্রতিটা ধাপে আপডেট পাবে।',
      steps: [
        {
          number: '1',
          title: 'শুনি',
          description: 'তোমার সমস্যা আর দরকারটা ভালো করে বুঝি।',
        },
        {
          number: '2',
          title: 'প্ল্যান',
          description: 'ডিজাইন ও ফিচারের পরিষ্কার প্ল্যান — প্রজেক্ট অনুযায়ী কয়েকদিন থেকে ১–২ সপ্তাহ।',
        },
        {
          number: '3',
          title: 'বানাই',
          description: 'ধাপে ধাপে বানাই, প্রতিটা ধাপে দেখতে পারো।',
        },
        {
          number: '4',
          title: 'সাপোর্ট',
          description: 'লাইভের পর সাপোর্ট, ফিক্স আর আপডেট চলতে থাকে।',
        },
      ],
    },
    faq: {
      eyebrow: 'FAQ',
      title: 'সাধারণ প্রশ্ন',
      items: [
        {
          id: 'timeline',
          question: 'একটা ওয়েব অ্যাপ বানাতে কতদিন লাগে?',
          answer:
            'প্রোডাক্টের সাইজের উপর নির্ভর করে — ছোট টুল কয়েকদিনে, বড় সিস্টেমে কয়েক সপ্তাহ। প্ল্যানের সময়েই পরিষ্কার টাইমলাইন পেয়ে যাবে।',
        },
        {
          id: 'pricing',
          question: 'দাম কীভাবে ঠিক হয়?',
          answer:
            'ফিচার আর জটিলতা অনুযায়ী। স্টোরের প্রোডাক্টগুলোর দাম ফিক্সড, কাস্টম কাজের জন্য প্ল্যানের সাথে কোট পাবে — পরে লুকানো খরচ নেই।',
        },
        {
          id: 'payment',
          question: 'পেমেন্ট কীভাবে করব?',
          answer:
            'bKash / Nagad দিয়ে PayVerify-এর মাধ্যমে — পেমেন্ট অটো-ভেরিফাই হয়, তোমাকে স্ক্রিনশট পাঠাতে হয় না।',
        },
        {
          id: 'delivery',
          question: 'কেনার পর প্রোডাক্ট কীভাবে পাব?',
          answer:
            "ডিজিটাল প্রোডাক্ট অটো-ডেলিভারি হয় — পেমেন্ট সফল হলেই ডাউনলোড / লাইসেন্স / অ্যাকাউন্ট সাথে সাথে পেয়ে যাবে। যেগুলো ম্যানুয়াল, সেগুলোতে 'প্রসেসিং' অবস্থা দেখাবে আর দ্রুত ডেলিভারি করা হবে।",
        },
        {
          id: 'support',
          question: 'লাইভের পর সাপোর্ট পাব?',
          answer:
            'হ্যাঁ — বাগ ফিক্স আর ব্যবহারের সাহায্যের জন্য WhatsApp-এ সরাসরি যোগাযোগ করতে পারবে।',
        },
        {
          id: 'privacy',
          question: 'আমার আইডিয়া কি গোপন থাকবে?',
          answer: 'হ্যাঁ। তোমার আইডিয়া, ডেটা আর অ্যাকাউন্টের তথ্য কারো সাথে শেয়ার করা হয় না।',
        },
      ],
    },
    workedWith: {
      eyebrow: 'পার্টনার ও প্রজেক্ট',
      title: 'যাদের সাথে কাজ করেছি',
      subtitle: 'ফিনটেক, AI অটোমেশন, ই-কমার্স ও গার্মেন্টস ব্যবসার জন্য বাস্তব ওয়েব অ্যাপ ও ডিজিটাল সিস্টেম তৈরি করেছি।',
    },
    testimonials: {
      eyebrow: 'ক্লায়েন্ট ফিডব্যাক',
      title: 'ক্লায়েন্টরা যা বলেছেন',
      subtitle: 'আমাদের প্রোডাক্ট ও কাস্টম সার্ভিস ব্যবহার করে ব্যবসাগুলোর বাস্তব অভিজ্ঞতা।',
      writeReviewCta: 'রিভিউ দিন',
      modalTitle: 'তোমার রিভিউ লেখো',
      closeLabel: 'বন্ধ করুন',
      nameLabel: 'তোমার নাম',
      namePlaceholder: 'যেমন: রাকিবুল ইসলাম',
      productLabel: 'প্রোডাক্ট বেছে নাও',
      productPlaceholder: 'একটি প্রোডাক্ট নির্বাচন করো',
      generalProductOption: 'XADIK — সাধারণ সার্ভিস / প্রোডাক্ট',
      ratingLabel: 'রেটিং দাও',
      starAriaLabel: 'স্টার রেটিং',
      textLabel: 'তোমার অভিজ্ঞতা',
      textPlaceholder: 'প্রোডাক্ট বা সার্ভিস ব্যবহার করে তোমার অভিজ্ঞতা কেমন ছিল…',
      submitButton: 'রিভিউ জমা দাও',
      submittingButton: 'পাঠানো হচ্ছে…',
      successToast: 'ধন্যবাদ! রিভিউটি যাচাইয়ের পর দেখানো হবে।',
      submitError: 'রিভিউ পাঠানো যায়নি — একটু পরে আবার চেষ্টা করো।',
      errors: {
        nameRequired: 'অনুগ্রহ করে তোমার নাম লেখো।',
        productRequired: 'একটি প্রোডাক্ট নির্বাচন করো।',
        ratingRequired: 'কমপক্ষে 1 স্টার রেটিং দাও।',
        textRequired: 'অনুগ্রহ করে তোমার রিভিউ লেখো।',
        textMinLength: 'রিভিউ কমপক্ষে 10 অক্ষরের হতে হবে।',
      },
    },
    contact: {
      ctaBandTitle: 'কোনো আইডিয়া আছে? চলো বানিয়ে ফেলি।',
      ctaBandButton: 'WhatsApp-এ মেসেজ করো',
      eyebrow: 'যোগাযোগ',
      title: 'কথা বলো',
      subtitle: 'ফর্মটা পূরণ করো, অথবা সরাসরি ফোন / WhatsApp-এ যোগাযোগ করো।',
      infoPhoneLabel: 'ফোন',
      infoWhatsappLabel: 'WhatsApp',
      infoEmailLabel: 'ইমেইল',
      form: {
        nameLabel: 'তোমার নাম',
        namePlaceholder: 'যেমন: তারেক হাসান',
        phoneLabel: 'মোবাইল নম্বর',
        phonePlaceholder: '01XXXXXXXXX',
        messageLabel: 'মেসেজ',
        messagePlaceholder: 'তোমার প্রজেক্ট বা আইডিয়া সম্পর্কে সংক্ষেপে লেখো…',
        submitButton: 'পাঠিয়ে দাও',
        sendingButton: 'পাঠানো হচ্ছে…',
        successMessage: 'মেসেজ পাঠানো হয়েছে! শীঘ্রই যোগাযোগ করব।',
        errorSubmit: 'পাঠানো যায়নি — একটু পরে আবার চেষ্টা করো, অথবা WhatsApp-এ মেসেজ করো।',
        errors: {
          nameRequired: 'অনুগ্রহ করে তোমার নাম লেখো।',
          phoneRequired: 'অনুগ্রহ করে মোবাইল নম্বর দাও।',
          phoneInvalid: 'সঠিক বাংলাদেশি মোবাইল নম্বর দাও (01XXXXXXXXX বা +8801XXXXXXXXX)।',
          messageRequired: 'অনুগ্রহ করে তোমার মেসেজ লেখো।',
          messageMinLength: 'মেসেজ কমপক্ষে 10 অক্ষরের হতে হবে।',
        },
      },
    },
    footer: {
      quickLinks: 'নেভিগেশন',
      solutionsTitle: 'প্রোডাক্ট ও সলিউশন',
      legalTitle: 'পলিসি ও তথ্য',
      contact: 'যোগাযোগ',
      reviewsLink: 'ক্লায়েন্ট রিভিউ',
      locationNote: 'বাংলাদেশ · সারা দেশে রিমোট সার্ভিস',
      whatsappCta: 'WhatsApp-এ কথা বলুন',
      allRightsReserved: 'সর্বস্বত্ব সংরক্ষিত।',
      payWithPayVerify: 'PayVerify অটো-পেমেন্ট সমর্থিত',
      privacy: 'প্রাইভেসি পলিসি',
      terms: 'শর্তাবলি (Terms)',
      closeModal: 'বন্ধ করুন',
    },
    checkout: {
      pageTitle: 'চেকআউট',
      backToStore: '← স্টোরে ফিরে যাও',
      notFoundTitle: 'প্রোডাক্টটি পাওয়া যায়নি',
      notFoundSubtitle: 'তুমি যে প্রোডাক্টটি কিনতে চাইছো তা এখন উপলব্ধ নয় বা বন্ধ আছে।',
      priceNotSetTitle: 'এই প্রোডাক্টের দাম এখনো সেট হয়নি',
      priceNotSetSubtitle: 'এই প্রোডাক্টটি সম্পর্কে জানতে বা অর্ডার করতে WhatsApp-এ সরাসরি মেসেজ করো।',
      whatsappMessageCta: 'WhatsApp-এ মেসেজ করো',
      summaryTitle: 'অর্ডার সামারি',
      priceLabel: 'মূল্য',
      totalLabel: 'মোট',
      deliveryTypeLabel: 'ডেলিভারি',
      deliveryDescriptions: {
        download: 'অটো ডাউনলোড — পেমেন্ট কনফার্ম হলেই ডাউনলোড লিংক পাবে',
        license: 'অটো লাইসেন্স কী — পেমেন্ট কনফার্ম হলেই সাথে সাথে কী পাবে',
        account: 'অটো অ্যাকাউন্ট অ্যাক্টিভেশন — পেমেন্ট কনফার্ম হলেই অ্যাক্টিভ',
        manual: 'ম্যানুয়াল ডেলিভারি — পেমেন্টের পর দ্রুত প্রসেস করে জানানো হবে',
      },
      form: {
        sectionTitle: 'তোমার তথ্য ও পেমেন্ট মেথড',
        nameLabel: 'তোমার নাম',
        namePlaceholder: 'যেমন: তারেক হাসান',
        phoneLabel: 'মোবাইল নম্বর (bKash/Nagad যেটা দিয়ে পেমেন্ট করবে)',
        phonePlaceholder: '01XXXXXXXXX',
        emailLabel: 'ইমেইল',
        emailPlaceholder: 'you@example.com',
        methodLabel: 'পেমেন্ট মেথড বেছে নাও',
        payButtonPrefix: 'পেমেন্ট করুন — ',
        preparingButton: 'তৈরি হচ্ছে…',
        submitError: 'অর্ডার তৈরি করা যায়নি — একটু পরে আবার চেষ্টা করো।',
        errors: {
          nameRequired: 'অনুগ্রহ করে তোমার নাম লেখো।',
          phoneRequired: 'অনুগ্রহ করে মোবাইল নম্বর দাও।',
          phoneInvalid: 'সঠিক বাংলাদেশি মোবাইল নম্বর দাও (01XXXXXXXXX বা +8801XXXXXXXXX)।',
          emailRequired: 'অনুগ্রহ করে তোমার ইমেইল দাও।',
          emailInvalid: 'সঠিক ইমেইল ঠিকানা লেখো।',
          methodRequired: 'একটি পেমেন্ট মেথড নির্বাচন করো।',
        },
      },
      fallback: {
        title: 'অর্ডারটি সংরক্ষণ করা হয়েছে',
        messageTemplate:
          'অনলাইন পেমেন্ট এখন চালু নেই। তোমার অর্ডারটি রাখা হয়েছে ({orderId}) — WhatsApp-এ মেসেজ করলেই পেমেন্ট ও ডেলিভারি সম্পন্ন করা হবে।',
        orderIdLabel: 'অর্ডার আইডি',
        copyButton: 'কপি',
        copiedToast: 'কপি হয়েছে',
        whatsappCta: 'WhatsApp-এ মেসেজ করো',
        whatsappPrefillTemplate:
          'আসসালামু আলাইকুম! আমি "{productName}" অর্ডার করেছি। অর্ডার আইডি: {orderId}। পেমেন্ট ও ডেলিভারি সম্পন্ন করতে চাই।',
      },
      panel: {
        titleTemplate: '{method}-এ পেমেন্ট করুন',
        sendMoneyLabel: 'এই নম্বরে সেন্ড মানি করুন',
        copyButton: 'কপি',
        copiedToast: 'কপি হয়েছে',
        amountLabel: 'পরিমাণ',
        amountNote: 'ঠিক এই পরিমাণটাই পাঠাও — কম/বেশি হলে মিলতে দেরি হতে পারে।',
        step1Template: 'তোমার {method} অ্যাপ থেকে উপরের নম্বরে সেন্ড মানি করো',
        step2: 'পেমেন্ট হলে এই পেজেই অটো-কনফার্ম হবে — পেজটা খোলা রাখো',
        step3: 'চাইলে নিচে TrxID বসালে মিলতে দ্রুত হবে (বাধ্যতামূলক নয়)',
        trxPlaceholder: 'TrxID',
        trxSubmitButton: 'জমা দাও',
        trxSubmittingButton: 'পাঠানো হচ্ছে…',
        trxReceivedNote: 'TrxID পাওয়া গেছে — মিললেই কনফার্ম হবে।',
        trxErrorNote: 'TrxID পাঠানো যায়নি — সমস্যা নেই, SMS মিললেই অটো-কনফার্ম হবে।',
        waitingStatus: 'পেমেন্টের অপেক্ষায়… SMS মিললেই অটো-কনফার্ম হবে।',
        expiresInLabel: 'বাকি সময়',
        confirmingStatus: 'পেমেন্ট কনফার্ম হয়েছে! ডেলিভারি প্রস্তুত হচ্ছে…',
        expiredNote: 'সময় শেষ হয়ে গেছে',
        failedNote: 'পেমেন্ট ব্যর্থ হয়েছে',
        payAgainButton: 'আবার পেমেন্ট করুন',
        creatingNewSession: 'নতুন সেশন তৈরি হচ্ছে…',
        pollTroubleNote: 'সংযোগে সমস্যা — আবার চেষ্টা চলছে…',
        openHostedLink: 'পেমেন্ট পেজে খুলুন',
        orderRefLabel: 'অর্ডার আইডি',
      },
    },
    orderSuccess: {
      paidTitle: 'পেমেন্ট সফল হয়েছে!',
      pendingTitle: 'পেমেন্ট এখনো কনফার্ম হয়নি',
      pendingSubtitle: 'পেমেন্ট করে থাকলে একটু অপেক্ষা করো — অটো-কনফার্ম হয়ে যাবে।',
      backToCheckout: 'চেকআউটে ফিরে যাও',
      failedTitle: 'পেমেন্ট ব্যর্থ হয়েছে',
      failedSubtitle: 'তোমার পেমেন্টটি সম্পন্ন হয়নি — চাইলে আবার চেষ্টা করতে পারো।',
      payAgain: 'আবার পেমেন্ট করুন',
      notFoundTitle: 'অর্ডারটি পাওয়া যায়নি',
      notFoundSubtitle: 'এই অর্ডার আইডিটি সঠিক নয় বা কোনো অর্ডার পাওয়া যায়নি।',
      orderDetailsTitle: 'অর্ডার বিবরণ',
      productLabel: 'প্রোডাক্ট',
      orderIdLabel: 'অর্ডার আইডি',
      amountPaidLabel: 'পরিশোধিত পরিমাণ',
      methodLabel: 'পেমেন্ট মেথড',
      trxIdLabel: 'TrxID',
      dateLabel: 'তারিখ',
      copyButton: 'কপি',
      copiedToast: 'কপি হয়েছে',
      deliveryTitle: 'তোমার ডেলিভারি',
      downloadButton: 'এখনই ডাউনলোড করুন',
      downloadSaveNote: "এই লিংকটা সেভ করে রাখো — পরে 'আমার ক্রয়' পেজ থেকেও আবার পাবে।",
      licenseKeyLabel: 'তোমার লাইসেন্স কী',
      accountActivatedLabel: 'অ্যাকাউন্ট স্ট্যাটাস',
      processingNote:
        "তোমার পেমেন্ট পাওয়া গেছে! ডেলিভারি প্রসেসিং চলছে — সম্পন্ন হলেই এই পেজে আর 'আমার ক্রয়' পেজে দেখতে পারবে, WhatsApp-এও জানানো হবে।",
      viewMyPurchases: 'আমার ক্রয় দেখুন',
      moreProducts: 'আরও প্রোডাক্ট',
    },
  },
  en: {
    nav: {
      home: 'Home',
      services: 'Services',
      portfolio: 'Portfolio',
      store: 'Store',
      about: 'About',
      contact: 'Contact',
      whatsapp: 'WhatsApp',
      openMenu: 'Open navigation menu',
      closeMenu: 'Close navigation menu',
      languageSwitcherLabel: 'Switch language',
    },
    hero: {
      primaryCta: 'View Products',
      secondaryCta: 'See My Work',
      chipAiProducts: 'AI Products',
      chipAutoDelivery: 'Auto Delivery',
      photoAlt: 'Sadik — AI Tools & Web App Builder portrait',
      scrollDown: 'Scroll down',
    },
    services: {
      eyebrow: 'My Services',
      title: 'What I Build for You',
      subtitle: 'From idea to live product — design, development and automation together.',
      examplePrefix: 'Example:',
      items: [
        {
          id: 'webApp',
          title: 'Web App Development',
          description:
            'Fast, mobile-friendly web apps for business — dashboards, tools and custom systems.',
          bullets: ['Mobile-first design', 'Fast loading', 'Easy admin panel'],
        },
        {
          id: 'aiAgent',
          title: 'AI Agent & Chatbot',
          description: 'Customer answers, order taking and support — a 24/7 auto AI agent.',
          bullets: ['Trained on your business data', 'Can take orders', 'Human hand-over'],
        },
        {
          id: 'ecommerce',
          title: 'E-commerce Solutions',
          description:
            'A complete online store with orders, stock, staff and reports — like KenaX BD.',
          bullets: ['Order & stock management', 'Staff permissions', 'Sales reports'],
        },
        {
          id: 'paymentAutomation',
          title: 'Payment Automation',
          description:
            'Auto-verified bKash/Nagad payments and auto-delivery — systems like PayVerify BD.',
          bullets: ['SMS auto-verification', 'Auto delivery', 'Webhook notifications'],
        },
      ],
    },
    portfolio: {
      eyebrow: 'Portfolio',
      title: "Projects I've Built",
      subtitle: 'Every project solves a real problem — open the live link and see for yourself.',
      statusLive: 'Live',
      statusComingSoon: 'Coming Soon',
      statusAndroid: 'Android App',
      detailsButton: 'Details',
      viewLive: 'View Live ↗',
      backToAll: '← All Projects',
      whatsInside: "What's Inside",
      techUsed: 'Tech Used',
      viewLiveProject: 'View Live Project',
      comingSoonNote: 'This project launches soon',
      androidAppNote: 'This is an Android app',
      seeInStore: 'See in Store',
      galleryTitle: 'Gallery',
      resultsTitle: 'Results',
      relatedTitle: 'More Projects',
      detailCtaTitle: 'Want to build something like this?',
      detailCtaButton: 'Chat on WhatsApp',
      notFoundTitle: 'Project not found',
      notFoundSubtitle: 'The project you are looking for is unavailable or no longer listed.',
      backToPortfolio: 'Back to Portfolio',
    },
    about: {
      eyebrow: 'About Me',
      photoAlt: 'Sadik — black shirt studio portrait',
      builtProjectsLabel: 'Built projects:',
      checks: [
        'Idea to live — handled end to end',
        'Support in Bangla and English',
        'Support and updates after launch',
      ],
      cta: 'Get in Touch',
    },
    process: {
      eyebrow: 'How I Work',
      title: 'My Process',
      subtitle: 'Four clear steps — no guesswork, you get an update at every step.',
      steps: [
        {
          number: '1',
          title: 'Listen',
          description: 'I understand your problem and what you actually need.',
        },
        {
          number: '2',
          title: 'Plan',
          description: 'A clear design & feature plan — a few days to 1–2 weeks, depending on the project.',
        },
        {
          number: '3',
          title: 'Build',
          description: 'I build step by step, and you can watch progress.',
        },
        {
          number: '4',
          title: 'Support',
          description: 'After launch: support, fixes and updates continue.',
        },
      ],
    },
    faq: {
      eyebrow: 'FAQ',
      title: 'Common Questions',
      items: [
        {
          id: 'timeline',
          question: 'How long does a web app take?',
          answer:
            'It depends on size — a small tool takes days, a larger system a few weeks. You get a clear timeline with the plan.',
        },
        {
          id: 'pricing',
          question: 'How is the price decided?',
          answer:
            'By features and complexity. Store products have fixed prices; custom work gets a quote with the plan — no hidden costs later.',
        },
        {
          id: 'payment',
          question: 'How do I pay?',
          answer:
            'Through PayVerify with bKash / Nagad — payment verifies automatically, no screenshots needed.',
        },
        {
          id: 'delivery',
          question: 'How do I receive a product after buying?',
          answer:
            "Digital products are auto-delivered — download / license / account arrives right after a successful payment. Manual items show a 'processing' state and are delivered quickly.",
        },
        {
          id: 'support',
          question: 'Do I get support after launch?',
          answer:
            'Yes — for bug fixes and usage help you can reach me directly on WhatsApp.',
        },
        {
          id: 'privacy',
          question: 'Will my idea stay private?',
          answer: 'Yes. Your idea, data and account details are never shared with anyone.',
        },
      ],
    },
    workedWith: {
      eyebrow: 'Clients & Platforms',
      title: "Brands & Teams We've Worked With",
      subtitle: 'Real web apps, AI agents, and automated systems shipped for fintech, e-commerce, garments, and growing businesses.',
    },
    testimonials: {
      eyebrow: 'Client Feedback',
      title: 'What Clients Say About Us',
      subtitle: 'Real experiences from founders and teams using our custom builds and digital products.',
      writeReviewCta: 'Write a Review',
      modalTitle: 'Write Your Review',
      closeLabel: 'Close',
      nameLabel: 'Your Name',
      namePlaceholder: 'e.g. Rakibul Islam',
      productLabel: 'Select Product',
      productPlaceholder: 'Choose a product',
      generalProductOption: 'XADIK — General Service / Product',
      ratingLabel: 'Your Rating',
      starAriaLabel: 'star rating',
      textLabel: 'Your Review',
      textPlaceholder: 'Share your experience using the product or service…',
      submitButton: 'Submit Review',
      submittingButton: 'Submitting…',
      successToast: 'Thanks! Your review will appear after a quick check.',
      submitError: "Couldn't submit your review — please try again shortly.",
      errors: {
        nameRequired: 'Please enter your name.',
        productRequired: 'Please select a product.',
        ratingRequired: 'Please select a star rating.',
        textRequired: 'Please write your review.',
        textMinLength: 'Review must be at least 10 characters.',
      },
    },
    contact: {
      ctaBandTitle: "Have an idea? Let's build it.",
      ctaBandButton: 'Message on WhatsApp',
      eyebrow: 'Contact',
      title: 'Get in Touch',
      subtitle: 'Fill in the form, or reach me directly by phone / WhatsApp.',
      infoPhoneLabel: 'Phone',
      infoWhatsappLabel: 'WhatsApp',
      infoEmailLabel: 'Email',
      form: {
        nameLabel: 'Your Name',
        namePlaceholder: 'e.g. Tariq Hasan',
        phoneLabel: 'Mobile Number',
        phonePlaceholder: '01XXXXXXXXX',
        messageLabel: 'Message',
        messagePlaceholder: 'Tell me briefly about your project or idea…',
        submitButton: 'Send Message',
        sendingButton: 'Sending…',
        successMessage: "Message sent! I'll get back to you soon.",
        errorSubmit: "Couldn't send — please try again shortly, or message on WhatsApp.",
        errors: {
          nameRequired: 'Please enter your name.',
          phoneRequired: 'Please enter your mobile number.',
          phoneInvalid: 'Enter a valid BD mobile number (01XXXXXXXXX or +8801XXXXXXXXX).',
          messageRequired: 'Please write your message.',
          messageMinLength: 'Message must be at least 10 characters.',
        },
      },
    },
    footer: {
      quickLinks: 'Navigation',
      solutionsTitle: 'Products & Solutions',
      legalTitle: 'Legal & Info',
      contact: 'Contact',
      reviewsLink: 'Client Reviews',
      locationNote: 'Bangladesh · Serving Clients Remotely',
      whatsappCta: 'Chat on WhatsApp',
      allRightsReserved: 'All rights reserved.',
      payWithPayVerify: 'Auto-Verified by PayVerify',
      privacy: 'Privacy Policy',
      terms: 'Terms & Conditions',
      closeModal: 'Close',
    },
    checkout: {
      pageTitle: 'Checkout',
      backToStore: '← Back to Store',
      notFoundTitle: 'Product not found',
      notFoundSubtitle: 'The product you are trying to buy is unavailable or no longer active.',
      priceNotSetTitle: "This product's price isn't set yet",
      priceNotSetSubtitle: 'Message on WhatsApp to ask about pricing or place an order directly.',
      whatsappMessageCta: 'Message on WhatsApp',
      summaryTitle: 'Order Summary',
      priceLabel: 'Price',
      totalLabel: 'Total',
      deliveryTypeLabel: 'Delivery',
      deliveryDescriptions: {
        download: 'Instant download — link unlocks right after payment confirms',
        license: 'Instant license key — delivered immediately after payment confirms',
        account: 'Auto account activation — activated right after payment confirms',
        manual: 'Manual delivery — processed quickly after payment',
      },
      form: {
        sectionTitle: 'Your Details & Payment Method',
        nameLabel: 'Your Name',
        namePlaceholder: 'e.g. Tariq Hasan',
        phoneLabel: "Mobile Number (the one you'll pay with)",
        phonePlaceholder: '01XXXXXXXXX',
        emailLabel: 'Email',
        emailPlaceholder: 'you@example.com',
        methodLabel: 'Choose payment method',
        payButtonPrefix: 'Pay — ',
        preparingButton: 'Preparing…',
        submitError: "Couldn't create the order — please try again shortly.",
        errors: {
          nameRequired: 'Please enter your name.',
          phoneRequired: 'Please enter your mobile number.',
          phoneInvalid: 'Enter a valid BD mobile number (01XXXXXXXXX or +8801XXXXXXXXX).',
          emailRequired: 'Please enter your email address.',
          emailInvalid: 'Enter a valid email address.',
          methodRequired: 'Please select a payment method.',
        },
      },
      fallback: {
        title: 'Your Order Is Saved',
        messageTemplate:
          "Online payment isn't live right now. Your order ({orderId}) is saved — message on WhatsApp and we'll complete payment and delivery.",
        orderIdLabel: 'Order ID',
        copyButton: 'Copy',
        copiedToast: 'Copied',
        whatsappCta: 'Message on WhatsApp',
        whatsappPrefillTemplate:
          'Hi! I placed an order for "{productName}". Order ID: {orderId}. I would like to complete payment and delivery.',
      },
      panel: {
        titleTemplate: 'Pay with {method}',
        sendMoneyLabel: 'Send money to this number',
        copyButton: 'Copy',
        copiedToast: 'Copied',
        amountLabel: 'Amount',
        amountNote: 'Send this exact amount — a different amount can delay matching.',
        step1Template: 'Send money to the number above from your {method} app',
        step2: 'Once paid, this page auto-confirms — keep it open',
        step3: 'Optionally enter the TrxID below to match faster (not required)',
        trxPlaceholder: 'TrxID',
        trxSubmitButton: 'Submit',
        trxSubmittingButton: 'Submitting…',
        trxReceivedNote: 'TrxID received — it will confirm as soon as it matches.',
        trxErrorNote: "Couldn't submit TrxID — no worries, it will still auto-confirm via SMS.",
        waitingStatus: 'Waiting for payment… it auto-confirms when the SMS matches.',
        expiresInLabel: 'Expires in',
        confirmingStatus: 'Payment confirmed! Preparing your delivery…',
        expiredNote: 'This session has expired',
        failedNote: 'The payment failed',
        payAgainButton: 'Pay Again',
        creatingNewSession: 'Creating new session…',
        pollTroubleNote: 'Connection trouble — still retrying…',
        openHostedLink: 'Open the payment page',
        orderRefLabel: 'Order ID',
      },
    },
    orderSuccess: {
      paidTitle: 'Payment Successful!',
      pendingTitle: 'Payment Not Confirmed Yet',
      pendingSubtitle: 'If you have paid, please wait a moment — it will auto-confirm.',
      backToCheckout: 'Back to Checkout',
      failedTitle: 'The payment failed',
      failedSubtitle: 'Your payment could not be completed — you can try again anytime.',
      payAgain: 'Pay Again',
      notFoundTitle: 'Order not found',
      notFoundSubtitle: 'We could not find an order matching this ID.',
      orderDetailsTitle: 'Order Details',
      productLabel: 'Product',
      orderIdLabel: 'Order ID',
      amountPaidLabel: 'Amount Paid',
      methodLabel: 'Payment Method',
      trxIdLabel: 'TrxID',
      dateLabel: 'Date',
      copyButton: 'Copy',
      copiedToast: 'Copied',
      deliveryTitle: 'Your Delivery',
      downloadButton: 'Download Now',
      downloadSaveNote: 'Save this link — you can get it again anytime from My Purchases.',
      licenseKeyLabel: 'Your License Key',
      accountActivatedLabel: 'Account Status',
      processingNote:
        "Your payment is received! Delivery is processing — once done it will appear here and in My Purchases, and you'll be notified on WhatsApp.",
      viewMyPurchases: 'View My Purchases',
      moreProducts: 'More Products',
    },
  },
};

export interface NavItemConfig {
  id: 'home' | 'services' | 'portfolio' | 'store' | 'about' | 'contact';
  href: string;
}

export const NAV_ITEMS: NavItemConfig[] = [
  { id: 'home', href: '#home' },
  { id: 'services', href: '#services' },
  { id: 'portfolio', href: '#portfolio' },
  { id: 'store', href: '#store' },
  { id: 'about', href: '#about' },
  { id: 'contact', href: '#contact' },
];
