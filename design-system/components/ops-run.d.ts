import type * as React from 'react';

export type IconName = 'search' | 'chevron' | 'arrow' | 'flag' | 'start' | 'download' | 'share' | 'close' | 'menu';
export type Status = 'OK' | 'DNF' | 'DSQ' | 'DNS';

export interface ButtonProps { variant?: 'primary' | 'secondary' | 'ghost'; size?: 'md' | 'sm'; icon?: IconName; href?: string; type?: 'button' | 'submit'; disabled?: boolean; onClick?: React.MouseEventHandler; children?: React.ReactNode }
export declare function Button(props: ButtonProps): React.ReactElement;

export interface DuoHeadlineProps { serif: React.ReactNode; display: React.ReactNode; size?: 'xl' | 'lg' | 'md' | 'sm'; as?: 'h1' | 'h2' | 'h3'; order?: 'serif-first' | 'display-first' }
export declare function DuoHeadline(props: DuoHeadlineProps): React.ReactElement;

export interface ChipProps { tone?: 'neutral' | 'brand' | 'outline' | 'danger' | 'date'; children?: React.ReactNode }
export declare function Chip(props: ChipProps): React.ReactElement;

export interface BibProps { number: string | number; distance?: '5K' | '1.5K' | string; variant?: 'amarillo' | 'blanco'; float?: boolean; tilt?: number; /** URL of the one-colour logo (public/brand/ops-run-26-negro.svg). */ logo?: string; /** URL of the sponsor mark (public/brand/tigo-negro.svg). */ sponsorLogo?: string }
export declare function Bib(props: BibProps): React.ReactElement;

export interface SiteHeaderProps { current?: string; logo?: string; homeHref?: string; links?: { label: string; href: string }[] }
export declare function SiteHeader(props: SiteHeaderProps): React.ReactElement;

export interface RaceCardProps { title: string; subtitle?: string; started: number; finished: number; active?: boolean; onClick?: () => void }
export declare function RaceCard(props: RaceCardProps): React.ReactElement;

export interface Athlete { name: string; bib: number | string; category: string; distance: string }
export interface SearchBoxProps { athletes: Athlete[]; onSelect?: (a: Athlete) => void; placeholder?: string; size?: 'md' | 'lg'; defaultValue?: string; id?: string }
export declare function SearchBox(props: SearchBoxProps): React.ReactElement;

export interface FilterSelectProps { label: string; options?: (string | { value: string; label: string })[]; groups?: { label?: string; options: (string | { value: string; label: string })[] }[]; value?: string; defaultValue?: string; onChange?: React.ChangeEventHandler<HTMLSelectElement>; id?: string }
export declare function FilterSelect(props: FilterSelectProps): React.ReactElement;

export interface ResultRowData { place?: number; bib: number | string; name: string; gender: 'F' | 'M'; age: number; category: string; genderPlace?: number; categoryPlace?: number; pace?: string; time?: string; status?: Status; href?: string }
export interface ResultsTableProps { rows: ResultRowData[]; highlightBib?: number | string; genderLabel?: string; caption?: string }
export declare function ResultsTable(props: ResultsTableProps): React.ReactElement;

export interface ResultRowProps extends ResultRowData { me?: boolean }
export declare function ResultRow(props: ResultRowProps): React.ReactElement;

export interface TopFiveCardProps { distance: string; course?: string; rows: ResultRowData[]; finishers: number; href?: string }
export declare function TopFiveCard(props: TopFiveCardProps): React.ReactElement;

export interface RankBoxProps { label: string; place: number; total: number; href?: string; linkLabel?: string }
export declare function RankBox(props: RankBoxProps): React.ReactElement;

export interface SplitRow { name: string; distance: string; clock?: string; pace?: string; place?: number; time?: string; finish?: boolean }
export interface SplitsTableProps { rows: SplitRow[] }
export declare function SplitsTable(props: SplitsTableProps): React.ReactElement;

export interface PodiumCardProps { place: 1 | 2 | 3; category: string; name: string; bib: number | string; gender: 'F' | 'M'; age: number; time: string; pace: string }
export declare function PodiumCard(props: PodiumCardProps): React.ReactElement;

export interface ImpactStatProps { value: string; label: string; note?: string }
export declare function ImpactStat(props: ImpactStatProps): React.ReactElement;

export interface CertificateProps { name: string; time: string; pace: string; distance: string; category?: string; place?: number; date?: string; event?: string; variant?: 'noche' | 'amarillo' }
export declare function Certificate(props: CertificateProps): React.ReactElement;

export interface SponsorStripProps { groups: { label: string; items: (string | { name: string; logo?: string })[] }[]; lead?: boolean }
export declare function SponsorStrip(props: SponsorStripProps): React.ReactElement;

declare global { interface Window { OpsRun: { Icon: React.FC<{ name: IconName }>; Button: typeof Button; DuoHeadline: typeof DuoHeadline; Chip: typeof Chip; Bib: typeof Bib; SiteHeader: typeof SiteHeader; RaceCard: typeof RaceCard; SearchBox: typeof SearchBox; FilterSelect: typeof FilterSelect; ResultsTable: typeof ResultsTable; ResultRow: typeof ResultRow; TopFiveCard: typeof TopFiveCard; RankBox: typeof RankBox; SplitsTable: typeof SplitsTable; PodiumCard: typeof PodiumCard; ImpactStat: typeof ImpactStat; Certificate: typeof Certificate; SponsorStrip: typeof SponsorStrip } } }
