import {
  Cable,
  Cpu,
  Database,
  FileSearch,
  Layers,
  Layout,
  Radio,
  Server,
  ShieldCheck,
} from 'lucide-react'

export type ArchIconType =
  'layout' | 'cable' | 'server' | 'shield' | 'cpu' | 'database' | 'radio' | 'parser'

export interface CompIconProps {
  type: ArchIconType | (string & {})
  className?: string
}

export function CompIcon({ type, className = 'w-4 h-4' }: CompIconProps) {
  switch (type) {
    case 'layout':
      return <Layout className={className} />
    case 'cable':
      return <Cable className={className} />
    case 'server':
      return <Server className={className} />
    case 'shield':
      return <ShieldCheck className={className} />
    case 'cpu':
      return <Cpu className={className} />
    case 'database':
      return <Database className={className} />
    case 'radio':
      return <Radio className={className} />
    case 'parser':
      return <FileSearch className={className} />
    default:
      return <Layers className={className} />
  }
}
