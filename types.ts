
export interface ContentIdea {
  id: string;
  title: string;
  hook: string;
  concept: string;
  visualStyle: string;
  audioSuggestion: string;
  estimatedDuration: string;
}

export interface TrendAnalysis {
  summary: string;
  hotTopics: string[];
  sources: { title: string; uri: string }[];
}

export enum AppTab {
  RESEARCH = 'RESEARCH',
  GENERATOR = 'GENERATOR',
  CAPTION = 'CAPTION',
  SAVED = 'SAVED',
  SETTINGS = 'SETTINGS'
}
