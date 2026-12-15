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
    blog: string;
    wishlist: string;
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
    chipDirectSupport: string;
    photoAlt: string;
    scrollDown: string;
  };
  services: {
    eyebrow: string;
    title: string;
    subtitle: string;
    examplePrefix: string;
    packagesEyebrow: string;
    packagesTitle: string;
    packagesSubtitle: string;
    popularBadge: string;
    startingFromTemplate: string;
    byDiscussion: string;
    defaultPackageCta: string;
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
    wantSimilarCta: string;
    clientLabel: string;
    timelineLabel: string;
    roleLabel: string;
    storyEyebrow: string;
    problemTitle: string;
    solutionTitle: string;
    resultTitle: string;
    metricsTitle: string;
    tapToEnlarge: string;
    lightboxClose: string;
    lightboxPrev: string;
    lightboxNext: string;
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
    manualPaymentAnswer: string;
    manualDeliveryAnswer: string;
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
    myPurchasesLink: string;
    locationNote: string;
    whatsappCta: string;
    allRightsReserved: string;
    payWithPayVerify: string;
    directWhatsappSupport: string;
    privacy: string;
    terms: string;
    refundPolicy: string;
    blogLink: string;
    sitemapLink: string;
    closeModal: string;
  };
  store: {
    eyebrow: string;
    title: string;
    subtitle: string;
    viewAllButton: string;
    pageTitle: string;
    pageSubtitle: string;
    searchPlaceholder: string;
    categoryAll: string;
    categoryOwn: string;
    categorySubscription: string;
    sortLabel: string;
    sortPopular: string;
    sortPriceAsc: string;
    sortPriceDesc: string;
    sortNewest: string;
    resultsCountTemplate: string;
    myPurchasesLink: string;
    priceComingSoon: string;
    messageForPrice: string;
    whatsappPricePrefillTemplate: string;
    buyButton: string;
    salesSuffix: string;
    discountOffSuffix: string;
    emptyTitle: string;
    emptySubtitle: string;
    resetFilters: string;
    deliveryBadges: {
      download: string;
      license: string;
      account: string;
      manual: string;
    };
    digitalAccessBadge: string;
  };
  productDetail: {
    breadcrumbStore: string;
    notFoundTitle: string;
    notFoundSubtitle: string;
    backToStore: string;
    featuresTitle: string;
    descriptionTitle: string;
    deliveryBoxTitle: string;
    deliveryNotes: {
      download: string;
      license: string;
      account: string;
      manual: string;
      directManual: string;
      inquiryPending: string;
    };
    buyNowButton: string;
    trustPayVerify: string;
    trustDirectOrder: string;
    trustPriceComingSoon: string;
    trustAutoDelivery: string;
    trustManualDelivery: string;
    trustWhatsappSupport: string;
    specs: {
      title: string;
      planName: string;
      duration: string;
      accountType: string;
      deliveryMethod: string;
      warranty: string;
    };
    relatedTitle: string;
  };
  myPurchases: {
    eyebrow: string;
    title: string;
    subtitle: string;
    phoneLabel: string;
    phonePlaceholder: string;
    orderIdLabel: string;
    orderIdPlaceholder: string;
    submitButton: string;
    searchingButton: string;
    notFoundError: string;
    resultTitle: string;
    productLabel: string;
    dateLabel: string;
    amountLabel: string;
    statusLabel: string;
    statusLabels: {
      pending: string;
      paid: string;
      delivered: string;
      failed: string;
    };
    deliveryLabel: string;
    copyButton: string;
    copiedToast: string;
    downloadButton: string;
    processingNote: string;
    pendingNote: string;
    failedNote: string;
    backToStore: string;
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
    discountLabel: string;
    totalLabel: string;
    coupon: {
      label: string;
      placeholder: string;
      applyButton: string;
      applyingButton: string;
      removeAria: string;
      errors: {
        invalid: string;
        expired: string;
        minAmountTemplate: string;
        exhausted: string;
        selfReferral: string;
      };
    };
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
  blog: {
    eyebrow: string;
    title: string;
    subtitle: string;
    categoryAll: string;
    categoryCaseStudy: string;
    categoryGuide: string;
    categoryNews: string;
    featuredLabel: string;
    readArticle: string;
    backToBlog: string;
    relatedProjectTitle: string;
    viewProjectButton: string;
    readMoreTitle: string;
    readingTimeTemplate: string;
    shareFacebook: string;
    shareWhatsapp: string;
    copyLink: string;
    linkCopied: string;
    authorLabel: string;
    emptyTitle: string;
    emptySubtitle: string;
    emptyCategoryNote: string;
    notFoundTitle: string;
    notFoundSubtitle: string;
  };
  wishlist: {
    eyebrow: string;
    title: string;
    subtitle: string;
    addAria: string;
    removeAria: string;
    removeButton: string;
    unavailableLabel: string;
    unavailableNote: string;
    emptyTitle: string;
    emptySubtitle: string;
    browseStore: string;
    recentlyViewedTitle: string;
  };
  productQa: {
    title: string;
    subtitle: string;
    emptyNote: string;
    answerBadge: string;
    formTitle: string;
    nameLabel: string;
    namePlaceholder: string;
    phoneLabel: string;
    phonePlaceholder: string;
    phonePrivateHint: string;
    questionLabel: string;
    questionPlaceholder: string;
    submitButton: string;
    submittingButton: string;
    successToast: string;
    errorGeneric: string;
    errors: {
      nameRequired: string;
      questionRequired: string;
    };
  };
  referral: {
    title: string;
    subtitle: string;
    codeLabel: string;
    copyButton: string;
    copiedToast: string;
    shareWhatsapp: string;
  };
  sitemap: {
    eyebrow: string;
    title: string;
    subtitle: string;
    mainPagesTitle: string;
    productsTitle: string;
    projectsTitle: string;
    blogTitle: string;
    emptyBlog: string;
  };
  notFound: {
    eyebrow: string;
    title: string;
    subtitle: string;
    checkoutMissingTitle: string;
    checkoutMissingSubtitle: string;
    homeButton: string;
    storeButton: string;
  };
  adminAuth: {
    loginTitle: string;
    loginSubtitle: string;
    checkingAccount: string;
    emailLabel: string;
    emailPlaceholder: string;
    passwordLabel: string;
    passwordPlaceholder: string;
    showPasswordAria: string;
    hidePasswordAria: string;
    loginButton: string;
    loggingInButton: string;
    dividerOr: string;
    googleButton: string;
    googleLoadingButton: string;
    forgotPasswordLink: string;
    forgotPasswordTitle: string;
    forgotPasswordSubtitle: string;
    sendResetButton: string;
    sendingResetButton: string;
    resetNeutralSuccess: string;
    backToLogin: string;
    backToSite: string;
    deniedTitle: string;
    logoutButton: string;
    verifyEmailTitle: string;
    verifyEmailSubtitle: string;
    sendVerifyEmailButton: string;
    verifyEmailSent: string;
    recheckVerifyButton: string;
    linkGoogleTitle: string;
    linkGoogleSubtitle: string;
    linkGoogleSubmit: string;
    linkGoogleSubmitting: string;
    mfaTitle: string;
    mfaSubtitle: string;
    mfaCodeLabel: string;
    mfaCodePlaceholder: string;
    mfaVerifyButton: string;
    mfaVerifyingButton: string;
    errors: {
      emailRequired: string;
      emailInvalid: string;
      passwordRequired: string;
      wrongCredential: string;
      tooManyRequests: string;
      networkError: string;
      emailProviderDisabled: string;
      popupClosed: string;
      popupBlocked: string;
      genericLoginFailed: string;
      mfaInvalidCode: string;
      mfaCodeRequired: string;
      linkFailed: string;
      genericResetFailed: string;
      emailNotVerifiedYet: string;
    };
    securityCard: {
      title: string;
      subtitle: string;
      accountLabel: string;
      googleLabel: string;
      passwordLabel: string;
      connectedBadge: string;
      notConnectedBadge: string;
      passwordSetBadge: string;
      passwordNotSetBadge: string;
      setPasswordButton: string;
      changePasswordButton: string;
      linkGoogleButton: string;
      linkingGoogleButton: string;
      emailProviderDisabledNote: string;
      sessionReauthNotice: string;
      tfaTitle: string;
      tfaSubtitle: string;
      tfaOnBadge: string;
      tfaOffBadge: string;
      tfaEnableButton: string;
      tfaDisableButton: string;
      tfaUnavailableNote: string;
      tfaCheckingNote: string;
      passwordModalSetTitle: string;
      passwordModalChangeTitle: string;
      newPasswordLabel: string;
      confirmPasswordLabel: string;
      minLengthHint: string;
      strengthWeak: string;
      strengthMedium: string;
      strengthStrong: string;
      passwordsMismatch: string;
      passwordTooShort: string;
      savePasswordButton: string;
      savingPasswordButton: string;
      passwordSavedToast: string;
      passwordChangedToast: string;
      googleLinkedToast: string;
      reauthTitle: string;
      reauthSubtitle: string;
      reauthGoogleButton: string;
      reauthCurrentPasswordLabel: string;
      reauthCurrentPasswordButton: string;
      reauthCancelButton: string;
      tfaSetupTitle: string;
      tfaSetupSubtitle: string;
      tfaSecretLabel: string;
      tfaScanHint: string;
      tfaConfirmLabel: string;
      tfaActivateButton: string;
      tfaActivatingButton: string;
      tfaActivatedToast: string;
      tfaDisableTitle: string;
      tfaDisableSubtitle: string;
      tfaDisableConfirmButton: string;
      tfaDisablingButton: string;
      tfaDisabledToast: string;
      copySecretButton: string;
      secretCopiedToast: string;
    };
  };
  whatsappFloat: {
    tooltip: string;
    ariaLabel: string;
    prefillMessage: string;
  };
  howToBuy: {
    eyebrow: string;
    title: string;
    step1Title: string;
    step1Desc: string;
    step2TitlePayVerify: string;
    step2DescPayVerify: string;
    step2TitleWhatsapp: string;
    step2DescWhatsapp: string;
    step3Title: string;
    step3DescPayVerify: string;
    step3DescManual: string;
  };
  demoBooking: {
    ctaButton: string;
    productCtaButton: string;
    eyebrow: string;
    title: string;
    subtitle: string;
    closeLabel: string;
    nameLabel: string;
    namePlaceholder: string;
    phoneLabel: string;
    phonePlaceholder: string;
    productLabel: string;
    customProjectOption: string;
    timeLabel: string;
    timeSlots: {
      morning: string;
      noon: string;
      afternoon: string;
      night: string;
    };
    messageLabel: string;
    messagePlaceholder: string;
    submitButton: string;
    submittingButton: string;
    submitError: string;
    successTitle: string;
    successBody: string;
    whatsappFallbackCta: string;
    whatsappPrefillTemplate: string;
    doneButton: string;
    errors: {
      nameRequired: string;
      phoneRequired: string;
      phoneInvalid: string;
      productRequired: string;
      timeRequired: string;
    };
  };
  productReviews: {
    eyebrow: string;
    title: string;
    reviewsCountTemplate: string;
  };
  pwaInstall: {
    title: string;
    subtitle: string;
    installButton: string;
    iosHowToButton: string;
    dismissAria: string;
    iosModalTitle: string;
    iosStep1: string;
    iosStep2: string;
    iosDoneButton: string;
  };
}

export const translations: Record<Language, TranslationDictionary> = {
  bn: {
    nav: {
      home: 'হোম',
      services: 'সার্ভিস',
      portfolio: 'পোর্টফোলিও',
      store: 'স্টোর',
      blog: 'ব্লগ',
      wishlist: 'পছন্দের তালিকা',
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
      chipDirectSupport: 'সরাসরি সাপোর্ট',
      photoAlt: 'Sadik — AI Tools & Web App Builder পোর্ট্রেট',
      scrollDown: 'নিচে স্ক্রল করুন',
    },
    services: {
      eyebrow: 'আমার সার্ভিস',
      title: 'আমি যা বানিয়ে দিই',
      subtitle: 'আইডিয়া থেকে লাইভ প্রোডাক্ট — ডিজাইন, ডেভেলপমেন্ট আর অটোমেশন একসাথে।',
      examplePrefix: 'উদাহরণ:',
      packagesEyebrow: 'সার্ভিস প্যাকেজ',
      packagesTitle: 'স্বচ্ছ প্যাকেজ ও শুরুর মূল্য',
      packagesSubtitle: 'প্রজেক্টের ধরন অনুযায়ী পরিষ্কার ধারণা — চূড়ান্ত বাজেট আলোচনার মাধ্যমে ঠিক হয়।',
      popularBadge: 'সবচেয়ে জনপ্রিয়',
      startingFromTemplate: 'শুরু {price} থেকে',
      byDiscussion: 'আলোচনা সাপেক্ষে',
      defaultPackageCta: 'প্যাকেজটি নিয়ে কথা বলুন',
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
      galleryTitle: 'স্ক্রিনশট গ্যালারি',
      resultsTitle: 'ফলাফল',
      relatedTitle: 'আরও প্রজেক্ট',
      detailCtaTitle: 'এরকম কিছু বানাতে চান?',
      detailCtaButton: 'WhatsApp-এ কথা বলুন',
      wantSimilarCta: 'এরকম প্রজেক্ট চাই',
      clientLabel: 'ক্লায়েন্ট / ইন্ডাস্ট্রি',
      timelineLabel: 'সময়কাল',
      roleLabel: 'আমার ভূমিকা',
      storyEyebrow: 'কেস স্টাডি',
      problemTitle: 'সমস্যা',
      solutionTitle: 'সমাধান',
      resultTitle: 'ফলাফল',
      metricsTitle: 'মূল ফলাফল ও পরিসংখ্যান',
      tapToEnlarge: 'বড় করে দেখতে ক্লিক করুন',
      lightboxClose: 'বন্ধ করুন',
      lightboxPrev: 'আগের ছবি',
      lightboxNext: 'পরের ছবি',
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
      manualPaymentAnswer:
        'অর্ডার সাবমিট করার পর প্রদর্শিত অর্ডার আইডি নিয়ে সরাসরি WhatsApp-এ যোগাযোগ করলে bKash / Nagad পেমেন্ট সম্পূর্ণ করা হয়।',
      manualDeliveryAnswer:
        'অর্ডার ও পেমেন্ট কনফার্ম হওয়ার পর প্রতিটি প্রোডাক্ট ও সাবস্ক্রিপশন সরাসরি ম্যানুয়াল প্রসেসিংয়ের মাধ্যমে দ্রুত ডেলিভারি করা হয় এবং WhatsApp-এ জানিয়ে দেওয়া হয়।',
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
      myPurchasesLink: 'আমার ক্রয়',
      locationNote: 'বাংলাদেশ · সারা দেশে রিমোট সার্ভিস',
      whatsappCta: 'WhatsApp-এ কথা বলুন',
      allRightsReserved: 'সর্বস্বত্ব সংরক্ষিত।',
      payWithPayVerify: 'PayVerify অটো-পেমেন্ট সমর্থিত',
      directWhatsappSupport: 'WhatsApp-এ সরাসরি অর্ডার ও সাপোর্ট',
      privacy: 'প্রাইভেসি পলিসি',
      terms: 'শর্তাবলি (Terms)',
      refundPolicy: 'রিফান্ড ও রিপ্লেসমেন্ট পলিসি',
      blogLink: 'ব্লগ ও কেস স্টাডি',
      sitemapLink: 'সাইটম্যাপ',
      closeModal: 'বন্ধ করুন',
    },
    store: {
      eyebrow: 'স্টোর',
      title: 'ডিজিটাল প্রোডাক্ট স্টোর',
      subtitle: 'নিজস্ব তৈরি সফটওয়্যার, AI টুলস এবং প্রিমিয়াম সাবস্ক্রিপশন — এক জায়গায়।',
      viewAllButton: 'সব প্রোডাক্ট দেখুন',
      pageTitle: 'ডিজিটাল প্রোডাক্ট স্টোর',
      pageSubtitle: 'আমার নিজস্ব তৈরি ডিজিটাল প্রোডাক্ট এবং জনপ্রিয় AI ও ক্রিয়েটিভ সাবস্ক্রিপশন।',
      searchPlaceholder: 'প্রোডাক্ট খুঁজুন (যেমন: PayVerify, Gemini, CapCut)…',
      categoryAll: 'সব',
      categoryOwn: 'আমার প্রোডাক্ট',
      categorySubscription: 'AI ও টুলস সাবস্ক্রিপশন',
      sortLabel: 'সাজান',
      sortPopular: 'জনপ্রিয়',
      sortPriceAsc: 'দাম কম→বেশি',
      sortPriceDesc: 'দাম বেশি→কম',
      sortNewest: 'নতুন আগে',
      resultsCountTemplate: '{count}টি প্রোডাক্ট পাওয়া গেছে',
      myPurchasesLink: 'আমার ক্রয়',
      priceComingSoon: 'দাম শীঘ্রই আসছে',
      messageForPrice: 'দাম জানতে মেসেজ করুন',
      whatsappPricePrefillTemplate:
        'আসসালামু আলাইকুম! আমি "{productName}" প্রোডাক্টটির দাম ও বিস্তারিত জানতে চাই।',
      buyButton: 'এখনই কিনুন',
      salesSuffix: 'বিক্রি',
      discountOffSuffix: '% ছাড়',
      emptyTitle: 'কোনো প্রোডাক্ট পাওয়া যায়নি',
      emptySubtitle: 'অন্য কোনো শব্দ দিয়ে খুঁজে দেখো অথবা ফিল্টার রিসেট করো।',
      resetFilters: 'ফিল্টার রিসেট করো',
      deliveryBadges: {
        download: 'অটো ডাউনলোড',
        license: 'অটো লাইসেন্স',
        account: 'অটো অ্যাকাউন্ট',
        manual: 'ম্যানুয়াল প্রসেসিং',
      },
      digitalAccessBadge: 'ডিজিটাল অ্যাক্সেস',
    },
    productDetail: {
      breadcrumbStore: 'স্টোর',
      notFoundTitle: 'প্রোডাক্টটি পাওয়া যায়নি',
      notFoundSubtitle: 'তুমি যে প্রোডাক্টটি খুঁজছো তা এখন স্টোরে উপলব্ধ নয়।',
      backToStore: 'স্টোরে ফিরে যাও',
      featuresTitle: 'যা থাকছে এই প্রোডাক্টে',
      descriptionTitle: 'বিস্তারিত',
      deliveryBoxTitle: 'ডেলিভারি তথ্য',
      deliveryNotes: {
        download: 'তাৎক্ষণিক অটো ডেলিভারি — পেমেন্ট কনফার্ম হলেই ডাউনলোড লিংক সাথে সাথে আনলক হবে।',
        license: 'তাৎক্ষণিক অটো ডেলিভারি — পেমেন্ট কনফার্ম হলেই ইউনিক লাইসেন্স কী সাথে সাথে পাবে।',
        account: 'তাৎক্ষণিক অটো ডেলিভারি — পেমেন্ট কনফার্ম হলেই অ্যাকাউন্ট অ্যাক্টিভেশন সম্পন্ন হবে।',
        manual: 'পেমেন্ট কনফার্মের পর অর্ডারটি প্রসেসিং অবস্থায় থাকবে এবং দ্রুত ম্যানুয়ালি ডেলিভারি সম্পন্ন করে জানানো হবে।',
        directManual: 'অর্ডার কনফার্মের পর সরাসরি আপনার ইমেইল বা WhatsApp-এ ডেলিভারি পৌঁছে দেওয়া হবে।',
        inquiryPending: 'দাম ও বিস্তারিত জানতে WhatsApp-এ মেসেজ করুন — অর্ডার কনফার্মের পর সরাসরি ডেলিভারি ও সেটআপ সাপোর্ট পাবেন।',
      },
      buyNowButton: 'এখনই কিনুন',
      trustPayVerify: 'PayVerify নিরাপদ পেমেন্ট',
      trustDirectOrder: 'সরাসরি WhatsApp অর্ডার',
      trustPriceComingSoon: 'দাম জানতে WhatsApp-এ মেসেজ',
      trustAutoDelivery: 'অটো ডেলিভারি সিস্টেম',
      trustManualDelivery: 'দ্রুত ম্যানুয়াল ডেলিভারি',
      trustWhatsappSupport: 'সরাসরি WhatsApp সাপোর্ট',
      specs: {
        title: 'সাবস্ক্রিপশন ও ডেলিভারি বিবরণ',
        planName: 'প্ল্যান',
        duration: 'মেয়াদ',
        accountType: 'অ্যাকাউন্টের ধরন',
        deliveryMethod: 'ডেলিভারি পদ্ধতি',
        warranty: 'ওয়ারেন্টি ও সাপোর্ট',
      },
      relatedTitle: 'একই ক্যাটাগরির আরও প্রোডাক্ট',
    },
    myPurchases: {
      eyebrow: 'অর্ডার ট্র্যাকিং',
      title: 'আমার ক্রয়',
      subtitle: 'অর্ডারের সময় দেওয়া মোবাইল নম্বর এবং অর্ডার আইডি দিয়ে তোমার ডেলিভারি ও স্ট্যাটাস দেখো।',
      phoneLabel: 'মোবাইল নম্বর',
      phonePlaceholder: '01XXXXXXXXX',
      orderIdLabel: 'অর্ডার আইডি',
      orderIdPlaceholder: 'XD-123456',
      submitButton: 'অর্ডার খুঁজুন',
      searchingButton: 'খোঁজা হচ্ছে…',
      notFoundError: 'এই মোবাইল নম্বর ও অর্ডার আইডির সাথে মিলে এমন কোনো অর্ডার পাওয়া যায়নি। তথ্য যাচাই করে আবার চেষ্টা করো।',
      resultTitle: 'তোমার অর্ডার তথ্য',
      productLabel: 'প্রোডাক্ট',
      dateLabel: 'তারিখ',
      amountLabel: 'পরিমাণ',
      statusLabel: 'স্ট্যাটাস',
      statusLabels: {
        pending: 'পেমেন্ট অপেক্ষমান',
        paid: 'পেমেন্ট সম্পন্ন (প্রসেসিং)',
        delivered: 'ডেলিভারি সম্পন্ন',
        failed: 'পেমেন্ট ব্যর্থ',
      },
      deliveryLabel: 'ডেলিভারি তথ্য',
      copyButton: 'কপি',
      copiedToast: 'কপি হয়েছে',
      downloadButton: 'ডাউনলোড করুন',
      processingNote:
        'তোমার পেমেন্ট কনফার্ম হয়েছে! ডেলিভারি প্রসেসিং চলছে — সম্পন্ন হলেই এখানে দেখতে পারবে এবং WhatsApp-এ জানানো হবে।',
      pendingNote: 'এই অর্ডারের পেমেন্ট এখনো কনফার্ম হয়নি।',
      failedNote: 'এই অর্ডারের পেমেন্ট সম্পন্ন হয়নি। চাইলে স্টোর থেকে নতুন করে অর্ডার করতে পারো।',
      backToStore: 'স্টোরে ফিরে যাও',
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
      discountLabel: 'কুপন ছাড়',
      totalLabel: 'মোট',
      coupon: {
        label: 'কুপন কোড (ঐচ্ছিক)',
        placeholder: 'কুপন কোড লিখুন',
        applyButton: 'প্রয়োগ করুন',
        applyingButton: 'যাচাই…',
        removeAria: 'কুপন সরান',
        errors: {
          invalid: 'ভুল কোড',
          expired: 'মেয়াদ শেষ',
          minAmountTemplate: 'ন্যূনতম ৳{n} অর্ডারে প্রযোজ্য',
          exhausted: 'ব্যবহার শেষ',
          selfReferral: 'নিজের রেফারেল কোড নিজে ব্যবহার করা যাবে না',
        },
      },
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
    blog: {
      eyebrow: 'ব্লগ ও কেস স্টাডি',
      title: 'লেখা ও কেস স্টাডি',
      subtitle: 'বাস্তব প্রজেক্টের গল্প, টেকনিক্যাল গাইড এবং নতুন আপডেট — সরাসরি অভিজ্ঞতা থেকে।',
      categoryAll: 'সব',
      categoryCaseStudy: 'কেস স্টাডি',
      categoryGuide: 'গাইড',
      categoryNews: 'খবর',
      featuredLabel: 'বিশেষ লেখা',
      readArticle: 'পড়ুন',
      backToBlog: '← সব লেখা',
      relatedProjectTitle: 'সম্পর্কিত প্রজেক্ট',
      viewProjectButton: 'প্রজেক্ট দেখুন',
      readMoreTitle: 'আরও পড়ুন',
      readingTimeTemplate: '~{min} মিনিট পড়া',
      shareFacebook: 'Facebook-এ শেয়ার',
      shareWhatsapp: 'WhatsApp-এ শেয়ার',
      copyLink: 'লিংক কপি',
      linkCopied: 'লিংক কপি হয়েছে',
      authorLabel: 'লেখক',
      emptyTitle: 'এখনো কোনো লেখা প্রকাশিত হয়নি',
      emptySubtitle: 'নতুন কেস স্টাডি ও গাইড প্রকাশিত হলে এখানেই দেখতে পাবে।',
      emptyCategoryNote: 'এই ক্যাটাগরিতে এখনো কোনো লেখা নেই।',
      notFoundTitle: 'লেখাটি পাওয়া যায়নি',
      notFoundSubtitle: 'তুমি যে লেখাটি খুঁজছো তা এখনো প্রকাশিত হয়নি বা সরিয়ে নেওয়া হয়েছে।',
    },
    wishlist: {
      eyebrow: 'সেভ করা প্রোডাক্ট',
      title: 'পছন্দের তালিকা',
      subtitle: 'তোমার ব্রাউজারে সেভ করা প্রোডাক্টগুলো — বর্তমান দাম ও স্ট্যাটাসসহ।',
      addAria: 'পছন্দের তালিকায় যোগ করো',
      removeAria: 'পছন্দের তালিকা থেকে সরাও',
      removeButton: 'সরাও',
      unavailableLabel: 'এখন পাওয়া যাচ্ছে না',
      unavailableNote: 'এই প্রোডাক্টটি বর্তমানে স্টোরে উপলব্ধ নয়।',
      emptyTitle: 'পছন্দের তালিকা এখনো খালি',
      emptySubtitle: 'স্টোর থেকে যেকোনো প্রোডাক্টের হার্ট আইকনে ট্যাপ করে এখানে সেভ করে রাখো।',
      browseStore: 'স্টোর দেখুন',
      recentlyViewedTitle: 'সদ্য দেখেছেন',
    },
    productQa: {
      title: 'প্রশ্ন ও উত্তর',
      subtitle: 'এই প্রোডাক্ট নিয়ে কোনো প্রশ্ন থাকলে সরাসরি জিজ্ঞাসা করো।',
      emptyNote: 'এই প্রোডাক্ট নিয়ে এখনো কোনো প্রশ্ন নেই — নিচে তোমার প্রশ্নটি করো।',
      answerBadge: 'XADIK উত্তর',
      formTitle: 'নতুন প্রশ্ন করো',
      nameLabel: 'তোমার নাম',
      namePlaceholder: 'যেমন: নাফিস আহমেদ',
      phoneLabel: 'ফোন নম্বর (ঐচ্ছিক)',
      phonePlaceholder: '01XXXXXXXXX',
      phonePrivateHint: 'নম্বরটি কখনোই পাবলিক পেজে দেখানো হবে না।',
      questionLabel: 'তোমার প্রশ্ন',
      questionPlaceholder: 'প্রোডাক্ট, ডেলিভারি বা ব্যবহারের নিয়ম নিয়ে যা জানতে চাও লেখো…',
      submitButton: 'প্রশ্ন পাঠাও',
      submittingButton: 'পাঠানো হচ্ছে…',
      successToast: 'প্রশ্ন পাওয়া গেছে, উত্তর দিলে এখানেই দেখাবে',
      errorGeneric: 'প্রশ্ন পাঠানো যায়নি — একটু পরে আবার চেষ্টা করো।',
      errors: {
        nameRequired: 'অনুগ্রহ করে তোমার নাম লেখো।',
        questionRequired: 'অনুগ্রহ করে তোমার প্রশ্ন লেখো।',
      },
    },
    referral: {
      title: 'বন্ধুকে শেয়ার করুন — বন্ধু ৫% ছাড় পাবে',
      subtitle: 'চেকআউটে কুপন কোডের ঘরে নিচের কোডটি ব্যবহার করলেই তোমার বন্ধু ৫% ছাড় পাবে।',
      codeLabel: 'তোমার রেফারেল কোড',
      copyButton: 'কোড কপি',
      copiedToast: 'কপি হয়েছে',
      shareWhatsapp: 'WhatsApp-এ শেয়ার',
    },
    sitemap: {
      eyebrow: 'সাইটম্যাপ',
      title: 'সাইটের সব পেজ',
      subtitle: 'XADIK-এর সব পাবলিক পেজ, ডিজিটাল প্রোডাক্ট, পোর্টফোলিও প্রজেক্ট এবং প্রকাশিত লেখা এক নজরে।',
      mainPagesTitle: 'মূল পেজসমূহ',
      productsTitle: 'ডিজিটাল প্রোডাক্ট',
      projectsTitle: 'পোর্টফোলিও প্রজেক্ট',
      blogTitle: 'ব্লগ ও কেস স্টাডি',
      emptyBlog: 'এখনো কোনো প্রকাশিত লেখা নেই।',
    },
    notFound: {
      eyebrow: 'ত্রুটি ৪০৪',
      title: 'পেজটা পাওয়া যায়নি',
      subtitle: 'আপনি যে পেজটি খুঁজছেন তা সরানো হয়েছে বা লিংকটি সঠিক নয়।',
      checkoutMissingTitle: 'প্রোডাক্টটি নির্বাচন করা হয়নি',
      checkoutMissingSubtitle: 'চেকআউট করতে অনুগ্রহ করে স্টোর থেকে একটি প্রোডাক্ট বেছে নিন।',
      homeButton: 'হোমে ফিরে যান',
      storeButton: 'স্টোর দেখুন',
    },
    adminAuth: {
      loginTitle: 'অ্যাডমিন প্যানেল',
      loginSubtitle: 'শুধুমাত্র অনুমোদিত ওনার অ্যাকাউন্ট দিয়ে লগইন করুন।',
      checkingAccount: 'অ্যাকাউন্ট যাচাই করা হচ্ছে…',
      emailLabel: 'ইমেইল',
      emailPlaceholder: 'you@example.com',
      passwordLabel: 'পাসওয়ার্ড',
      passwordPlaceholder: '••••••••',
      showPasswordAria: 'পাসওয়ার্ড দেখান',
      hidePasswordAria: 'পাসওয়ার্ড লুকান',
      loginButton: 'লগইন করুন',
      loggingInButton: 'লগইন হচ্ছে…',
      dividerOr: 'অথবা',
      googleButton: 'Google দিয়ে লগইন করুন',
      googleLoadingButton: 'Google-এ যাচাই হচ্ছে…',
      forgotPasswordLink: 'পাসওয়ার্ড ভুলে গেছেন?',
      forgotPasswordTitle: 'পাসওয়ার্ড রিসেট',
      forgotPasswordSubtitle: 'আপনার অ্যাডমিন ইমেইল দিন — অ্যাকাউন্ট থাকলে রিসেট লিংক পাঠানো হবে।',
      sendResetButton: 'রিসেট লিংক পাঠান',
      sendingResetButton: 'পাঠানো হচ্ছে…',
      resetNeutralSuccess: 'ওই email-এ account থাকলে reset link পাঠানো হয়েছে',
      backToLogin: '← লগইনে ফিরুন',
      backToSite: '← সাইটে ফিরুন',
      deniedTitle: 'এই অ্যাকাউন্টের অ্যাক্সেস নেই',
      logoutButton: 'লগআউট',
      verifyEmailTitle: 'ইমেইল ভেরিফিকেশন বাকি',
      verifyEmailSubtitle:
        'নিরাপত্তার জন্য আপনার ইমেইল ভেরিফাই করা প্রয়োজন। ভেরিফিকেশন লিংক পাঠিয়ে ইনবক্স চেক করুন অথবা Google দিয়ে লগইন করুন।',
      sendVerifyEmailButton: 'ভেরিফিকেশন ইমেইল পাঠান',
      verifyEmailSent: 'ভেরিফিকেশন ইমেইল পাঠানো হয়েছে — ইনবক্স ও স্প্যাম ফোল্ডার চেক করুন।',
      recheckVerifyButton: 'ভেরিফাই হয়েছে — পুনরায় চেক করুন',
      linkGoogleTitle: 'একই অ্যাকাউন্টে Google যুক্ত করুন',
      linkGoogleSubtitle:
        'এই ইমেইলে আগে থেকে পাসওয়ার্ড অ্যাকাউন্ট আছে। পাসওয়ার্ড দিয়ে একবার যাচাই করলে Google ও পাসওয়ার্ড দুটিই একই অ্যাডমিন অ্যাকাউন্টে যুক্ত হবে।',
      linkGoogleSubmit: 'যাচাই ও Google যুক্ত করুন',
      linkGoogleSubmitting: 'যুক্ত করা হচ্ছে…',
      mfaTitle: 'টু-ফ্যাক্টর যাচাইকরণ (2FA)',
      mfaSubtitle: 'আপনার Authenticator অ্যাপ থেকে ৬ সংখ্যার কোডটি দিন।',
      mfaCodeLabel: '৬ সংখ্যার 2FA কোড',
      mfaCodePlaceholder: '000000',
      mfaVerifyButton: 'যাচাই করুন',
      mfaVerifyingButton: 'যাচাই হচ্ছে…',
      errors: {
        emailRequired: 'ইমেইল ঠিকানা লিখুন।',
        emailInvalid: 'সঠিক ইমেইল ঠিকানা লিখুন।',
        passwordRequired: 'পাসওয়ার্ড লিখুন।',
        wrongCredential: 'ইমেইল বা পাসওয়ার্ড সঠিক নয়।',
        tooManyRequests: 'অনেকবার ভুল চেষ্টা হয়েছে — কয়েক মিনিট অপেক্ষা করে আবার চেষ্টা করুন।',
        networkError: 'নেটওয়ার্ক সংযোগ সমস্যা — ইন্টারনেট চেক করে আবার চেষ্টা করুন।',
        emailProviderDisabled: 'Firebase Console-এ Email/Password ON করা বাকি',
        popupClosed: 'Google পপআপ বন্ধ করা হয়েছে — আবার চেষ্টা করুন।',
        popupBlocked: 'ব্রাউজার পপআপ ব্লক করেছে — অনুমতি দিয়ে আবার চেষ্টা করুন।',
        genericLoginFailed: 'লগইন সম্পন্ন হয়নি — একটু পরে আবার চেষ্টা করুন।',
        mfaInvalidCode: 'কোডটি সঠিক নয় বা মেয়াদ শেষ হয়েছে — Authenticator অ্যাপ থেকে নতুন কোড দিন।',
        mfaCodeRequired: 'Authenticator অ্যাপ থেকে ৬ সংখ্যার কোড দিন।',
        linkFailed: 'Google অ্যাকাউন্ট যুক্ত করা যায়নি — পাসওয়ার্ড যাচাই করে আবার চেষ্টা করুন।',
        genericResetFailed: 'রিসেট অনুরোধ পাঠানো যায়নি — একটু পরে আবার চেষ্টা করুন।',
        emailNotVerifiedYet: 'ইমেইল এখনো ভেরিফাই হয়নি — ইনবক্সের লিংকে ক্লিক করে আবার চেক করুন।',
      },
      securityCard: {
        title: 'অ্যাকাউন্ট সুরক্ষা',
        subtitle: 'একই ইমেইলে Google ও পাসওয়ার্ড লগইন এবং Authenticator অ্যাপ 2FA পরিচালনা করুন',
        accountLabel: 'বর্তমান অ্যাডমিন অ্যাকাউন্ট',
        googleLabel: 'Google লগইন',
        passwordLabel: 'পাসওয়ার্ড',
        connectedBadge: '✓ সংযুক্ত',
        notConnectedBadge: '— সংযুক্ত নয়',
        passwordSetBadge: '✓ সেট করা আছে',
        passwordNotSetBadge: '— সেট করা নেই',
        setPasswordButton: 'পাসওয়ার্ড সেট করুন',
        changePasswordButton: 'পাসওয়ার্ড পরিবর্তন',
        linkGoogleButton: 'Google যুক্ত করুন',
        linkingGoogleButton: 'যুক্ত হচ্ছে…',
        emailProviderDisabledNote:
          'Firebase Console-এ Email/Password ON করা বাকি (Authentication → Sign-in method → Email/Password চালু করুন)।',
        sessionReauthNotice:
          'নিরাপত্তার জন্য পাসওয়ার্ড বা 2FA পরিবর্তন করলে অন্যান্য ডিভাইস/সেশনে পুনরায় লগইন প্রয়োজন হতে পারে।',
        tfaTitle: '2FA (Authenticator App)',
        tfaSubtitle: 'লগইনের সময় Google Authenticator বা যেকোনো TOTP অ্যাপ থেকে ৬ সংখ্যার কোড চাইবে',
        tfaOnBadge: 'চালু আছে',
        tfaOffBadge: 'বন্ধ আছে',
        tfaEnableButton: '2FA চালু করুন',
        tfaDisableButton: '2FA বন্ধ করুন',
        tfaUnavailableNote:
          '2FA বন্ধ আছে — এটি চালু করতে Firebase Console → Authentication → Settings থেকে Identity Platform-এ upgrade করে Multi-factor authentication (TOTP) ON করুন।',
        tfaCheckingNote: '2FA সাপোর্ট যাচাই করা হচ্ছে…',
        passwordModalSetTitle: 'পাসওয়ার্ড সেট করুন',
        passwordModalChangeTitle: 'পাসওয়ার্ড পরিবর্তন',
        newPasswordLabel: 'নতুন পাসওয়ার্ড (কমপক্ষে ৮ অক্ষর)',
        confirmPasswordLabel: 'পাসওয়ার্ড নিশ্চিত করুন',
        minLengthHint: 'কমপক্ষে ৮ অক্ষর, বড়-ছোট হাতের অক্ষর ও সংখ্যা ব্যবহার করা ভালো',
        strengthWeak: 'দুর্বল',
        strengthMedium: 'মাঝারি',
        strengthStrong: 'শক্তিশালী',
        passwordsMismatch: 'দুটি পাসওয়ার্ড একরকম নয়।',
        passwordTooShort: 'পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে।',
        savePasswordButton: 'পাসওয়ার্ড সেভ করুন',
        savingPasswordButton: 'সেভ হচ্ছে…',
        passwordSavedToast: 'পাসওয়ার্ড সেট হয়েছে — এখন Email ও Password দিয়েও লগইন করতে পারবেন',
        passwordChangedToast: 'পাসওয়ার্ড পরিবর্তন হয়েছে',
        googleLinkedToast: 'Google অ্যাকাউন্ট একই প্রোফাইলে যুক্ত হয়েছে',
        reauthTitle: 'নিরাপত্তা যাচাই প্রয়োজন',
        reauthSubtitle:
          'সুরক্ষিত পরিবর্তন সম্পন্ন করতে অনুগ্রহ করে আরেকবার আপনার অ্যাকাউন্ট যাচাই করুন (আপনার টাইপ করা নতুন পাসওয়ার্ড সংরক্ষিত আছে)।',
        reauthGoogleButton: 'Google দিয়ে যাচাই করুন',
        reauthCurrentPasswordLabel: 'বর্তমান পাসওয়ার্ড',
        reauthCurrentPasswordButton: 'পাসওয়ার্ড দিয়ে যাচাই করুন',
        reauthCancelButton: 'বাতিল',
        tfaSetupTitle: '2FA (Authenticator App) চালু করুন',
        tfaSetupSubtitle:
          'Google Authenticator, 1Password বা Authy দিয়ে নিচের QR কোড স্ক্যান করুন অথবা কী কপি করে যোগ করুন, তারপর ৬ সংখ্যার কোড দিন।',
        tfaSecretLabel: 'ম্যানুয়াল সিক্রেট কী',
        tfaScanHint: 'কোড স্ক্যান করার পর অ্যাপে দেখানো ৬ সংখ্যার কোড লিখুন:',
        tfaConfirmLabel: '৬ সংখ্যার যাচাই কোড',
        tfaActivateButton: '2FA নিশ্চিত ও চালু করুন',
        tfaActivatingButton: 'চালু হচ্ছে…',
        tfaActivatedToast: '2FA (Authenticator App) চালু হয়েছে',
        tfaDisableTitle: '2FA বন্ধ করবেন?',
        tfaDisableSubtitle:
          'নিরাপত্তার জন্য 2FA বন্ধ করতে আগে আপনার অ্যাকাউন্ট পুনরায় যাচাই করতে হবে।',
        tfaDisableConfirmButton: 'যাচাই করে 2FA বন্ধ করুন',
        tfaDisablingButton: 'বন্ধ হচ্ছে…',
        tfaDisabledToast: '2FA বন্ধ করা হয়েছে',
        copySecretButton: 'কপি',
        secretCopiedToast: 'কপি হয়েছে',
      },
    },
    whatsappFloat: {
      tooltip: 'WhatsApp-এ কথা বলুন',
      ariaLabel: 'WhatsApp-এ সরাসরি কথা বলুন',
      prefillMessage: 'আসসালামু আলাইকুম, XADIK থেকে যোগাযোগ করছি। আমি একটি প্রজেক্ট/প্রোডাক্ট নিয়ে কথা বলতে চাই।',
    },
    howToBuy: {
      eyebrow: 'কেনার নিয়ম',
      title: '৩ ধাপে সহজ ডেলিভারি',
      step1Title: 'প্রোডাক্ট বেছে নিন',
      step1Desc: 'স্টোর থেকে পছন্দের প্রোডাক্টে কিনুন বাটনে চাপ দিন',
      step2TitlePayVerify: 'bKash/Nagad-এ পেমেন্ট করুন',
      step2DescPayVerify: 'PayVerify-এ পেমেন্ট করলেই SMS মিলে অটো ভেরিফাই হয়',
      step2TitleWhatsapp: 'WhatsApp-এ অর্ডার করুন',
      step2DescWhatsapp: 'প্রোডাক্ট বেছে WhatsApp-এ মেসেজ দিন — সরাসরি পেমেন্ট ও কনফার্মেশন পাবেন',
      step3Title: 'ডেলিভারি পান',
      step3DescPayVerify: 'ডাউনলোড/লাইসেন্স/অ্যাকাউন্ট পাবেন — ম্যানুয়াল আইটেম "আমার ক্রয়" পেজে প্রসেসিং দেখাবে',
      step3DescManual: 'পেমেন্ট কনফার্ম হলেই ডেলিভারি ও স্ট্যাটাস "আমার ক্রয়" পেজ ও WhatsApp-এ পাবেন',
    },
    demoBooking: {
      ctaButton: 'ফ্রি ডেমো বুক করুন',
      productCtaButton: 'ফ্রি ডেমো বুক করুন',
      eyebrow: 'ফ্রি লাইভ ডেমো',
      title: 'আপনার সুবিধামতো ডেমো বুক করুন',
      subtitle: '১৫ মিনিটের সরাসরি ডেমো — কীভাবে কাজ করে দেখুন, কোনো অগ্রিম খরচ নেই।',
      closeLabel: 'ডেমো ফর্ম বন্ধ করুন',
      nameLabel: 'আপনার নাম',
      namePlaceholder: 'যেমন: রাকিবুল ইসলাম',
      phoneLabel: 'মোবাইল / WhatsApp নম্বর',
      phonePlaceholder: '01XXXXXXXXX',
      productLabel: 'কোন প্রোডাক্ট বা সার্ভিসের ডেমো চান?',
      customProjectOption: 'কাস্টম প্রজেক্ট',
      timeLabel: 'পছন্দের সময়',
      timeSlots: {
        morning: 'সকাল',
        noon: 'দুপুর',
        afternoon: 'বিকাল',
        night: 'রাত',
      },
      messageLabel: 'সংক্ষিপ্ত নোট (ঐচ্ছিক)',
      messagePlaceholder: 'আপনার ব্যবসা বা প্রজেক্ট সম্পর্কে এক-দুই লাইন লিখুন…',
      submitButton: 'ডেমো রিকোয়েস্ট পাঠান',
      submittingButton: 'পাঠানো হচ্ছে…',
      submitError: 'রিকোয়েস্ট পাঠানো যায়নি — একটু পরে চেষ্টা করুন বা WhatsApp-এ মেসেজ দিন।',
      successTitle: 'ডেমো রিকোয়েস্ট পেয়েছি!',
      successBody: 'আপনার পছন্দের সময়ে WhatsApp বা কলে যোগাযোগ করা হবে। চাইলে এখনই WhatsApp-এও মেসেজ দিতে পারেন।',
      whatsappFallbackCta: 'এখনই WhatsApp-এ কথা বলুন',
      whatsappPrefillTemplate:
        'আসসালামু আলাইকুম! আমি "{product}"-এর ফ্রি ডেমো বুক করেছি। নাম: {name}, পছন্দের সময়: {time}।',
      doneButton: 'ঠিক আছে',
      errors: {
        nameRequired: 'অনুগ্রহ করে আপনার নাম লিখুন।',
        phoneRequired: 'অনুগ্রহ করে মোবাইল নম্বর দিন।',
        phoneInvalid: 'সঠিক বাংলাদেশি মোবাইল নম্বর দিন (01XXXXXXXXX বা +8801XXXXXXXXX)।',
        productRequired: 'একটি প্রোডাক্ট বা সার্ভিস নির্বাচন করুন।',
        timeRequired: 'পছন্দের একটি সময় বেছে নিন।',
      },
    },
    productReviews: {
      eyebrow: 'ক্রেতাদের অভিজ্ঞতা',
      title: 'এই প্রোডাক্টের রিভিউ',
      reviewsCountTemplate: '{n}টি যাচাইকৃত রিভিউ',
    },
    pwaInstall: {
      title: 'XADIK অ্যাপ হিসেবে রাখুন',
      subtitle: 'হোম স্ক্রিন থেকে দ্রুত পোর্টফোলিও ও স্টোর খুলুন।',
      installButton: 'ইনস্টল',
      iosHowToButton: 'কীভাবে যোগ করবেন',
      dismissAria: 'ইনস্টল বার্তা বন্ধ করুন',
      iosModalTitle: 'iPhone / iPad-এ XADIK যোগ করুন',
      iosStep1: 'Safari-এর নিচের Share আইকনে ট্যাপ করুন',
      iosStep2: 'তালিকা থেকে "Add to Home Screen" বেছে নিন',
      iosDoneButton: 'বুঝেছি',
    },
  },
  en: {
    nav: {
      home: 'Home',
      services: 'Services',
      portfolio: 'Portfolio',
      store: 'Store',
      blog: 'Blog',
      wishlist: 'Wishlist',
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
      chipDirectSupport: 'Direct Support',
      photoAlt: 'Sadik — AI Tools & Web App Builder portrait',
      scrollDown: 'Scroll down',
    },
    services: {
      eyebrow: 'My Services',
      title: 'What I Build for You',
      subtitle: 'From idea to live product — design, development and automation together.',
      examplePrefix: 'Example:',
      packagesEyebrow: 'Service Packages',
      packagesTitle: 'Honest Packages & Starting Scope',
      packagesSubtitle: 'Clear starting points by project type — final scope is always agreed together.',
      popularBadge: 'Most Popular',
      startingFromTemplate: 'Starting from {price}',
      byDiscussion: 'By Discussion',
      defaultPackageCta: 'Discuss This Package',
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
      galleryTitle: 'Screenshot Gallery',
      resultsTitle: 'Results',
      relatedTitle: 'More Projects',
      detailCtaTitle: 'Want to build something like this?',
      detailCtaButton: 'Chat on WhatsApp',
      wantSimilarCta: 'Want a Similar Project',
      clientLabel: 'Client / Industry',
      timelineLabel: 'Timeline',
      roleLabel: 'My Role',
      storyEyebrow: 'Case Study',
      problemTitle: 'Problem',
      solutionTitle: 'Solution',
      resultTitle: 'Result',
      metricsTitle: 'Key Outcomes',
      tapToEnlarge: 'Tap to enlarge',
      lightboxClose: 'Close',
      lightboxPrev: 'Previous image',
      lightboxNext: 'Next image',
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
      manualPaymentAnswer:
        'After submitting an order, message directly on WhatsApp with your Order ID to complete bKash / Nagad payment.',
      manualDeliveryAnswer:
        'Once your order and payment are confirmed, each product or subscription is processed and delivered manually, with direct updates on WhatsApp.',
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
      myPurchasesLink: 'My Purchases',
      locationNote: 'Bangladesh · Serving Clients Remotely',
      whatsappCta: 'Chat on WhatsApp',
      allRightsReserved: 'All rights reserved.',
      payWithPayVerify: 'Auto-Verified by PayVerify',
      directWhatsappSupport: 'Direct WhatsApp Orders & Support',
      privacy: 'Privacy Policy',
      terms: 'Terms & Conditions',
      refundPolicy: 'Refund & Replacement Policy',
      blogLink: 'Blog & Case Studies',
      sitemapLink: 'Sitemap',
      closeModal: 'Close',
    },
    store: {
      eyebrow: 'Store',
      title: 'Digital Product Store',
      subtitle: 'In-house software products, AI tools, and curated subscriptions — all in one place.',
      viewAllButton: 'View All Products',
      pageTitle: 'Digital Product Store',
      pageSubtitle: 'Explore my own digital products alongside popular AI and creator subscriptions.',
      searchPlaceholder: 'Search products (e.g. PayVerify, Gemini, CapCut)…',
      categoryAll: 'All',
      categoryOwn: 'My Products',
      categorySubscription: 'AI & Tools Subscriptions',
      sortLabel: 'Sort by',
      sortPopular: 'Popular',
      sortPriceAsc: 'Price: Low to High',
      sortPriceDesc: 'Price: High to Low',
      sortNewest: 'Newest First',
      resultsCountTemplate: '{count} products found',
      myPurchasesLink: 'My Purchases',
      priceComingSoon: 'Price Coming Soon',
      messageForPrice: 'Message for Price',
      whatsappPricePrefillTemplate:
        'Hi! I would like to know the price and details for "{productName}".',
      buyButton: 'Buy Now',
      salesSuffix: 'sold',
      discountOffSuffix: '% OFF',
      emptyTitle: 'No products found',
      emptySubtitle: 'Try a different search keyword or reset your filters.',
      resetFilters: 'Reset Filters',
      deliveryBadges: {
        download: 'Auto Download',
        license: 'Auto License',
        account: 'Auto Account',
        manual: 'Manual Processing',
      },
      digitalAccessBadge: 'Digital Access',
    },
    productDetail: {
      breadcrumbStore: 'Store',
      notFoundTitle: 'Product not found',
      notFoundSubtitle: 'The product you are looking for is currently unavailable.',
      backToStore: 'Back to Store',
      featuresTitle: "What's Included",
      descriptionTitle: 'Details',
      deliveryBoxTitle: 'Delivery Information',
      deliveryNotes: {
        download: 'Instant auto-delivery — your download link unlocks right after payment confirms.',
        license: 'Instant auto-delivery — your unique license key is issued right after payment confirms.',
        account: 'Instant auto-delivery — account activation completes right after payment confirms.',
        manual: 'After payment confirms, your order enters processing and is delivered quickly by hand.',
        directManual: 'After order confirmation, delivery will be sent directly to your email or WhatsApp.',
        inquiryPending: 'Message on WhatsApp for pricing and details — after confirmation, you will receive direct delivery and setup support.',
      },
      buyNowButton: 'Buy Now',
      trustPayVerify: 'PayVerify Secure Payment',
      trustDirectOrder: 'Direct WhatsApp Ordering',
      trustPriceComingSoon: 'Message on WhatsApp for Price',
      trustAutoDelivery: 'Auto Delivery System',
      trustManualDelivery: 'Prompt Manual Delivery',
      trustWhatsappSupport: 'Direct WhatsApp Support',
      specs: {
        title: 'Plan & Delivery Details',
        planName: 'Plan',
        duration: 'Duration',
        accountType: 'Account Type',
        deliveryMethod: 'Delivery Method',
        warranty: 'Warranty & Support',
      },
      relatedTitle: 'Related Products',
    },
    myPurchases: {
      eyebrow: 'Order Lookup',
      title: 'My Purchases',
      subtitle: 'Enter the mobile number and Order ID from your purchase to check delivery details and status.',
      phoneLabel: 'Mobile Number',
      phonePlaceholder: '01XXXXXXXXX',
      orderIdLabel: 'Order ID',
      orderIdPlaceholder: 'XD-123456',
      submitButton: 'Find Order',
      searchingButton: 'Searching…',
      notFoundError: 'No matching order was found for that mobile number and Order ID. Please double-check and try again.',
      resultTitle: 'Order Summary',
      productLabel: 'Product',
      dateLabel: 'Date',
      amountLabel: 'Amount',
      statusLabel: 'Status',
      statusLabels: {
        pending: 'Payment Pending',
        paid: 'Paid (Processing)',
        delivered: 'Delivered',
        failed: 'Payment Failed',
      },
      deliveryLabel: 'Delivery Details',
      copyButton: 'Copy',
      copiedToast: 'Copied',
      downloadButton: 'Download Now',
      processingNote:
        'Your payment is confirmed! Delivery is currently processing — once ready it will appear here and you will be notified on WhatsApp.',
      pendingNote: 'Payment for this order has not been confirmed yet.',
      failedNote: 'Payment for this order did not complete. You can place a new order from the Store anytime.',
      backToStore: 'Back to Store',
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
      discountLabel: 'Coupon Discount',
      totalLabel: 'Total',
      coupon: {
        label: 'Coupon Code (optional)',
        placeholder: 'Enter coupon code',
        applyButton: 'Apply',
        applyingButton: 'Checking…',
        removeAria: 'Remove coupon',
        errors: {
          invalid: 'Invalid code',
          expired: 'Coupon expired',
          minAmountTemplate: 'Minimum order ৳{n} required',
          exhausted: 'Coupon usage limit reached',
          selfReferral: 'You cannot use your own referral code',
        },
      },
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
    blog: {
      eyebrow: 'Blog & Case Studies',
      title: 'Articles & Case Studies',
      subtitle: 'Real project breakdowns, practical guides, and updates from building digital products.',
      categoryAll: 'All',
      categoryCaseStudy: 'Case Study',
      categoryGuide: 'Guide',
      categoryNews: 'News',
      featuredLabel: 'Featured',
      readArticle: 'Read article',
      backToBlog: '← All Articles',
      relatedProjectTitle: 'Related Project',
      viewProjectButton: 'View Project',
      readMoreTitle: 'Read More',
      readingTimeTemplate: '{min} min read',
      shareFacebook: 'Share on Facebook',
      shareWhatsapp: 'Share on WhatsApp',
      copyLink: 'Copy link',
      linkCopied: 'Link copied',
      authorLabel: 'Written by',
      emptyTitle: 'No articles published yet',
      emptySubtitle: 'New case studies and practical guides will appear here once published.',
      emptyCategoryNote: 'No articles in this category yet.',
      notFoundTitle: 'Article not found',
      notFoundSubtitle: 'The article you are looking for is not published or no longer available.',
    },
    wishlist: {
      eyebrow: 'Saved Items',
      title: 'Wishlist',
      subtitle: 'Products saved in this browser with live prices and availability.',
      addAria: 'Add to wishlist',
      removeAria: 'Remove from wishlist',
      removeButton: 'Remove',
      unavailableLabel: 'Currently unavailable',
      unavailableNote: 'This product is no longer available in the store.',
      emptyTitle: 'Your wishlist is empty',
      emptySubtitle: 'Tap the heart icon on any store product to save it here for later.',
      browseStore: 'Browse Store',
      recentlyViewedTitle: 'Recently Viewed',
    },
    productQa: {
      title: 'Questions & Answers',
      subtitle: 'Have a question about this product? Ask directly below.',
      emptyNote: 'No questions on this product yet — ask the first one below.',
      answerBadge: 'XADIK Answer',
      formTitle: 'Ask a Question',
      nameLabel: 'Your Name',
      namePlaceholder: 'e.g. Nafis Ahmed',
      phoneLabel: 'Phone Number (optional)',
      phonePlaceholder: '01XXXXXXXXX',
      phonePrivateHint: 'Your phone number is never shown publicly.',
      questionLabel: 'Your Question',
      questionPlaceholder: 'Ask about features, delivery, or how it works…',
      submitButton: 'Submit Question',
      submittingButton: 'Submitting…',
      successToast: 'Question received — the answer will appear right here once posted.',
      errorGeneric: 'Could not submit your question — please try again shortly.',
      errors: {
        nameRequired: 'Please enter your name.',
        questionRequired: 'Please enter your question.',
      },
    },
    referral: {
      title: 'Share with a friend — they get 5% off',
      subtitle: 'Your friend can enter this code in the coupon box at checkout for 5% off.',
      codeLabel: 'Your Referral Code',
      copyButton: 'Copy Code',
      copiedToast: 'Copied',
      shareWhatsapp: 'Share on WhatsApp',
    },
    sitemap: {
      eyebrow: 'Sitemap',
      title: 'All Site Pages',
      subtitle: 'Browse all public XADIK pages, digital products, portfolio projects, and published articles.',
      mainPagesTitle: 'Main Pages',
      productsTitle: 'Digital Products',
      projectsTitle: 'Portfolio Projects',
      blogTitle: 'Blog & Case Studies',
      emptyBlog: 'No published articles yet.',
    },
    notFound: {
      eyebrow: 'Error 404',
      title: 'Page Not Found',
      subtitle: 'The page you are looking for may have moved or does not exist.',
      checkoutMissingTitle: 'No product selected',
      checkoutMissingSubtitle: 'Please choose a product from the Store before checking out.',
      homeButton: 'Go Home',
      storeButton: 'Browse Store',
    },
    adminAuth: {
      loginTitle: 'Admin Panel',
      loginSubtitle: 'Sign in with an authorized owner account only.',
      checkingAccount: 'Verifying account…',
      emailLabel: 'Email',
      emailPlaceholder: 'you@example.com',
      passwordLabel: 'Password',
      passwordPlaceholder: '••••••••',
      showPasswordAria: 'Show password',
      hidePasswordAria: 'Hide password',
      loginButton: 'Sign In',
      loggingInButton: 'Signing in…',
      dividerOr: 'or',
      googleButton: 'Sign in with Google',
      googleLoadingButton: 'Checking Google…',
      forgotPasswordLink: 'Forgot password?',
      forgotPasswordTitle: 'Reset Password',
      forgotPasswordSubtitle: 'Enter your admin email — if an account exists, a reset link will be sent.',
      sendResetButton: 'Send Reset Link',
      sendingResetButton: 'Sending…',
      resetNeutralSuccess: 'If an account exists for that email, a reset link has been sent.',
      backToLogin: '← Back to sign in',
      backToSite: '← Back to site',
      deniedTitle: 'This account does not have access',
      logoutButton: 'Log out',
      verifyEmailTitle: 'Email verification required',
      verifyEmailSubtitle:
        'Please verify your email address to continue, or sign in with Google using the same email.',
      sendVerifyEmailButton: 'Send Verification Email',
      verifyEmailSent: 'Verification email sent — check your inbox and spam folder.',
      recheckVerifyButton: 'I verified — Check again',
      linkGoogleTitle: 'Link Google to your account',
      linkGoogleSubtitle:
        'This email already uses a password account. Enter your password once to sign in and link Google to the same admin account.',
      linkGoogleSubmit: 'Verify & Link Google',
      linkGoogleSubmitting: 'Linking…',
      mfaTitle: 'Two-Factor Authentication (2FA)',
      mfaSubtitle: 'Enter the 6-digit code from your authenticator app.',
      mfaCodeLabel: '6-digit 2FA code',
      mfaCodePlaceholder: '000000',
      mfaVerifyButton: 'Verify Code',
      mfaVerifyingButton: 'Verifying…',
      errors: {
        emailRequired: 'Please enter your email address.',
        emailInvalid: 'Please enter a valid email address.',
        passwordRequired: 'Please enter your password.',
        wrongCredential: 'Incorrect email or password.',
        tooManyRequests: 'Too many attempts — please wait a few minutes and try again.',
        networkError: 'Network connection error — check your internet and try again.',
        emailProviderDisabled: 'Email/Password sign-in must be turned ON in Firebase Console.',
        popupClosed: 'Google sign-in popup was closed — please try again.',
        popupBlocked: 'Browser blocked the popup — allow popups and try again.',
        genericLoginFailed: 'Sign-in could not complete — please try again.',
        mfaInvalidCode: 'Code is invalid or expired — enter a fresh 6-digit code from your app.',
        mfaCodeRequired: 'Enter the 6-digit code from your authenticator app.',
        linkFailed: 'Could not link Google account — verify your password and try again.',
        genericResetFailed: 'Could not send reset email — please try again shortly.',
        emailNotVerifiedYet: 'Email is not verified yet — click the link in your inbox and retry.',
      },
      securityCard: {
        title: 'Account Security',
        subtitle: 'Manage Google sign-in, password login, and native authenticator 2FA for one account',
        accountLabel: 'Signed-in admin account',
        googleLabel: 'Google Sign-in',
        passwordLabel: 'Password',
        connectedBadge: '✓ Connected',
        notConnectedBadge: '— Not linked',
        passwordSetBadge: '✓ Set',
        passwordNotSetBadge: '— Not set',
        setPasswordButton: 'Set Password',
        changePasswordButton: 'Change Password',
        linkGoogleButton: 'Link Google',
        linkingGoogleButton: 'Linking…',
        emailProviderDisabledNote:
          'Email/Password sign-in is not enabled in Firebase Console yet (Authentication → Sign-in method → Enable Email/Password).',
        sessionReauthNotice:
          'After changing your password or 2FA settings, other active sessions may need to sign in again.',
        tfaTitle: '2FA (Authenticator App)',
        tfaSubtitle: 'Requires a 6-digit TOTP code from your authenticator app on sign-in',
        tfaOnBadge: 'Enabled',
        tfaOffBadge: 'Off',
        tfaEnableButton: 'Enable 2FA',
        tfaDisableButton: 'Disable 2FA',
        tfaUnavailableNote:
          '2FA is disabled because Identity Platform TOTP MFA is not enabled in Firebase Console yet (Authentication → Settings → Upgrade to Identity Platform → Enable TOTP MFA).',
        tfaCheckingNote: 'Checking 2FA support…',
        passwordModalSetTitle: 'Set Password',
        passwordModalChangeTitle: 'Change Password',
        newPasswordLabel: 'New password (minimum 8 characters)',
        confirmPasswordLabel: 'Confirm password',
        minLengthHint: 'Use at least 8 characters with uppercase, lowercase, and numbers',
        strengthWeak: 'Weak',
        strengthMedium: 'Medium',
        strengthStrong: 'Strong',
        passwordsMismatch: 'Passwords do not match.',
        passwordTooShort: 'Password must be at least 8 characters.',
        savePasswordButton: 'Save Password',
        savingPasswordButton: 'Saving…',
        passwordSavedToast: 'Password saved — you can now sign in with Email + Password too',
        passwordChangedToast: 'Password updated',
        googleLinkedToast: 'Google linked to the same admin account',
        reauthTitle: 'Recent sign-in required',
        reauthSubtitle:
          'Please verify your identity again to complete this security change (your entered new password is preserved).',
        reauthGoogleButton: 'Verify with Google',
        reauthCurrentPasswordLabel: 'Current password',
        reauthCurrentPasswordButton: 'Verify with Password',
        reauthCancelButton: 'Cancel',
        tfaSetupTitle: 'Enable 2FA (Authenticator App)',
        tfaSetupSubtitle:
          'Scan the QR code below with Google Authenticator, 1Password, or Authy (or copy the secret key), then enter the 6-digit code.',
        tfaSecretLabel: 'Manual secret key',
        tfaScanHint: 'Enter the 6-digit code shown in your app:',
        tfaConfirmLabel: '6-digit verification code',
        tfaActivateButton: 'Verify & Enable 2FA',
        tfaActivatingButton: 'Enabling…',
        tfaActivatedToast: '2FA (Authenticator App) enabled',
        tfaDisableTitle: 'Disable 2FA?',
        tfaDisableSubtitle:
          'To turn off 2FA, you must re-authenticate your account first.',
        tfaDisableConfirmButton: 'Verify & Disable 2FA',
        tfaDisablingButton: 'Disabling…',
        tfaDisabledToast: '2FA disabled',
        copySecretButton: 'Copy',
        secretCopiedToast: 'Copied',
      },
    },
    whatsappFloat: {
      tooltip: 'Chat on WhatsApp',
      ariaLabel: 'Chat directly on WhatsApp',
      prefillMessage: 'Assalamu Alaikum, reaching out from XADIK about a project or product.',
    },
    howToBuy: {
      eyebrow: 'How to Buy',
      title: 'Simple 3-Step Delivery',
      step1Title: 'Pick a Product',
      step1Desc: 'Tap Buy Now on the product you want in the Store',
      step2TitlePayVerify: 'Pay with bKash / Nagad',
      step2DescPayVerify: 'Pay via PayVerify — SMS matching verifies automatically',
      step2TitleWhatsapp: 'Order on WhatsApp',
      step2DescWhatsapp: 'Message directly on WhatsApp for payment & instant confirmation',
      step3Title: 'Get Delivery',
      step3DescPayVerify: 'Receive download, license or account — manual items track in My Purchases',
      step3DescManual: 'Once confirmed, receive delivery and status updates in My Purchases & WhatsApp',
    },
    demoBooking: {
      ctaButton: 'Book a Free Demo',
      productCtaButton: 'Book a Free Demo',
      eyebrow: 'Free Live Demo',
      title: 'Book a Demo at Your Convenience',
      subtitle: 'A quick 15-minute walkthrough — see how it works before committing.',
      closeLabel: 'Close demo booking form',
      nameLabel: 'Your Name',
      namePlaceholder: 'e.g. Rakibul Islam',
      phoneLabel: 'Mobile / WhatsApp Number',
      phonePlaceholder: '01XXXXXXXXX',
      productLabel: 'Which product or service?',
      customProjectOption: 'Custom Project',
      timeLabel: 'Preferred Time',
      timeSlots: {
        morning: 'Morning',
        noon: 'Noon',
        afternoon: 'Afternoon',
        night: 'Night',
      },
      messageLabel: 'Short Note (optional)',
      messagePlaceholder: 'Tell me briefly about your business or what you need…',
      submitButton: 'Request Free Demo',
      submittingButton: 'Sending…',
      submitError: 'Could not send request — please retry or message directly on WhatsApp.',
      successTitle: 'Demo Request Received!',
      successBody: 'I will reach out via WhatsApp or phone at your preferred time. You can also message right now on WhatsApp.',
      whatsappFallbackCta: 'Message on WhatsApp Now',
      whatsappPrefillTemplate:
        'Assalamu Alaikum! I just booked a free demo for "{product}". Name: {name}, Preferred time: {time}.',
      doneButton: 'Done',
      errors: {
        nameRequired: 'Please enter your name.',
        phoneRequired: 'Please enter your mobile number.',
        phoneInvalid: 'Enter a valid Bangladesh mobile number (01XXXXXXXXX or +8801XXXXXXXXX).',
        productRequired: 'Please choose a product or service.',
        timeRequired: 'Please select a preferred time.',
      },
    },
    productReviews: {
      eyebrow: 'Verified Feedback',
      title: 'Reviews for This Product',
      reviewsCountTemplate: '{n} approved reviews',
    },
    pwaInstall: {
      title: 'Install XADIK App',
      subtitle: 'Quickly open the portfolio and store from your home screen.',
      installButton: 'Install',
      iosHowToButton: 'How to Add',
      dismissAria: 'Dismiss install prompt',
      iosModalTitle: 'Add XADIK on iPhone / iPad',
      iosStep1: 'Tap the Share button at the bottom of Safari',
      iosStep2: 'Select "Add to Home Screen" from the menu',
      iosDoneButton: 'Got it',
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
  { id: 'store', href: '/store' },
  { id: 'about', href: '#about' },
  { id: 'contact', href: '#contact' },
];
