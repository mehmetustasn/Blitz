export type Actor = {
  id: string;
  name: string;
  x: number;
  y: number;
  zoneId: string;
  isNPC?: boolean;
  family?: string;
  role?: 'police' | 'civilian';
};

export type ChatBubble = { id: string; text: string; x: number; y: number; zoneId: string };

export type EngineState = {
  player: { x: number; y: number; zoneId: string; heat: number };
  actors: Actor[];
  chat: ChatBubble[];
  zoneId: string;
};

export class IsoEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private state: EngineState;
  private running = false;
  private target: { x: number; y: number } | null = null;
  private joystick: { x: number; y: number } = { x: 0, y: 0 };
  private onMove?: (pos: { x: number; y: number }) => void;
  private onMini?: (data: { player: { x: number; y: number }; actors: Actor[]; zoneId: string }) => void;
  private lastFrame = 0;

  constructor(canvas: HTMLCanvasElement, state: EngineState, opts?: { onMove?: IsoEngine['onMove']; onMini?: IsoEngine['onMini'] }) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas desteksiz');
    this.canvas = canvas;
    this.ctx = ctx;
    this.state = state;
    this.onMove = opts?.onMove;
    this.onMini = opts?.onMini;

    canvas.addEventListener('pointerdown', (e) => this.handlePointer(e));
    this.running = true;
    requestAnimationFrame((ts) => this.loop(ts));
  }

  destroy() {
    this.running = false;
  }

  setJoystick(vec: { x: number; y: number }) {
    this.joystick = vec;
  }

  updateState(state: EngineState) {
    this.state = state;
  }

  setTarget(pos: { x: number; y: number } | null) {
    this.target = pos;
  }

  private worldToIso(point: { x: number; y: number }) {
    const tileW = 64;
    const tileH = 32;
    return {
      x: (point.x - point.y) * tileW * 0.5,
      y: (point.x + point.y) * tileH * 0.5,
    };
  }

  private screenToWorld(point: { x: number; y: number }) {
    const tileW = 64;
    const tileH = 32;
    return {
      x: point.y / tileH + point.x / tileW,
      y: point.y / tileH - point.x / tileW,
    };
  }

  private drawGrid() {
    const { ctx, canvas } = this;
    const tileSize = 64;
    ctx.save();
    ctx.translate(canvas.width / 2, canvas.height / 2);
    for (let i = -6; i < 12; i++) {
      for (let j = -6; j < 12; j++) {
        const pos = this.worldToIso({ x: i, y: j });
        const gradient = ctx.createLinearGradient(pos.x - tileSize / 2, pos.y, pos.x + tileSize / 2, pos.y + 20);
        gradient.addColorStop(0, '#0f1824');
        gradient.addColorStop(1, '#0a0f18');
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.moveTo(pos.x, pos.y - 16);
        ctx.lineTo(pos.x + tileSize / 2, pos.y);
        ctx.lineTo(pos.x, pos.y + 16);
        ctx.lineTo(pos.x - tileSize / 2, pos.y);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(196,30,58,0.12)';
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  private drawActor(actor: Actor, isPlayer = false) {
    if (actor.zoneId !== this.state.zoneId) return;
    const { ctx, canvas } = this;
    const camera = { x: canvas.width / 2, y: canvas.height / 2 };
    const pos = this.worldToIso({ x: actor.x, y: actor.y });
    const depth = actor.y + actor.x;
    ctx.save();
    ctx.translate(camera.x, camera.y);
    ctx.globalAlpha = actor.role === 'police' ? 0.95 : 0.85;
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath();
    ctx.ellipse(pos.x, pos.y + 14, 18, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    const bodyColor = isPlayer ? '#c41e3a' : actor.role === 'police' ? '#4fa5ff' : '#6cf3c5';
    const accent = isPlayer ? '#f5d9d0' : '#cdd9e5';
    ctx.fillStyle = bodyColor;
    ctx.beginPath();
    ctx.roundRect(pos.x - 10, pos.y - 30, 20, 30, 6);
    ctx.fill();
    ctx.fillStyle = accent;
    ctx.fillRect(pos.x - 8, pos.y - 20, 16, 8);
    ctx.strokeStyle = 'rgba(255,255,255,0.15)';
    ctx.strokeRect(pos.x - 10, pos.y - 30, 20, 30);

    ctx.fillStyle = '#0e121a';
    ctx.beginPath();
    ctx.arc(pos.x, pos.y - 34, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f5f5f5';
    ctx.beginPath();
    ctx.arc(pos.x, pos.y - 36, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(0,0,0,0.7)';
    ctx.font = '12px "Inter", sans-serif';
    ctx.fillText(actor.name, pos.x - ctx.measureText(actor.name).width / 2, pos.y - 40);
    ctx.restore();
  }

  private drawChat() {
    const { chat } = this.state;
    const { ctx, canvas } = this;
    ctx.save();
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.font = '12px "Inter", sans-serif';
    chat.filter((c) => c.zoneId === this.state.zoneId).forEach((c) => {
      const pos = this.worldToIso({ x: c.x, y: c.y });
      const padding = 8;
      const textWidth = ctx.measureText(c.text).width;
      ctx.fillStyle = 'rgba(12,18,26,0.9)';
      ctx.strokeStyle = 'rgba(196,30,58,0.6)';
      ctx.beginPath();
      ctx.roundRect(pos.x - textWidth / 2 - padding, pos.y - 70, textWidth + padding * 2, 28, 10);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#e9f0ff';
      ctx.fillText(c.text, pos.x - textWidth / 2, pos.y - 52);
    });
    ctx.restore();
  }

  private updatePlayer(delta: number) {
    const speed = 2.5;
    const moveX = this.joystick.x * speed;
    const moveY = this.joystick.y * speed;

    if (Math.abs(moveX) > 0.01 || Math.abs(moveY) > 0.01) {
      this.state.player.x += moveX * delta;
      this.state.player.y += moveY * delta;
      this.target = null;
    } else if (this.target) {
      const dx = this.target.x - this.state.player.x;
      const dy = this.target.y - this.state.player.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 0.05) {
        const step = Math.min(dist, speed * delta);
        this.state.player.x += (dx / dist) * step;
        this.state.player.y += (dy / dist) * step;
      }
    }
    this.onMove?.({ x: this.state.player.x, y: this.state.player.y });
  }

  private handlePointer(e: PointerEvent) {
    const rect = this.canvas.getBoundingClientRect();
    const x = e.clientX - rect.left - this.canvas.width / 2;
    const y = e.clientY - rect.top - this.canvas.height / 2;
    const world = this.screenToWorld({ x, y });
    this.setTarget(world);
  }

  private drawCaptureCircle() {
    const { ctx, canvas } = this;
    ctx.save();
    ctx.translate(canvas.width / 2, canvas.height / 2);
    const centerIso = this.worldToIso({ x: 5, y: 5 });
    ctx.strokeStyle = 'rgba(196,30,58,0.35)';
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 6]);
    ctx.beginPath();
    ctx.arc(centerIso.x, centerIso.y, 80, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(196,30,58,0.1)';
    ctx.fill();
    ctx.restore();
  }

  private loop(timestamp: number) {
    if (!this.running) return;
    const delta = this.lastFrame ? (timestamp - this.lastFrame) / 1000 : 0;
    this.lastFrame = timestamp;

    this.updatePlayer(delta);

    const { ctx, canvas } = this;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#0b0f14';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    this.drawGrid();
    this.drawCaptureCircle();

    const sorted = [...this.state.actors, { ...this.state.player, id: 'me', name: 'You', zoneId: this.state.zoneId }].sort(
      (a, b) => a.x + a.y - (b.x + b.y),
    );
    sorted.forEach((actor) => this.drawActor(actor as Actor, actor.id === 'me'));
    this.drawChat();

    this.onMini?.({ player: { x: this.state.player.x, y: this.state.player.y }, actors: this.state.actors, zoneId: this.state.zoneId });
    requestAnimationFrame((ts) => this.loop(ts));
  }
}
