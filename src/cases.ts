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
    id: "10",
    title: "Кейс за 10 ⭐",
    price: 10,
    prizes: [
      { name: "5 ⭐", value: 5, weight: 6000 },
      { name: "10 ⭐", value: 10, weight: 3000 },
      { name: "25 ⭐", value: 25, weight: 900 },
      { name: "50 ⭐", value: 50, weight: 95 },
      { name: "100 ⭐", value: 100, weight: 5 },
    ],
  },
  {
    id: "25",
    title: "Кейс за 25 ⭐",
    price: 25,
    prizes: [
      { name: "10 ⭐", value: 10, weight: 5000 },
      { name: "25 ⭐", value: 25, weight: 3500 },
      { name: "50 ⭐", value: 50, weight: 1200 },
      { name: "100 ⭐", value: 100, weight: 280 },
      { name: "250 ⭐", value: 250, weight: 20 },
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
    id: "75",
    title: "Кейс за 75 ⭐",
    price: 75,
    prizes: [
      { name: "30 ⭐", value: 30, weight: 3500 },
      { name: "75 ⭐", value: 75, weight: 3500 },
      { name: "150 ⭐", value: 150, weight: 2200 },
      { name: "300 ⭐", value: 300, weight: 750 },
      { name: "600 ⭐", value: 600, weight: 50 },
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
  {
    id: "150",
    title: "Кейс за 150 ⭐",
    price: 150,
    prizes: [
      { name: "75 ⭐", value: 75, weight: 4500 },
      { name: "150 ⭐", value: 150, weight: 3000 },
      { name: "300 ⭐", value: 300, weight: 1800 },
      { name: "600 ⭐", value: 600, weight: 650 },
      { name: "1200 ⭐", value: 1200, weight: 50 },
    ],
  },
  {
    id: "200",
    title: "Кейс за 200 ⭐",
    price: 200,
    prizes: [
      { name: "100 ⭐", value: 100, weight: 4500 },
      { name: "200 ⭐", value: 200, weight: 3000 },
      { name: "400 ⭐", value: 400, weight: 1800 },
      { name: "800 ⭐", value: 800, weight: 650 },
      { name: "1500 ⭐", value: 1500, weight: 50 },
    ],
  },
  {
    id: "300",
    title: "Кейс за 300 ⭐",
    price: 300,
    prizes: [
      { name: "150 ⭐", value: 150, weight: 4000 },
      { name: "300 ⭐", value: 300, weight: 3200 },
      { name: "600 ⭐", value: 600, weight: 2000 },
      { name: "1200 ⭐", value: 1200, weight: 750 },
      { name: "2500 ⭐", value: 2500, weight: 50 },
    ],
  },
  {
    id: "500",
    title: "Кейс за 500 ⭐",
    price: 500,
    prizes: [
      { name: "250 ⭐", value: 250, weight: 4000 },
      { name: "500 ⭐", value: 500, weight: 3200 },
      { name: "1000 ⭐", value: 1000, weight: 2000 },
      { name: "2000 ⭐", value: 2000, weight: 750 },
      { name: "5000 ⭐", value: 5000, weight: 50 },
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
