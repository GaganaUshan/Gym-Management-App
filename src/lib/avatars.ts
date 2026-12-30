import type { CustomMotivationAvatar } from '@/lib/types/database';

export interface MotivationAvatar {
  id: string;
  name: string;
  series: string;
  motto: string;
  gender: 'male' | 'female' | 'custom';
  image: string;
}

export const AVATAR_CATALOGUE: MotivationAvatar[] = [
  {
    id: 'sung-jinwoo',
    name: 'Sung Jinwoo',
    series: 'Solo Leveling',
    motto: 'Arise. Level up every single day.',
    gender: 'male',
    image: '/avatars/male/sung-jinwoo.png',
  },
  {
    id: 'toji-fushiguro',
    name: 'Toji Fushiguro',
    series: 'Jujutsu Kaisen',
    motto: 'Pure physical mastery & focus.',
    gender: 'male',
    image: '/avatars/male/toji-fushiguro.png',
  },
  {
    id: 'kokushibo',
    name: 'Kokushibo',
    series: 'Demon Slayer',
    motto: 'Relentless discipline. Zero excuses.',
    gender: 'male',
    image: '/avatars/male/kokushibo.png',
  },
  {
    id: 'roronoa-zoro',
    name: 'Roronoa Zoro',
    series: 'One Piece',
    motto: 'Unbreakable willpower & grit.',
    gender: 'male',
    image: '/avatars/male/roronoa-zoro.png',
  },
  {
    id: 'sage',
    name: 'Sage',
    series: 'Valorant',
    motto: 'Calm precision. Steady balance.',
    gender: 'female',
    image: '/avatars/female/sage.png',
  },
  {
    id: 'viper',
    name: 'Viper',
    series: 'Valorant',
    motto: 'Calculated control & focus.',
    gender: 'female',
    image: '/avatars/female/viper.png',
  },
  {
    id: 'mikasa-ackerman',
    name: 'Mikasa Ackerman',
    series: 'Attack on Titan',
    motto: 'Fierce strength. Quiet resolve.',
    gender: 'female',
    image: '/avatars/female/mikasa-ackerman.jpg',
  },
  {
    id: 'ladybug',
    name: 'Ladybug',
    series: 'Miraculous',
    motto: 'Agile, fearless & unstoppable.',
    gender: 'female',
    image: '/avatars/female/ladybug.png',
  },
];

export function getAvatarById(id?: string | null): MotivationAvatar | null {
  if (!id) return null;
  return AVATAR_CATALOGUE.find((a) => a.id === id) || null;
}

export function resolveActiveAvatar(
  avatarId?: string | null,
  customAvatar?: CustomMotivationAvatar | null
): MotivationAvatar | null {
  if (avatarId === 'custom' && customAvatar?.dataUrl) {
    return {
      id: 'custom',
      name: customAvatar.name || 'Custom Icon',
      series: 'Custom Motivation',
      motto: customAvatar.motto || 'Stay consistent. Own every day.',
      gender: 'custom',
      image: customAvatar.dataUrl,
    };
  }
  return getAvatarById(avatarId);
}
