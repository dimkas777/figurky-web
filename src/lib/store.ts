import { useSyncExternalStore } from "react";
import { DEFAULT_PRICES, type Prices } from "./config";
import type { OrderOptions } from "./pricing";
import type { SceneSpec } from "@/three/spec";

export const STATUSES = ["nova", "kontrola", "caka", "tlac", "balenie", "odoslana", "problem"] as const;
export type Status = (typeof STATUSES)[number];
export const STATUS_LABEL: Record<Status, string> = {
  nova: "Nová", kontrola: "Kontrola modelu", caka: "Čaká na zákazníka", tlac: "Tlač", balenie: "Balenie", odoslana: "Odoslaná", problem: "Problém",
};

export interface Order {
  id: string;
  created: string;
  status: Status;
  history: { status: Status; at: string }[];
  customer: { name: string; email: string; phone: string; address: string };
  options: OrderOptions;
  total: number;
  paid: boolean;
  scene: SceneSpec;
  image: string;
  note?: string;
  tracking?: string;
}

export interface Inquiry { id: string; at: string; kind: "firma" | "kontakt" | "odstupenie"; name: string; email: string; text: string }

interface State { orders: Order[]; inquiries: Inquiry[]; prices: Prices; sketches: { day: string; used: number }; }

const KEY = "drobec-demo-v1";
const at = (d: number) => new Date(Date.now() - d * 864e5).toISOString();

function seed(): State {
  const mk = (id: string, days: number, status: Status, name: string, image: string, size: "s" | "m" | "l", text: string, total: number, scene: SceneSpec, people: 1 | 2 = 1): Order => ({
    id, created: at(days), status, history: [{ status: "nova", at: at(days) }, ...(status === "nova" ? [] : [{ status, at: at(days / 2) }])],
    customer: { name, email: "ukazka@example.com", phone: "0900 000 000", address: "Packeta: ukážkové výdajné miesto" },
    options: { size, people, baseText: text, express: false, delivery: "packeta", payment: "card" }, total, paid: true, scene, image,
    tracking: status === "odoslana" ? "Z 000 0000 000" : undefined,
  });
  return {
    orders: [
      mk("D-1042", 0.2, "nova", "Ukážka: svadobný pár", "svadba", "m", "Eva a Marek", 107.3, { figures: [] }, 2),
      mk("D-1041", 1, "kontrola", "Ukážka: detská kresba", "kresba", "s", "Bublák", 49.5, { figures: [] }),
      mk("D-1040", 2, "tlac", "Ukážka: pes", "pes", "m", "Bruno", 66, { figures: [] }),
      mk("D-1038", 4, "balenie", "Ukážka: dedko", "dedko", "l", "Dedko Jano", 96, { figures: [] }),
      mk("D-1035", 8, "odoslana", "Ukážka: rytier", "rytier", "m", "Sir Tomáš", 66, { figures: [] }),
    ],
    inquiries: [],
    prices: DEFAULT_PRICES,
    sketches: { day: "", used: 0 },
  };
}

let state: State | null = null;
const subs = new Set<() => void>();

function get(): State {
  if (state) return state;
  const base = seed();
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const p = JSON.parse(raw) as State;
      state = { ...base, ...p, prices: { ...DEFAULT_PRICES, ...p.prices } };
      return state;
    }
  } catch { /* súkromné okno alebo poškodené dáta: ideme zo začiatku */ }
  return (state = base);
}

function set(next: Partial<State>) {
  state = { ...get(), ...next };
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* bez trvalého uloženia */ }
  subs.forEach((f) => f());
}

const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
export const useStore = () => useSyncExternalStore(subscribe, get, get);

const today = () => new Date().toISOString().slice(0, 10);

export const actions = {
  addOrder(o: Omit<Order, "id" | "created" | "status" | "history">) {
    const s = get();
    const top = Math.max(1042, ...s.orders.map((x) => Number(x.id.slice(2)) || 0));
    const now = new Date().toISOString();
    const order: Order = { ...o, id: `D-${top + 1}`, created: now, status: "nova", history: [{ status: "nova", at: now }] };
    set({ orders: [order, ...s.orders] });
    return order;
  },
  setStatus(id: string, status: Status) {
    set({ orders: get().orders.map((o) => (o.id === id && o.status !== status ? { ...o, status, history: [...o.history, { status, at: new Date().toISOString() }], tracking: status === "odoslana" ? o.tracking ?? "Z 000 0000 000" : o.tracking } : o)) });
  },
  patchOrder(id: string, patch: Partial<Order>) {
    set({ orders: get().orders.map((o) => (o.id === id ? { ...o, ...patch } : o)) });
  },
  addInquiry(i: Omit<Inquiry, "id" | "at">) {
    const q: Inquiry = { ...i, id: `Q-${Date.now().toString(36)}`, at: new Date().toISOString() };
    set({ inquiries: [q, ...get().inquiries] });
    return q;
  },
  setPrices(p: Partial<Prices>) { set({ prices: { ...get().prices, ...p } }); },
  sketchesUsed() { const s = get().sketches; return s.day === today() ? s.used : 0; },
  countSketch() { set({ sketches: { day: today(), used: actions.sketchesUsed() + 1 } }); },
  reset() { try { localStorage.removeItem(KEY); } catch { /* nič */ } state = null; set(seed()); },
};
