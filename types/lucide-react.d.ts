declare module "lucide-react" {
  import type { ForwardRefExoticComponent, RefAttributes, SVGProps } from "react";

  export type LucideProps = Omit<SVGProps<SVGSVGElement>, "ref"> & {
    size?: number | string;
    absoluteStrokeWidth?: boolean;
  };

  export type LucideIcon = ForwardRefExoticComponent<
    LucideProps & RefAttributes<SVGSVGElement>
  >;

  type Icon = LucideIcon;

  export const ArrowLeft: Icon;
  export const ArrowDown: Icon;
  export const ArrowRight: Icon;
  export const ArrowUp: Icon;
  export const BookOpen: Icon;
  export const Brain: Icon;
  export const Briefcase: Icon;
  export const Building2: Icon;
  export const Calculator: Icon;
  export const Calendar: Icon;
  export const Check: Icon;
  export const ChevronRight: Icon;
  export const ClipboardList: Icon;
  export const Clock: Icon;
  export const Coins: Icon;
  export const Compass: Icon;
  export const Copy: Icon;
  export const Eye: Icon;
  export const FileText: Icon;
  export const GripVertical: Icon;
  export const Heart: Icon;
  export const Landmark: Icon;
  export const MapPin: Icon;
  export const MapPinned: Icon;
  export const MessageCircle: Icon;
  export const MessageSquare: Icon;
  export const Minus: Icon;
  export const Monitor: Icon;
  export const Pencil: Icon;
  export const Plus: Icon;
  export const RotateCcw: Icon;
  export const Scale: Icon;
  export const Send: Icon;
  export const Shield: Icon;
  export const ShieldAlert: Icon;
  export const ShieldCheck: Icon;
  export const Sparkles: Icon;
  export const ThumbsDown: Icon;
  export const ThumbsUp: Icon;
  export const Trash2: Icon;
  export const TrendingUp: Icon;
  export const Users: Icon;
}
