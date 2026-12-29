import {
  BarChart3,
  Bot,
  Briefcase,
  Code2,
  Cpu,
  Database,
  Film,
  FolderOpen,
  Gamepad2,
  GitBranch,
  Globe,
  GraduationCap,
  Image,
  Monitor,
  Music,
  PenTool,
  ShieldCheck,
  Smartphone,
  Terminal,
  Video,
  Workflow,
} from 'lucide-react';

export function CategoryIcon({
  name,
  className = 'w-5 h-5 text-blue-600 dark:text-cyan-400 shrink-0',
}: {
  name?: string;
  className?: string;
}) {
  switch (name) {
    case 'Bot':
      return <Bot className={className} />;
    case 'Image':
      return <Image className={className} />;
    case 'Video':
      return <Video className={className} />;
    case 'Music':
      return <Music className={className} />;
    case 'Code2':
      return <Code2 className={className} />;
    case 'Workflow':
      return <Workflow className={className} />;
    case 'Terminal':
      return <Terminal className={className} />;
    case 'Monitor':
      return <Monitor className={className} />;
    case 'Smartphone':
      return <Smartphone className={className} />;
    case 'Cpu':
      return <Cpu className={className} />;
    case 'Film':
      return <Film className={className} />;
    case 'GraduationCap':
      return <GraduationCap className={className} />;
    case 'Briefcase':
      return <Briefcase className={className} />;
    case 'PenTool':
      return <PenTool className={className} />;
    case 'ShieldCheck':
      return <ShieldCheck className={className} />;
    case 'Gamepad2':
      return <Gamepad2 className={className} />;
    case 'Globe':
      return <Globe className={className} />;
    case 'GitBranch':
      return <GitBranch className={className} />;
    case 'BarChart3':
      return <BarChart3 className={className} />;
    case 'Database':
      return <Database className={className} />;
    default:
      return <FolderOpen className={className} />;
  }
}
