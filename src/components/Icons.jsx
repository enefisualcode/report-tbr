const svg = (children, props) => <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>{children}</svg>;

export const HomeIcon = () => svg(<><path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8" /><path d="M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" /></>);
export const ClosingIcon = () => svg(<><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2Z" /><path d="M14 2v6h6" /><path d="M8 13h8" /><path d="M8 17h8" /><path d="M8 9h2" /></>);
export const RankingIcon = () => svg(<><path d="M10 14.66v1.626a2 2 0 0 1-.976 1.696A5 5 0 0 0 7 22" /><path d="M14 14.66v1.626a2 2 0 0 0 .976 1.696A5 5 0 0 1 17 22" /><path d="M18 9h1.5a1 1 0 0 0 0-5H18" /><path d="M4 22h16" /><path d="M6 9a6 6 0 0 0 12 0V3H6v6Z" /><path d="M6 9H4.5a1 1 0 0 1 0-5H6" /></>);
export const PinIcon = () => svg(<><path d="M20 10c0 5-5.5 10.2-7.4 11.8a1 1 0 0 1-1.2 0C9.5 20.2 4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="3" /></>);
export const HistoryIcon = () => svg(<><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" /><path d="M3 3v5h5" /><path d="M12 7v5l4 2" /></>);
export const CheckIcon = () => svg(<path d="m5 12 5 5 9-10" />);
export const BadgeCheckIcon = () => svg(<><path d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z" /><path d="m9 12 2 2 4-4" /></>);
export const CameraIcon = () => svg(<><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3Z" /><circle cx="12" cy="13" r="3" /></>);

export const NAV_ICONS = { home: HomeIcon, closing: ClosingIcon, ranking: RankingIcon, visits: PinIcon, history: HistoryIcon };

export const KPI_ICONS = {
  qris: () => svg(<path d="M4 4h5v5H4zM15 4h5v5h-5zM4 15h5v5H4zM16 16h2v2h-2zM12 12h3v3h-3zM16 12h4v2h-4zM12 16h2v4h-2z" />),
  agen: () => svg(<><path d="M3 10h18M5 10v9h14v-9M2 10l3-5h14l3 5M9 10v4h6v-4" /><path d="M8 19v-4h8v4" /></>),
  edc: () => svg(<><rect x="5" y="2" width="14" height="20" rx="2" /><path d="M8 6h8M8 10h8M9 15h1M12 15h1M15 15h1M9 18h1M12 18h1M15 18h1" /></>),
  cif: () => svg(<><circle cx="9" cy="8" r="3" /><path d="M3 20c0-3.2 2.7-5.5 6-5.5s6 2.3 6 5.5M18 8v8M14 12h8" /></>)
};
