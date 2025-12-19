export const zones = [
  { id: 'neon-district', name: 'Neon District', difficulty: 1 },
  { id: 'harbor', name: 'Harbor 17', difficulty: 2 },
  { id: 'oldtown', name: 'Old Town', difficulty: 1 },
];

export const uiTheme = {
  noirGradient: 'linear-gradient(145deg, #0b0f14 0%, #0f1d2a 50%, #0b0f14 100%)',
  neonAccent: '#c41e3a',
  glass: 'rgba(12, 18, 26, 0.7)',
};

export const pricing = {
  market: [
    { id: 'medkit', name: 'Med Kit', price: 250, weight: 1.2 },
    { id: 'radio', name: 'Encrypted Radio', price: 400, weight: 1 },
    { id: 'blackcash', name: 'Kara Para Paketi', price: 600, weight: 1.5 },
    { id: 'chip', name: 'Hacking Chip', price: 520, weight: 0.8 },
    { id: 'fuel', name: 'Yakıt Hücresi', price: 300, weight: 1 },
  ],
};

export const rewards = {
  courier: { payout: 480, heat: 8 },
  mechanic: { payout: 520, heat: 6 },
  capture: { intervalIncome: 120, holdSeconds: 30 },
};

export const limits = {
  inventorySlots: 20,
  maxWeight: 18,
};

export const heatRules = {
  patrolThreshold: 40,
  taxPenalty: 0.08,
};

export const tutorialSteps = [
  'Ekranın sol altındaki joystick ile yürüyebilir ya da haritaya dokunarak hedef belirleyebilirsin.',
  'Alt bardaki ikonlar panelleri açar. Envanterde sürükle-bırak ile eşyalarını düzenle.',
  'Bar alanını 30 saniye tutarak ailen için gelir kazan, heat yükselince polis devriyelerine dikkat et.',
];

export type Item = {
  id: string;
  name: string;
  price?: number;
  weight: number;
  quantity?: number;
};

export type PlayerState = {
  id: string;
  name: string;
  cash: number;
  bank: number;
  heat: number;
  zoneId: string;
};
