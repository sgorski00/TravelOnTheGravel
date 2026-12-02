
export type Trip = {
  id: string;
  name: string;
  startDate: string;
  endDate?: string;
  description?: string;
};

export const mockTrips: Trip[] = [
  {
    id: '1',
    name: 'Wakacje na Majorce',
    startDate: '2026-07-12',
    endDate: '2026-07-19',
    description:
      'Legnica → Berlin → Majorka → Berlin → Legnica',
  },
  {
    id: '2',
    name: 'Weekend w Pradze',
    startDate: '2026-05-15',
    endDate: '2026-05-17',
    description: 'Krótki wyjazd weekendowy do Czech.',
  },
  {
    id: '3',
    name: 'Wycieczka do Krakowa',
    startDate: '2026-03-21',
    description: 'Jednodniowe zwiedzanie Krakowa.',
  },
];
