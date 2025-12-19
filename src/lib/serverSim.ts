import { heatRules, Item, limits, pricing, rewards, zones } from '../config';

class SimpleEmitter<T> {
  private listeners: ((value: T) => void)[] = [];
  on(fn: (value: T) => void) {
    this.listeners.push(fn);
  }
  off(fn: (value: T) => void) {
    this.listeners = this.listeners.filter((l) => l !== fn);
  }
  emit(value: T) {
    this.listeners.forEach((fn) => fn(value));
  }
}

type InventorySlot = Item & { quantity: number };

type Presence = {
  id: string;
  name: string;
  x: number;
  y: number;
  zoneId: string;
  family?: string;
  isNPC?: boolean;
  role?: 'police' | 'civilian';
};

type BankLog = { id: string; type: 'deposit' | 'withdraw' | 'transfer'; amount: number; ts: number };

type ChatMessage = { id: string; from: string; text: string; x: number; y: number; zoneId: string; ttl: number };

type ServerSnapshot = {
  player: {
    id: string;
    name: string;
    cash: number;
    bank: number;
    heat: number;
    zoneId: string;
  };
  inventory: InventorySlot[];
  presence: Presence[];
  chat: ChatMessage[];
  family: {
    id: string;
    name: string;
    cash: number;
    members: { id: string; name: string; role: string }[];
  };
  bankLogs: BankLog[];
  capture: {
    zoneId: string;
    ownerFamily?: string;
    progress: number;
  };
};

type Listener = (snapshot: ServerSnapshot) => void;

const uid = () => crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2);

export function createServerSim(playerId: string, playerName: string) {
  const emitter = new SimpleEmitter<ServerSnapshot>();
  const state: ServerSnapshot = {
    player: {
      id: playerId,
      name: playerName,
      cash: 1200,
      bank: 1500,
      heat: 12,
      zoneId: zones[0].id,
    },
    family: {
      id: 'fam-onyx',
      name: 'Onyx',
      cash: 2400,
      members: [
        { id: playerId, name: playerName, role: 'Baba' },
        { id: 'npc-ally', name: 'Nero', role: 'Sağ kol' },
        { id: 'npc-soldier', name: 'Vega', role: 'Asker' },
      ],
    },
    inventory: [
      { id: 'radio', name: 'Encrypted Radio', quantity: 1, weight: 1 },
      { id: 'chip', name: 'Hacking Chip', quantity: 2, weight: 0.8 },
      { id: 'blackcash', name: 'Kara Para Paketi', quantity: 1, weight: 1.5 },
    ],
    presence: Array.from({ length: 7 }).map((_, i) => ({
      id: `civ-${i}`,
      name: `Civ${i + 1}`,
      x: 6 + Math.random() * 6,
      y: 6 + Math.random() * 6,
      zoneId: zones[i % zones.length].id,
      family: i % 2 === 0 ? 'Onyx' : 'Rival',
      isNPC: true,
      role: i % 3 === 0 ? 'police' : 'civilian',
    })),
    chat: [],
    bankLogs: [],
    capture: {
      zoneId: zones[0].id,
      ownerFamily: 'Onyx',
      progress: 0,
    },
  };

  const notify = () => emitter.emit(snapshot());

  const snapshot = (): ServerSnapshot => ({
    player: { ...state.player },
    inventory: [...state.inventory],
    presence: [...state.presence],
    chat: [...state.chat],
    family: { ...state.family, members: [...state.family.members] },
    bankLogs: [...state.bankLogs],
    capture: { ...state.capture },
  });

  const addChat = (text: string, pos: { x: number; y: number }) => {
    const message: ChatMessage = {
      id: uid(),
      from: playerName,
      text,
      x: pos.x,
      y: pos.y,
      zoneId: state.player.zoneId,
      ttl: Date.now() + 8000,
    };
    state.chat.push(message);
  };

  const cleanup = () => {
    const now = Date.now();
    state.chat = state.chat.filter((c) => c.ttl > now);
  };

  const totalWeight = () => state.inventory.reduce((acc, item) => acc + item.weight * item.quantity, 0);
  const totalSlots = () => state.inventory.reduce((acc, item) => acc + item.quantity, 0);

  const deposit = (amount: number) => {
    if (amount <= 0 || amount > state.player.cash) {
      throw new Error('Geçersiz tutar');
    }
    const tax = state.player.heat > heatRules.patrolThreshold ? amount * heatRules.taxPenalty : 0;
    state.player.cash -= amount;
    state.player.bank += Math.floor(amount - tax);
    state.bankLogs.push({ id: uid(), type: 'deposit', amount, ts: Date.now() });
  };

  const withdraw = (amount: number) => {
    if (amount <= 0 || amount > state.player.bank) {
      throw new Error('Yetersiz bakiye');
    }
    state.player.bank -= amount;
    state.player.cash += amount;
    state.bankLogs.push({ id: uid(), type: 'withdraw', amount, ts: Date.now() });
  };

  const purchase = (itemId: string) => {
    const item = pricing.market.find((i) => i.id === itemId);
    if (!item || item.price === undefined) throw new Error('Ürün yok');
    if (item.price > state.player.cash) throw new Error('Nakit yetersiz');
    if (totalSlots() >= limits.inventorySlots) throw new Error('Slot dolu');
    if (totalWeight() + item.weight > limits.maxWeight) throw new Error('Ağırlık limiti');

    state.player.cash -= item.price;
    const existing = state.inventory.find((i) => i.id === item.id);
    if (existing) {
      existing.quantity += 1;
    } else {
      state.inventory.push({ ...item, quantity: 1 });
    }
  };

  const transferFamilyCash = (amount: number) => {
    if (amount <= 0 || amount > state.player.cash) throw new Error('Yetersiz');
    state.player.cash -= amount;
    state.family.cash += amount;
  };

  const completeJob = (type: 'courier' | 'mechanic') => {
    const reward = rewards[type];
    if (!reward) throw new Error('Geçersiz iş');
    state.player.cash += reward.payout;
    state.player.heat += reward.heat;
  };

  const captureBar = (duration: number) => {
    if (duration < rewards.capture.holdSeconds) throw new Error('Süre yetersiz');
    state.capture.ownerFamily = state.family.name;
    state.family.cash += rewards.capture.intervalIncome;
  };

  const updatePosition = (pos: { x: number; y: number; zoneId: string }) => {
    state.player.zoneId = pos.zoneId;
    const meIndex = state.presence.findIndex((p) => p.id === playerId);
    const presence: Presence = {
      id: playerId,
      name: playerName,
      x: pos.x,
      y: pos.y,
      zoneId: pos.zoneId,
      family: state.family.name,
      isNPC: false,
      role: 'civilian',
    };
    if (meIndex === -1) state.presence.push(presence);
    else state.presence[meIndex] = presence;

    // simulate rival heat response
    if (state.player.heat > heatRules.patrolThreshold && state.presence.filter((p) => p.role === 'police').length < 4) {
      state.presence.push({
        id: `police-${uid()}`,
        name: 'Polis',
        x: pos.x + Math.random() * 2,
        y: pos.y + Math.random() * 2,
        zoneId: pos.zoneId,
        isNPC: true,
        family: 'Güvenlik',
        role: 'police',
      });
    }
  };

  const tick = () => {
    cleanup();
    state.presence = state.presence.map((p) => ({
      ...p,
      x: p.x + (Math.random() - 0.5) * 0.05,
      y: p.y + (Math.random() - 0.5) * 0.05,
    }));
    if (state.capture.ownerFamily === state.family.name) {
      state.family.cash += 2;
    }
    notify();
  };

  setInterval(tick, 1200);

  return {
    subscribe(listener: Listener) {
      emitter.on(listener);
      listener(snapshot());
      return () => emitter.off(listener);
    },
    snapshot,
    deposit(amount: number) {
      deposit(amount);
      notify();
    },
    withdraw(amount: number) {
      withdraw(amount);
      notify();
    },
    purchase(itemId: string) {
      purchase(itemId);
      notify();
    },
    transferFamilyCash(amount: number) {
      transferFamilyCash(amount);
      notify();
    },
    completeJob(type: 'courier' | 'mechanic') {
      completeJob(type);
      notify();
    },
    captureBar(duration: number) {
      captureBar(duration);
      notify();
    },
    moveTo(zoneId: string) {
      state.player.zoneId = zoneId;
      notify();
    },
    postChat(text: string, pos: { x: number; y: number }) {
      addChat(text, pos);
      notify();
    },
    updatePosition,
  };
}
