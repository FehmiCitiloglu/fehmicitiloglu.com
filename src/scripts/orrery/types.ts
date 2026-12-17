export type ProjectCategory =
  | 'mobile-app'
  | 'game'
  | 'developer-tool'
  | 'open-source'
  | 'web';

export type ProjectStatus = 'live' | 'active' | 'open-source';

export interface OrreryProjectNode {
  id: string;
  title: string;
  subtitle: string;
  category: ProjectCategory;
  accent: string;
  status: ProjectStatus;
  platforms: string[];
  stack: string[];
  href: string;
  order: number;
}

export type ScrollChapter = 'hero' | 'apps' | 'projects' | 'writing' | 'recognition' | 'profiles';

export interface OrrerySelectDetail {
  project: OrreryProjectNode | null;
  index: number;
  source: '3d' | 'dom' | 'init';
}
