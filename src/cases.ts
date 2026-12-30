export interface Prize {
  name: string;
  value: number;
  weight: number;
}

export interface CaseConfig {
  id: string;
  title: string;
  price: number;
  cooldownHours?: number;
  prizes: Prize[];
}

export const CASES: CaseConfig[] = [
  {
    id: "free",
    title: "Бесплатный кейс",
    price: 0,
    cooldownHours: 24,
    prizes: [
      { name: "1 ⭐", value: 1, weight: 7000 },
      { name: "5 ⭐", value: 5, weight: 2000 },
      { name: "15 ⭐", value: 15, weight: 800 },
      { name: "50 ⭐", value: 50, weight: 190 },
      { name: "100 ⭐", value: 100, weight: 10 },
    ],
  },
  {
    id: "15",
    title: "Кейс за 15 ⭐",
    price: 15,
    prizes: [
      { name: "5 ⭐", value: 5, weight: 5000 },
      { name: "15 ⭐", value: 15, weight: 3000 },
      { name: "25 ⭐", value: 25, weight: 1500 },
      { name: "50 ⭐", value: 50, weight: 450 },
      { name: "100 ⭐", value: 100, weight: 50 },
    ],
  },
  {
    id: "50",
    title: "Кейс за 50 ⭐",
    price: 50,
    prizes: [
      { name: "20 ⭐", value: 20, weight: 4000 },
      { name: "50 ⭐", value: 50, weight: 3500 },
      { name: "100 ⭐", value: 100, weight: 2000 },
      { name: "250 ⭐", value: 250, weight: 450 },
      { name: "500 ⭐", value: 500, weight: 50 },
    ],
  },
  {
    id: "100",
    title: "Кейс за 100 ⭐",
    price: 100,
    prizes: [
      { name: "50 ⭐", value: 50, weight: 5000 },
      { name: "100 ⭐", value: 100, weight: 3000 },
      { name: "250 ⭐", value: 250, weight: 1500 },
      { name: "500 ⭐", value: 500, weight: 450 },
      { name: "1000 ⭐", value: 1000, weight: 50 },
    ],
  },
];

export function pickWeighted(prizes: Prize[]): Prize {
  const total = prizes.reduce((sum, p) => sum + p.weight, 0);
  let r = Math.random() * total;
  for (const p of prizes) {
    r -= p.weight;
    if (r <= 0) return p;
  }
  return prizes[prizes.length - 1];
}
