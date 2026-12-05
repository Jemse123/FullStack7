import { Video, Clapperboard, Shield, Code, Database, Cpu, Globe, Book, Languages,
         FileText, Settings, Sparkles, Star, Zap, Camera, Music, Image, Film, Play,
         Rocket, Lock, Palette, Mic, PenTool } from 'lucide-react';

export const ICONS = {
  Video, Clapperboard, Shield, Code, Database, Cpu, Globe, Book, Languages,
  FileText, Settings, Sparkles, Star, Zap, Camera, Music, Image, Film, Play,
  Rocket, Lock, Palette, Mic, PenTool,
};

export const ICON_NAMES = Object.keys(ICONS);

export const getIcon = (name) => ICONS[name] || Sparkles;