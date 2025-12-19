import { useEffect, useMemo, useRef, useState } from 'react';
import { pricing, tutorialSteps, uiTheme, zones } from './config';
import { createServerSim } from './lib/serverSim';
import { Actor, EngineState, IsoEngine } from './lib/engine';
import './index.css';

const icons = {
  map: '/assets/ui/icon-map.svg',
  bag: '/assets/ui/icon-bag.svg',
  phone: '/assets/ui/icon-phone.svg',
  family: '/assets/ui/icon-family.svg',
  job: '/assets/ui/icon-job.svg',
  cash: '/assets/ui/icon-cash.svg',
  bank: '/assets/ui/icon-bank.svg',
  heat: '/assets/ui/icon-heat.svg',
};

const panelBg = '/assets/ui/panel-bg.svg';

function Joystick({ onChange }: { onChange: (vec: { x: number; y: number }) => void }) {
  const baseRef = useRef<HTMLDivElement>(null);
  const knobRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const base = baseRef.current;
    const knob = knobRef.current;
    if (!base || !knob) return;

    const handle = (e: PointerEvent) => {
      const rect = base.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      const dist = Math.min(Math.hypot(dx, dy), rect.width / 2);
      const normX = dx === 0 && dy === 0 ? 0 : dx / (rect.width / 2);
      const normY = dy === 0 && dx === 0 ? 0 : dy / (rect.width / 2);
      knob.style.transform = `translate(${dist * Math.cos(Math.atan2(dy, dx))}px, ${dist * Math.sin(Math.atan2(dy, dx))}px)`;
      onChange({ x: normX, y: normY });
    };

    const reset = () => {
      knob.style.transform = 'translate(0,0)';
      onChange({ x: 0, y: 0 });
    };

    base.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      base.setPointerCapture(e.pointerId);
      handle(e);
    });
    base.addEventListener('pointermove', (e) => {
      if (e.pressure > 0) handle(e);
    });
    base.addEventListener('pointerup', reset);
    base.addEventListener('pointercancel', reset);
  }, [onChange]);

  return (
    <div
      ref={baseRef}
      className="absolute bottom-24 left-4 w-24 h-24 rounded-full bg-black/40 border border-white/10 backdrop-blur-lg"
      style={{ boxShadow: '0 12px 30px rgba(0,0,0,0.6)' }}
    >
      <div
        ref={knobRef}
        className="w-12 h-12 rounded-full bg-gradient-to-br from-red-600 to-red-800 border border-white/10 absolute top-6 left-6 transition-transform duration-100"
      />
    </div>
  );
}

function PanelShell({ title, subtitle, visible, onClose, children }: any) {
  return (
    <div
      className={`fixed inset-x-0 bottom-0 z-40 ${visible ? 'translate-y-0 opacity-100' : 'translate-y-[110%] opacity-0'} panel-slide`}
    >
      <div
        className="mx-auto max-w-3xl rounded-t-2xl overflow-hidden"
        style={{ background: `url(${panelBg}) center/cover, rgba(8,12,18,0.92)` }}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
          <div>
            <p className="text-xs text-white/60">{subtitle}</p>
            <h3 className="text-xl font-semibold">{title}</h3>
          </div>
          <button
            onClick={onClose}
            className="px-3 py-2 rounded-lg bg-white/10 text-white hover:bg-white/20 icon-button"
          >
            Kapat
          </button>
        </div>
        <div className="p-4 max-h-[60vh] overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

function MiniMap({ data }: { data: { player: { x: number; y: number }; actors: Actor[]; zoneId: string } | null }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!data) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = 'rgba(0,0,0,0.65)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.strokeRect(0, 0, canvas.width, canvas.height);

    const scale = 8;
    const drawDot = (x: number, y: number, color: string) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x * scale, y * scale, 4, 0, Math.PI * 2);
      ctx.fill();
    };

    drawDot(data.player.x, data.player.y, '#c41e3a');
    data.actors
      .filter((a) => a.zoneId === data.zoneId)
      .forEach((a) => drawDot(a.x, a.y, a.role === 'police' ? '#4fa5ff' : '#6cf3c5'));
  }, [data]);

  return <canvas ref={canvasRef} className="minimap rounded-lg" width={160} height={160} />;
}

function Inventory({ items }: { items: { id: string; name: string; quantity: number; weight: number }[] }) {
  return (
    <div className="inventory-grid">
      {items.map((item) => (
        <div key={item.id} className="inventory-cell">
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-2">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-white/10 to-white/0.05 mb-2" />
            <p className="text-sm font-semibold">{item.name}</p>
            <p className="text-xs text-white/60">{item.weight} kg</p>
          </div>
          <span className="qty">x{item.quantity}</span>
        </div>
      ))}
    </div>
  );
}

function Toast({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div className="fixed bottom-32 left-1/2 -translate-x-1/2 bg-black/75 text-white px-4 py-2 rounded-lg shadow-lg toast">
      {message}
    </div>
  );
}

function Tutorial({ step, onNext }: { step: number; onNext: () => void }) {
  if (step >= tutorialSteps.length) return null;
  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center">
      <div className="glass-panel rounded-2xl p-6 max-w-lg mx-4 text-center">
        <div className="flex justify-center mb-3 gap-2">
          {tutorialSteps.map((_, i) => (
            <div key={i} className={`tutorial-dot ${i === step ? 'opacity-100' : 'opacity-30'}`} />
          ))}
        </div>
        <h3 className="text-2xl font-semibold mb-2">Rehber</h3>
        <p className="text-white/80 mb-4">{tutorialSteps[step]}</p>
        <button onClick={onNext} className="bg-red-700 hover:bg-red-800 px-4 py-2 rounded-lg w-full font-semibold">
          Devam
        </button>
      </div>
    </div>
  );
}

function Phone({ chat, onSend }: { chat: string[]; onSend: (text: string) => void }) {
  const [text, setText] = useState('');
  return (
    <div className="grid grid-cols-1 gap-3">
      <div className="glass-panel rounded-xl p-3">
        <h4 className="font-semibold mb-2">Global Chat</h4>
        <div className="space-y-1 max-h-40 overflow-y-auto text-sm">
          {chat.map((msg, i) => (
            <p key={i} className="text-white/70">• {msg}</p>
          ))}
        </div>
        <div className="mt-2 flex gap-2">
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Mesaj yaz"
            className="flex-1 bg-white/5 border border-white/10 rounded-lg px-3 py-2"
          />
          <button
            onClick={() => {
              if (!text.trim()) return;
              onSend(text.trim());
              setText('');
            }}
            className="px-3 py-2 rounded-lg bg-red-700 hover:bg-red-800"
          >
            Gönder
          </button>
        </div>
      </div>
      <div className="glass-panel rounded-xl p-3">
        <h4 className="font-semibold mb-1">Duyuru / Haber</h4>
        <p className="text-white/70 text-sm">Yeni iş ilanı: Neon District kurye hattı 480 TL + heat 8</p>
      </div>
    </div>
  );
}

function Bank({ cash, bank, logs, onDeposit, onWithdraw }: any) {
  const [amount, setAmount] = useState(200);
  return (
    <div className="grid gap-3">
      <div className="glass-panel rounded-xl p-4 flex justify-between items-center">
        <div>
          <p className="text-white/60 text-sm">Nakit</p>
          <p className="text-2xl font-bold">{cash.toLocaleString('tr-TR')} ₺</p>
        </div>
        <div>
          <p className="text-white/60 text-sm">Banka</p>
          <p className="text-2xl font-bold">{bank.toLocaleString('tr-TR')} ₺</p>
        </div>
      </div>
      <div className="glass-panel rounded-xl p-4">
        <div className="flex items-center gap-2 mb-2">
          <input
            type="number"
            value={amount}
            onChange={(e) => setAmount(Number(e.target.value))}
            className="bg-white/5 border border-white/10 rounded-lg px-3 py-2 w-full"
          />
          <button onClick={() => onDeposit(amount)} className="bg-green-600 px-3 py-2 rounded-lg">Yatır</button>
          <button onClick={() => onWithdraw(amount)} className="bg-amber-600 px-3 py-2 rounded-lg">Çek</button>
        </div>
        <p className="text-xs text-white/60">Heat yüksekse vergi uygulanır.</p>
      </div>
      <div className="glass-panel rounded-xl p-4">
        <h4 className="font-semibold mb-2">İşlem Geçmişi</h4>
        <div className="space-y-1 text-sm max-h-28 overflow-y-auto">
          {logs.slice(-6).reverse().map((log: any) => (
            <p key={log.id} className="text-white/70">
              {log.type} → {log.amount} ₺ — {new Date(log.ts).toLocaleTimeString('tr-TR')}
            </p>
          ))}
        </div>
      </div>
    </div>
  );
}

function Market({ onBuy }: { onBuy: (id: string) => void }) {
  return (
    <div className="grid gap-3">
      {pricing.market.map((item) => (
        <div key={item.id} className="glass-panel rounded-xl p-4 flex items-center justify-between">
          <div>
            <p className="font-semibold">{item.name}</p>
            <p className="text-white/60 text-sm">{item.weight} kg</p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-lg font-bold">{item.price} ₺</span>
            <button onClick={() => onBuy(item.id)} className="bg-red-700 px-3 py-2 rounded-lg">Satın Al</button>
          </div>
        </div>
      ))}
    </div>
  );
}

function Jobs({ onComplete }: { onComplete: (job: 'courier' | 'mechanic') => void }) {
  return (
    <div className="grid gap-3">
      <div className="glass-panel rounded-xl p-4 flex items-center justify-between">
        <div>
          <h4 className="font-semibold">Kurye</h4>
          <p className="text-white/60 text-sm">Paket teslim → {pricing.market[2].price} ₺ kara para</p>
        </div>
        <button onClick={() => onComplete('courier')} className="bg-red-700 px-3 py-2 rounded-lg">Başlat</button>
      </div>
      <div className="glass-panel rounded-xl p-4 flex items-center justify-between">
        <div>
          <h4 className="font-semibold">Tamirci</h4>
          <p className="text-white/60 text-sm">Parça topla, tamir yap, ödül al</p>
        </div>
        <button onClick={() => onComplete('mechanic')} className="bg-red-700 px-3 py-2 rounded-lg">Başlat</button>
      </div>
    </div>
  );
}

function Family({ data, onTransfer }: any) {
  const [amount, setAmount] = useState(200);
  return (
    <div className="grid gap-3">
      <div className="glass-panel rounded-xl p-4 flex items-center justify-between">
        <div>
          <p className="text-white/60">Aile Kasa</p>
          <p className="text-2xl font-bold">{data.cash.toLocaleString('tr-TR')} ₺</p>
        </div>
        <div className="flex gap-2 items-center">
          <input
            type="number"
            value={amount}
            onChange={(e) => setAmount(Number(e.target.value))}
            className="bg-white/5 border border-white/10 rounded-lg px-2 py-1 w-24"
          />
          <button onClick={() => onTransfer(amount)} className="bg-red-700 px-3 py-2 rounded-lg">Aktar</button>
        </div>
      </div>
      <div className="glass-panel rounded-xl p-4">
        <h4 className="font-semibold mb-2">Üyeler</h4>
        <div className="grid grid-cols-2 gap-2 text-sm">
          {data.members.map((m: any) => (
            <div key={m.id} className="p-2 rounded-lg bg-white/5">
              <p className="font-semibold">{m.name}</p>
              <p className="text-white/60">{m.role}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [engine, setEngine] = useState<IsoEngine | null>(null);
  const [miniData, setMiniData] = useState<{ player: { x: number; y: number }; actors: Actor[]; zoneId: string } | null>(null);
  const server = useMemo(() => createServerSim('player-1', 'Zehir'), []);
  const [snapshot, setSnapshot] = useState(server.snapshot());
  const [playerPos, setPlayerPos] = useState({ x: 6, y: 6 });
  const [chatFeed, setChatFeed] = useState<string[]>(['Onyx bölgesi güven altında', 'Polis devriye: Harbor 17']);
  const [panel, setPanel] = useState<'map' | 'inventory' | 'phone' | 'family' | 'jobs' | 'bank' | null>('map');
  const [toast, setToast] = useState<string | null>(null);
  const [tutorialStep, setTutorialStep] = useState(0);

  useEffect(() => {
    const unsub = server.subscribe((snap) => setSnapshot(snap));
    return () => unsub();
  }, [server]);

  useEffect(() => {
    if (!canvasRef.current) return;
    const initialState: EngineState = {
      player: { x: playerPos.x, y: playerPos.y, zoneId: snapshot.player.zoneId, heat: snapshot.player.heat },
      actors: snapshot.presence
        .filter((p) => p.id !== snapshot.player.id)
        .map((p) => ({ id: p.id, name: p.name, x: p.x, y: p.y, zoneId: p.zoneId, family: p.family, role: p.role })),
      chat: snapshot.chat.map((c) => ({ id: c.id, text: c.text, x: c.x, y: c.y, zoneId: c.zoneId })),
      zoneId: snapshot.player.zoneId,
    };
    const eng = new IsoEngine(canvasRef.current, initialState, {
      onMove: (pos) => {
        setPlayerPos(pos);
        server.updatePosition({ ...pos, zoneId: snapshot.player.zoneId });
      },
      onMini: setMiniData,
    });
    setEngine(eng);
    return () => eng.destroy();
  }, []);

  useEffect(() => {
    engine?.updateState({
      player: { x: playerPos.x, y: playerPos.y, zoneId: snapshot.player.zoneId, heat: snapshot.player.heat },
      actors: snapshot.presence
        .filter((p) => p.id !== snapshot.player.id)
        .map((p) => ({ id: p.id, name: p.name, x: p.x, y: p.y, zoneId: p.zoneId, family: p.family, role: p.role })),
      chat: snapshot.chat.map((c) => ({ id: c.id, text: c.text, x: c.x, y: c.y, zoneId: c.zoneId })),
      zoneId: snapshot.player.zoneId,
    });
  }, [snapshot, playerPos, engine]);

  const notify = (text: string) => {
    setToast(text);
    setTimeout(() => setToast(null), 1800);
  };

  const handleBuy = (id: string) => {
    try {
      server.purchase(id);
      notify('Satın alındı');
    } catch (error: any) {
      notify(error.message);
    }
  };

  const handleDeposit = (amount: number) => {
    try {
      server.deposit(amount);
      notify('Banka işlemi başarılı');
    } catch (error: any) {
      notify(error.message);
    }
  };

  const handleWithdraw = (amount: number) => {
    try {
      server.withdraw(amount);
      notify('Nakit çekildi');
    } catch (error: any) {
      notify(error.message);
    }
  };

  const handleJob = (job: 'courier' | 'mechanic') => {
    try {
      server.completeJob(job);
      notify('Ödül eklendi (server doğrulandı)');
    } catch (error: any) {
      notify(error.message);
    }
  };

  const handleChat = (text: string) => {
    setChatFeed((prev) => [...prev.slice(-6), text]);
    server.postChat(text, playerPos);
    notify('Mesaj gönderildi');
  };

  const handleFamilyTransfer = (amount: number) => {
    try {
      server.transferFamilyCash(amount);
      notify('Kasa güncellendi');
    } catch (error: any) {
      notify(error.message);
    }
  };

  const handleCapture = () => {
    try {
      server.captureBar(30);
      notify('Bar kontrolü ailenize geçti');
    } catch (error: any) {
      notify(error.message);
    }
  };

  const changeZone = (zoneId: string) => {
    server.moveTo(zoneId);
    notify(`${zoneId} bölgesine geçildi`);
  };

  return (
    <div className="app-shell text-white">
      <div className="absolute inset-0 pointer-events-none" style={{ background: uiTheme.noirGradient }} />
      <canvas ref={canvasRef} className="w-full h-[70vh] bg-black" width={window.innerWidth} height={520} />

      <div className="absolute top-3 left-3 right-3 z-30 flex items-center justify-between">
        <div className="flex gap-2">
          <div className="glass-panel px-3 py-2 rounded-xl flex items-center gap-2">
            <img src={icons.cash} className="w-5 h-5" />
            <span className="font-semibold">{snapshot.player.cash} ₺</span>
          </div>
          <div className="glass-panel px-3 py-2 rounded-xl flex items-center gap-2">
            <img src={icons.bank} className="w-5 h-5" />
            <span className="font-semibold">{snapshot.player.bank} ₺</span>
          </div>
          <div className="glass-panel px-3 py-2 rounded-xl flex items-center gap-2">
            <img src={icons.heat} className="w-5 h-5" />
            <span className="font-semibold">Heat {snapshot.player.heat}</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="zone-chip">{zones.find((z) => z.id === snapshot.player.zoneId)?.name}</div>
          <MiniMap data={miniData} />
        </div>
      </div>

      <div className="absolute right-3 bottom-56 z-30 flex flex-col gap-2">
        <button onClick={handleCapture} className="glass-panel px-3 py-2 rounded-lg text-sm">
          Bar Kontrol
        </button>
        <button onClick={() => changeZone('harbor')} className="glass-panel px-3 py-2 rounded-lg text-sm">
          Harbor 17
        </button>
        <button onClick={() => changeZone('oldtown')} className="glass-panel px-3 py-2 rounded-lg text-sm">
          Old Town
        </button>
      </div>

      <div className="absolute bottom-0 inset-x-0 bg-black/60 backdrop-blur-lg border-t border-white/5 z-40 pb-4">
        <div className="flex justify-around items-center py-3 bottom-nav">
          {[{ id: 'map', label: 'Harita', icon: icons.map }, { id: 'inventory', label: 'Çanta', icon: icons.bag }, { id: 'phone', label: 'Telefon', icon: icons.phone }, { id: 'family', label: 'Aile', icon: icons.family }, { id: 'jobs', label: 'İş', icon: icons.job }, { id: 'bank', label: 'Banka', icon: icons.bank }].map((btn) => (
            <button
              key={btn.id}
              onClick={() => setPanel(btn.id as any)}
              className={`flex flex-col items-center gap-1 px-2 py-1 rounded-lg icon-button ${panel === btn.id ? 'bg-red-700/60' : 'bg-white/5'}`}
            >
              <img src={btn.icon} className="w-7 h-7" />
              <span className="text-xs">{btn.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="absolute top-24 left-3 z-30 text-sm glass-panel rounded-xl px-3 py-2 max-w-xs">
        Yakın chat: {snapshot.chat.filter((c) => c.zoneId === snapshot.player.zoneId).length} mesaj —
        oyuncular {snapshot.presence.filter((p) => p.zoneId === snapshot.player.zoneId).length}
      </div>

      <Joystick
        onChange={(vec) => {
          engine?.setJoystick(vec);
        }}
      />

      <PanelShell
        title="Harita & İlanlar"
        subtitle="Zone ve ilanlar"
        visible={panel === 'map'}
        onClose={() => setPanel(null)}
      >
        <div className="grid md:grid-cols-3 gap-3">
          {zones.map((zone) => (
            <div key={zone.id} className="glass-panel rounded-xl p-4">
              <h4 className="font-semibold">{zone.name}</h4>
              <p className="text-white/60 text-sm">Kapasite: 10 oyuncu</p>
              <button onClick={() => changeZone(zone.id)} className="mt-2 bg-red-700 px-3 py-2 rounded-lg w-full">
                Gir
              </button>
            </div>
          ))}
        </div>
        <div className="mt-4 glass-panel rounded-xl p-4">
          <p className="font-semibold">Sıcak İlan</p>
          <p className="text-white/70 text-sm">Neon District bar alanında 30sn tut → gelir bonusu</p>
        </div>
      </PanelShell>

      <PanelShell
        title="Envanter"
        subtitle="5x4 grid, drag-drop hissi"
        visible={panel === 'inventory'}
        onClose={() => setPanel(null)}
      >
        <Inventory items={snapshot.inventory} />
        <div className="mt-4 glass-panel rounded-xl p-4">
          <h4 className="font-semibold mb-1">Market</h4>
          <Market onBuy={handleBuy} />
        </div>
      </PanelShell>

      <PanelShell title="Telefon" subtitle="DM / Grup / Haber" visible={panel === 'phone'} onClose={() => setPanel(null)}>
        <Phone chat={chatFeed} onSend={handleChat} />
      </PanelShell>

      <PanelShell title="Aile" subtitle="Rol ve kasa" visible={panel === 'family'} onClose={() => setPanel(null)}>
        <Family data={snapshot.family} onTransfer={handleFamilyTransfer} />
      </PanelShell>

      <PanelShell title="İşler" subtitle="Kurye & Tamirci" visible={panel === 'jobs'} onClose={() => setPanel(null)}>
        <Jobs onComplete={handleJob} />
      </PanelShell>

      <PanelShell title="Banka" subtitle="Yatır / Çek" visible={panel === 'bank'} onClose={() => setPanel(null)}>
        <Bank
          cash={snapshot.player.cash}
          bank={snapshot.player.bank}
          logs={snapshot.bankLogs}
          onDeposit={handleDeposit}
          onWithdraw={handleWithdraw}
        />
      </PanelShell>

      <Toast message={toast} />
      <Tutorial step={tutorialStep} onNext={() => setTutorialStep((s) => s + 1)} />
    </div>
  );
}
