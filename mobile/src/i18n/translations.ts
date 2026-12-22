export type Language = 'en' | 'ta' | 'hi';

export const translations: Record<Language, Record<string, string>> = {
  en: {
    appName: 'AgroTrade',
    home: 'Home',
    disease: 'Disease AI',
    market: 'Market',
    weather: 'Weather',
    marketplace: 'Shop',
    more: 'More',
    scanLeaf: 'Scan Crop Leaf',
    estimateNote: 'ML Estimate — Not guaranteed future price',
  },
  ta: {
    appName: 'அக்ரோடிரேட்',
    home: 'முகப்பு',
    disease: 'நோய் AI',
    market: 'சந்தை',
    weather: 'வானிலை',
    marketplace: 'விற்பனை',
    more: 'மேலும்',
    scanLeaf: 'இலை சரிபார்',
    estimateNote: 'ML மதிப்பீடு — உறுதியான விலை அல்ல',
  },
  hi: {
    appName: 'एग्रोट्रेड',
    home: 'होम',
    disease: 'रोग AI',
    market: 'बाज़ार',
    weather: 'मौसम',
    marketplace: 'मंडी',
    more: 'अधिक',
    scanLeaf: 'पत्ती जांचें',
    estimateNote: 'ML अनुमान — गारंटीकृत मूल्य नहीं',
  },
};
