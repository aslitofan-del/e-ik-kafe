export const experiences = [
  { path: '/kesfet', label: 'Keşfet', title: 'Mekân ve malzemeler', view: 'entry', panel: 'materials' },
  { path: '/deneyim', label: 'Kahve', title: 'Kahve deneyimi', view: 'bar', panel: 'preparation' },
  { path: '/montaj', label: 'Montaj', title: 'Kavis 01 montajı', view: 'chair', panel: 'preparation' },
  { path: '/aydinlatma', label: 'Aydınlatma', title: 'Aydınlatma', view: 'entry', panel: 'lighting' },
] as const;

export type Experience = (typeof experiences)[number];
export function getExperience(pathname: string): Experience {
  const path = pathname.replace(/\/+$/, '');
  return experiences.find(experience => experience.path === path) ?? experiences[0];
}
